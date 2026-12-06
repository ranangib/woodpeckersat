from pathlib import Path
from xml.etree import ElementTree

root = Path(__file__).resolve().parent
namespace = {"sitemap": "http://www.sitemaps.org/schemas/sitemap/0.9"}
sitemap = ElementTree.parse(root / "sitemap.xml")
urls = [
    element.text
    for element in sitemap.findall(".//sitemap:loc", namespace)
    if element.text
]

if len(urls) != len(set(urls)):
    raise ValueError("sitemap.xml contains duplicate URLs")

(root / "all_urls.txt").write_text("\n".join(urls) + "\n", encoding="utf-8")
print(f"Wrote {len(urls)} canonical sitemap URLs to all_urls.txt")