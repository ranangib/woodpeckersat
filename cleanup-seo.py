import re, os

base = r'c:\Users\br310\SAT'

files = [
    'best-sat-resources.html',
    'contact.html',
    'free-mentorship.html',
    'grammar-plan.html',
    'grammar.html',
    'privacy.html',
    'reading-practice.html',
    'rewards.html',
    'sat-grammar-practice-test-3.html',
    'sat-grammar-videos.html',
    'upload.html',
    'volunteer-hours.html',
    'practice-test.html',
    'about.html'
]

for fname in files:
    path = os.path.join(base, fname)
    with open(path, 'r', encoding='utf-8') as f:
        c = f.read()
    
    # Remove literal `r`n characters (malformed line breaks from earlier edits)
    c = c.replace('`r`n', '\n')
    
    # Remove duplicate og:image:width/height (keep only first occurrence)
    og_img_width_matches = list(re.finditer(r'<meta property="og:image:width" content="1500">', c))
    if len(og_img_width_matches) > 1:
        # Remove all but the first
        for m in reversed(og_img_width_matches[1:]):
            c = c[:m.start()] + c[m.end():]
    
    og_img_height_matches = list(re.finditer(r'<meta property="og:image:height" content="1500">', c))
    if len(og_img_height_matches) > 1:
        for m in reversed(og_img_height_matches[1:]):
            c = c[:m.start()] + c[m.end():]
    
    # Remove duplicate twitter:title (keep first)
    tw_title_matches = list(re.finditer(r'<meta name="twitter:title" content="[^"]*">', c))
    if len(tw_title_matches) > 1:
        for m in reversed(tw_title_matches[1:]):
            c = c[:m.start()] + c[m.end():]
    
    # Remove duplicate twitter:description (keep first)
    tw_desc_matches = list(re.finditer(r'<meta name="twitter:description" content="[^"]*">', c))
    if len(tw_desc_matches) > 1:
        for m in reversed(tw_desc_matches[1:]):
            c = c[:m.start()] + c[m.end():]
    
    # Remove duplicate twitter:image (keep first)
    tw_img_matches = list(re.finditer(r'<meta name="twitter:image" content="[^"]*">', c))
    if len(tw_img_matches) > 1:
        for m in reversed(tw_img_matches[1:]):
            c = c[:m.start()] + c[m.end():]
    
    # Remove duplicate og:image dimensions lines that are adjacent
    c = re.sub(r'(<meta property="og:image:width" content="1500">\s*<meta property="og:image:height" content="1500">\s*)+', r'\1', c)
    
    with open(path, 'w', encoding='utf-8') as f:
        f.write(c)
    print(fname + ' CLEANED')