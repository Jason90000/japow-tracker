import json
import re
import time
from datetime import datetime, timezone
import requests
from bs4 import BeautifulSoup

HEADERS = {"User-Agent": "JapowTrackerBot/1.0 (+https://jason90000.github.io/japow-tracker/)"}

# Each entry maps a SnowJapan report URL to the resort names to slice out of the page text
SOURCES = {
    "hakuba": {
        "url": "https://www.snowjapan.com/daily-snow-and-weather-reports/hakuba-now-latest-report",
        "resorts": {
            "hakuba-goryu": ["ABLE Hakuba Goryu", "Hakuba Goryu"],
            "hakuba-happo-one": ["Hakuba Happo-one", "Happo-one"],
            "tsugaike": ["Tsugaike"],
        },
    },
    "yuzawa": {
        "url": "https://www.snowjapan.com/daily-snow-and-weather-reports/yuzawa-now-latest-report",
        "resorts": {
            "kagura": ["Kagura"],
            "naeba": ["Naeba"],
        },
    },
    "nozawa": {
        "url": "https://www.snowjapan.com/daily-snow-and-weather-reports/nozawa-now-latest-report",
        "resorts": {
            "nozawa-onsen": ["Nozawa Onsen"],
        },
    },
    "shiga-kogen": {
        "url": "https://www.snowjapan.com/daily-snow-and-weather-reports/shiga-kogen-now-latest-report",
        "resorts": {
            "shiga-kogen": ["Operations according to the official site"],
        },
    },
    "zao": {
        "url": "https://www.snowjapan.com/daily-snow-and-weather-reports/zao-now-latest-report",
        "resorts": {
            "zao-onsen": ["Ski area operations"],
        },
    },
}

def find_cm(pattern, text):
    m = re.search(pattern, text, re.IGNORECASE)
    return int(m.group(1)) if m else None

def parse_section(section_text):
    return {
        "top_cm": find_cm(r"(?:Top|Alpsdaira|Kurobishi|Yamabiko)[^0-9]{0,25}(\d+)\s*cm", section_text),
        "base_cm": find_cm(r"(?:Base|Gondola base)[^0-9]{0,25}(\d+)\s*cm", section_text),
        "new_cm": find_cm(r"New snowfall[^0-9]{0,40}(\d+)\s*cm", section_text),
        "excerpt": section_text[:280].strip(),
    }

def slice_resort(full_text, anchors):
    for anchor in anchors:
        idx = full_text.find(anchor)
        if idx != -1:
            return full_text[idx:idx + 700]
    return ""

def main():
    output = {
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "resorts": {},
    }

    for area, cfg in SOURCES.items():
        try:
            resp = requests.get(cfg["url"], headers=HEADERS, timeout=15)
            resp.raise_for_status()
            soup = BeautifulSoup(resp.text, "html.parser")
            text = soup.get_text(" ", strip=True)

            # Grab the report date (e.g. "Thursday 24th December 2026")
            date_match = re.search(
                r"(?:Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday)\s+\d{1,2}(?:st|nd|rd|th)\s+\w+\s+20\d{2}",
                text,
            )
            report_date = date_match.group(0) if date_match else None

            for resort_id, anchors in cfg["resorts"].items():
                chunk = slice_resort(text, anchors)
                data = parse_section(chunk) if chunk else {}
                data["report_date"] = report_date
                data["source_url"] = cfg["url"]
                output["resorts"][resort_id] = data

            print(f"OK: {area} ({report_date})")
        except Exception as exc:
            print(f"ERR {area}: {exc}")
        time.sleep(2)

    with open("snow_data.json", "w", encoding="utf-8") as f:
        json.dump(output, f, ensure_ascii=False, indent=2)

if __name__ == "__main__":
    main()
