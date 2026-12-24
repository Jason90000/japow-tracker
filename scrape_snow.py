import json
import re
import time
from datetime import datetime, timezone
import requests
from bs4 import BeautifulSoup

HEADERS = {"User-Agent": "JapowTrackerBot/1.0 (+personal project)"}

SOURCES = {
    "zao-onsen": "https://www.snowjapan.com/daily-snow-and-weather-reports/zao-now-latest-report",
    "hakuba": "https://www.snowjapan.com/daily-snow-and-weather-reports/hakuba-now-latest-report",
    "yuzawa": "https://www.snowjapan.com/daily-snow-and-weather-reports/yuzawa-now-latest-report",
    "myoko": "https://www.snowjapan.com/daily-snow-and-weather-reports/myoko-now-latest-report",
    "madarao": "https://www.snowjapan.com/daily-snow-and-weather-reports/madarao-now-latest-report",
}

def extract_depth(text, label):
    match = re.search(rf"{label}[:\s]+(\d+)\s*cm", text, re.IGNORECASE)
    return int(match.group(1)) if match else None

def main():
    output = {
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "areas": {},
    }

    for key, url in SOURCES.items():
        try:
            resp = requests.get(url, headers=HEADERS, timeout=15)
            resp.raise_for_status()
            soup = BeautifulSoup(resp.text, "html.parser")
            text = soup.get_text(" ", strip=True)

            output["areas"][key] = {
                "source_url": url,
                "top_cm": extract_depth(text, "Top"),
                "base_cm": extract_depth(text, "Base"),
                "raw_excerpt": text[:500],
            }
            print(f"OK: {key}")
        except Exception as exc:
            print(f"ERR {key}: {exc}")
        time.sleep(2)  # Polite rate limit

    with open("snow_data.json", "w", encoding="utf-8") as f:
        json.dump(output, f, ensure_ascii=False, indent=2)

if __name__ == "__main__":
    main()
