import os
import csv

output_dir = r"C:\Users\br310\SAT\facebook-posts"

# Read all .txt files
posts = []
for f in sorted(os.listdir(output_dir)):
    if f.endswith('.txt'):
        with open(os.path.join(output_dir, f), 'r', encoding='utf-8') as fh:
            posts.append((f, fh.read()))

# Write to CSV
csv_path = r"C:\Users\br310\SAT\facebook-posts.csv"
with open(csv_path, 'w', encoding='utf-8', newline='') as f:
    writer = csv.writer(f)
    writer.writerow(['filename', 'post'])
    for name, text in posts:
        writer.writerow([name, text])

print(f"Wrote {len(posts)} posts to {csv_path}")
