from html.parser import HTMLParser

class MyHTMLParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.stack = []
        self.void = {'area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'}
        self.errors = []
    def handle_starttag(self, tag, attrs):
        if tag not in self.void:
            self.stack.append(tag)
    def handle_endtag(self, tag):
        if tag in self.void:
            return
        if self.stack and self.stack[-1] == tag:
            self.stack.pop()
        else:
            self.errors.append(f"Unmatched close tag </{tag}>. Stack: {self.stack[-5:]}")

files = [
    r"C:\Users\br310\SAT\study-planner.html",
    r"C:\Users\br310\SAT\reading-practice.html",
    r"C:\Users\br310\SAT\sat-reading-writing-strategic-skipping.html",
    r"C:\Users\br310\SAT\practice-test.html",
    r"C:\Users\br310\SAT\index.html",
]

for fpath in files:
    with open(fpath, 'r', encoding='utf-8') as f:
        content = f.read()
    parser = MyHTMLParser()
    parser.feed(content)
    import os
    name = os.path.basename(fpath)
    if parser.errors:
        print(f"{name}: ERRORS - {parser.errors[:3]}")
    elif parser.stack:
        print(f"{name}: UNCLOSED - {parser.stack[-5:]}")
    else:
        print(f"{name}: OK")
