import re

with open('sitemap.xml', 'r', encoding='utf-8') as f:
    content = f.read()

# HTML files use canonical URLs without trailing slashes.
content = re.sub(
    r'(https://woodpeckersat\.online/[^\s<]*\.html)/',
    r'\1',
    content
)

with open('sitemap.xml', 'w', encoding='utf-8') as f:
    f.write(content)

print("Normalized .html trailing slashes in sitemap.xml")