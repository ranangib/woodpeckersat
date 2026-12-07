import re

with open('sitemap.xml', 'r', encoding='utf-8') as f:
    content = f.read()

# Remove trailing slash from blog URLs (but keep root /)
content = re.sub(
    r'(https://woodpeckersat\.online/blogs[^<]*)/',
    r'\1',
    content
)

with open('sitemap.xml', 'w', encoding='utf-8') as f:
    f.write(content)

print("Fixed trailing slashes in sitemap.xml")