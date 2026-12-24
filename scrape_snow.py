import json
import re
import time
import unicodedata
from datetime import datetime, timezone
from urllib.parse import urljoin

import requests
from bs4 import BeautifulSoup

BASE_URL = "https://surfsnow.jp"
HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/128.0.0.0 Safari/537.36"
    ),
    "Accept-Language": "ja,en-US;q=0.9,en;q=0.8",
}

REGIONS = [
    {"region": "Tohoku", "url": "https://surfsnow.jp/search/list/spl_snow.php?areacdl=2"},
    {"region": "Niigata", "url": "https://surfsnow.jp/search/list/spl_snow.php?kencd=29"},
    {"region": "Nagano", "url": "https://surfsnow.jp/search/list/spl_snow.php?kencd=26"},
]

ALLOWED_PREFS = {
    "青森県", "岩手県", "秋田県", "山形県", "宮城県", "福島県", "新潟県", "長野県"
}

OUT_OF_REGION = (
    "北海道", "群馬", "栃木", "岐阜", "山梨", "静岡",
    "石川", "富山", "福井", "滋賀", "兵庫", "広島", "茨城", "埼玉", "東京", "神奈川",
)

STATUS_MAP = {
    "全面滑走可": "Open (Full)",
    "一部滑走可": "Open (Partial)",
    "一部滑走不可": "Open (Partial)",
    "滑走不可": "Closed",
    "閉鎖中": "Closed",
    "オープン前": "Pre-season",
    "一時運休": "Suspended",
    "営業終了": "Season Ended",
    "シーズン終了": "Season Ended",
}

QUALITY_MAP = {
    "パウダースノー": "Powder",
    "乾雪": "Dry Snow",
    "湿雪": "Wet Snow",
    "新雪": "Fresh Snow",
    "人工雪": "Artificial Snow",
    "アイスバーン": "Icy",
    "ザラメ": "Corn / Spring Snow",
    "シャバ雪": "Slushy Snow",
}

SKIP_NAMES = {
    "口コミ", "格安リフト券", "リフト券", "クーポン", "天気",
    "コース", "コースマップ", "積雪情報", "ゲレンデ情報", "詳細",
    "もっと見る", "写真", "動画", "アクセス", "アクセスマップ",
    "宿泊", "温泉", "基本情報", "料金", "リフト料金", "レンタル", "MAP",
}


def parse_int(text):
    if not text:
        return None
    m = re.search(r"[+-]?\d+", text.replace(",", ""))
    return int(m.group(0)) if m else None


def extract_row_value(table, label_keyword):
    for tr in table.find_all("tr"):
        cells = [c.get_text(" ", strip=True) for c in tr.find_all(["th", "td"])]
        if len(cells) >= 2 and label_keyword in cells[0]:
            return cells[1]
    return None


def parse_resorts_from_soup(soup, region_name):
    found = []
    seen_ids = set()

    links = soup.select("a[href*='/guide/htm/']")
    skipped = {"no_id": 0, "dup": 0, "bad_name": 0, "ranking": 0, "region": 0, "no_table": 0}

    for link in links:
        href = link.get("href", "")
        full_url = urljoin(BASE_URL, href.split("?")[0])

        # Keep ONLY the main weather/snow page (we.htm) and skip m.htm ("アクセス")
        id_match = re.search(r"/guide/htm/(r\d+)we\.htm$", full_url)
        if not id_match:
            skipped["no_id"] += 1
            continue

        resort_id = id_match.group(1)
        if resort_id in seen_ids:
            skipped["dup"] += 1
            continue

        name_ja = link.get_text(" ", strip=True)
        norm_name = unicodedata.normalize("NFKC", name_ja).strip()
        if not norm_name or len(norm_name) < 2 or norm_name in SKIP_NAMES:
            skipped["bad_name"] += 1
            continue
        if "アクセス" in norm_name:
            skipped["bad_name"] += 1
            continue

        # Skip ranking entries (e.g. "2 かたしな高原...", "4位 ルスツリゾート...")
        if re.match(r"^\d+[\s位.]", norm_name):
            skipped["ranking"] += 1
            continue

        # Skip out-of-region prefectures mentioned in the link text
        if any(bad in norm_name for bad in OUT_OF_REGION):
            skipped["region"] += 1
            continue

        # Walk up to 6 levels to find the snow depth table
        container = link.parent
        table = None
        for _ in range(6):
            if container is None:
                break
            t = container.find("table")
            if t and "積雪深" in t.get_text():
                table = t
                break
            container = container.parent

        if table is None:
            skipped["no_table"] += 1
            continue

        container_text = container.get_text(" ", strip=True)
        pref_match = re.search(r"(青森|岩手|秋田|山形|宮城|福島|新潟|長野)県", container_text)
        if pref_match:
            pref_ja = pref_match.group(0)
        elif region_name == "Niigata":
            pref_ja = "新潟県"
        elif region_name == "Nagano":
            pref_ja = "長野県"
        else:
            pref_ja = region_name

        if pref_ja not in ALLOWED_PREFS and region_name == "Tohoku":
            skipped["region"] += 1
            continue

        seen_ids.add(resort_id)

        depth_raw = extract_row_value(table, "積雪深")
        diff_raw = extract_row_value(table, "前日の積雪差")
        quality_raw = extract_row_value(table, "雪質")
        status_raw = extract_row_value(table, "ゲレンデ状況")

        found.append({
            "id": resort_id,
            "name_ja": name_ja,
            "region": region_name,
            "prefecture_ja": pref_ja,
            "snow_depth_cm": parse_int(depth_raw),
            "daily_diff_cm": parse_int(diff_raw),
            "snow_quality_ja": None if quality_raw in (None, "-") else quality_raw,
            "snow_quality": None if quality_raw in (None, "-") else QUALITY_MAP.get(quality_raw, quality_raw),
            "slope_status_ja": None if status_raw in (None, "-") else status_raw,
            "slope_status": "Pending" if status_raw in (None, "-") else STATUS_MAP.get(status_raw, status_raw),
            "source_url": full_url,
            "live_cam_url": f"{BASE_URL}/guide/htm/{resort_id}lc.htm",
        })

    print(f"  [{region_name}] links={len(links)} kept={len(found)} skipped={skipped}")
    return found


def fetch_region(region_name, base_url, max_pages=10):
    all_resorts = []
    seen_ids = set()

    for page in range(1, max_pages + 1):
        sep = "&" if "?" in base_url else "?"
        url = base_url if page == 1 else f"{base_url}{sep}page={page}"
        try:
            resp = requests.get(url, headers=HEADERS, timeout=20)
            resp.raise_for_status()
            resp.encoding = resp.apparent_encoding or "utf-8"
            soup = BeautifulSoup(resp.text, "html.parser")
            batch = parse_resorts_from_soup(soup, region_name)

            new_items = [r for r in batch if r["id"] not in seen_ids]
            if not new_items:
                break

            for item in new_items:
                seen_ids.add(item["id"])
                all_resorts.append(item)

            print(f"[{region_name}] page {page}: +{len(new_items)} resorts (total {len(all_resorts)})")
        except Exception as exc:
            print(f"[{region_name}] page {page} ERR: {exc}")
            break

        time.sleep(1.5)

    return all_resorts


def main():
    resorts_list = []
    for cfg in REGIONS:
        resorts_list.extend(fetch_region(cfg["region"], cfg["url"]))

    output = {
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "source": "SURF&SNOW (surfsnow.jp/search/list/spl_snow.php)",
        "total_resorts": len(resorts_list),
        "resorts": resorts_list,
    }

    with open("snow_data.json", "w", encoding="utf-8") as f:
        json.dump(output, f, ensure_ascii=False, indent=2)

    print(f"Saved {len(resorts_list)} resorts to snow_data.json")


if __name__ == "__main__":
    main()
