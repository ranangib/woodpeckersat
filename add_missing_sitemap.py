import re

with open('sitemap.xml', 'r', encoding='utf-8') as f:
    content = f.read()

# Find the last </url> before </urlset>
missing = '''  <url>
    <loc>https://woodpeckersat.online/contact.html</loc>
    <lastmod>2026-12-07</lastmod>
  </url>
  <url>
    <loc>https://woodpeckersat.online/privacy.html</loc>
    <lastmod>2026-12-07</lastmod>
  </url>
  <url>
    <loc>https://woodpeckersat.online/upload.html</loc>
    <lastmod>2026-12-07</lastmod>
  </url>
  <url>
    <loc>https://woodpeckersat.online/volunteer-hours.html</loc>
    <lastmod>2026-12-07</lastmod>
  </url>
  <url>
    <loc>https://woodpeckersat.online/question-studio/</loc>
    <lastmod>2026-12-07</lastmod>
  </url>'''

content = content.replace('</urlset>', missing + '\n</urlset>')

with open('sitemap.xml', 'w', encoding='utf-8') as f:
    f.write(content)

print("Added missing pages to sitemap")