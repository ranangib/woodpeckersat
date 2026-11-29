import re, os

base = r'c:\Users\br310\SAT'

pages = {}
pages['best-sat-resources.html'] = {
        'title': 'Best SAT Resources | Free SAT Prep & Study Guides | WoodpeckerSAT',
        'desc': 'Explore the best SAT preparation resources including OnePrep, Acely, SAT Question Bank.',
        'ogTitle': 'Best SAT Resources | Free SAT Prep & Study Guides | WoodpeckerSAT',
        'ogDesc': 'Explore useful SAT prep resources including free WoodpeckerSAT practice.',
        'twTitle': 'Best SAT Resources | Free SAT Prep & Study Guides | WoodpeckerSAT',
        'twDesc': 'Explore the best SAT preparation resources including free WoodpeckerSAT practice.',
        'pageType': 'WebPage',
        'breadName': 'Best SAT Resources',
        'pageUrl': 'https://woodpeckersat.online/best-sat-resources.html'
    }
pages['contact.html'] = {
        'title': 'Contact WoodpeckerSAT | SAT Practice Support & Feedback',
        'desc': 'Contact WoodpeckerSAT with questions, feedback, or suggestions about free Digital SAT practice.',
        'ogTitle': 'Contact WoodpeckerSAT | SAT Practice Support & Feedback',
        'ogDesc': 'Contact WoodpeckerSAT with questions, feedback, or suggestions about free Digital SAT practice.',
        'twTitle': 'Contact WoodpeckerSAT | SAT Practice Support & Feedback',
        'twDesc': 'Contact WoodpeckerSAT with questions, feedback, or suggestions about free Digital SAT practice.',
        'pageType': 'WebPage',
        'breadName': 'Contact',
        'pageUrl': 'https://woodpeckersat.online/contact.html'
    }
pages['free-mentorship.html'] = {
        'title': 'Free SAT Mentorship | Ask a 1500 Scorer | WoodpeckerSAT',
        'desc': 'Get free SAT mentorship from a 1500 scorer. Ask about SAT strategies, college applications, or test-day anxiety.',
        'ogTitle': 'Free SAT Mentorship | Ask a 1500 Scorer | WoodpeckerSAT',
        'ogDesc': 'Send a private question about SAT strategies, college applications, or test-day anxiety.',
        'twTitle': 'Free SAT Mentorship | Ask a 1500 Scorer | WoodpeckerSAT',
        'twDesc': 'Get free SAT mentorship from a 1500 scorer.',
        'pageType': 'WebPage',
        'breadName': 'Free Mentorship',
        'pageUrl': 'https://woodpeckersat.online/free-mentorship.html'
    }
pages['grammar-plan.html'] = {
        'title': 'Free 11-Day Digital SAT Grammar Study Plan | WoodpeckerSAT',
        'desc': 'Follow a free 11-day Digital SAT grammar study plan with practice sets, review days, and links to clear grammar explanations.',
        'ogTitle': 'Free 11-Day Digital SAT Grammar Study Plan | WoodpeckerSAT',
        'ogDesc': 'Build a daily Digital SAT grammar study habit with a free 11-day practice and review schedule.',
        'twTitle': 'Free 11-Day Digital SAT Grammar Study Plan | WoodpeckerSAT',
        'twDesc': 'Follow a free 11-day Digital SAT grammar study plan with practice sets and review days.',
        'pageType': 'LearningResource',
        'breadName': 'Grammar Study Plan',
        'pageUrl': 'https://woodpeckersat.online/grammar-plan.html'
    }
pages['grammar.html'] = {
        'title': 'Digital SAT Grammar Rules &amp; Examples | Free Study Guide | WoodpeckerSAT',
        'desc': 'Learn Digital SAT punctuation and grammar rules with examples for clauses, commas, semicolons, agreement, verbs, pronouns, and modifiers.',
        'ogTitle': 'Digital SAT Grammar Rules &amp; Examples | Free Study Guide | WoodpeckerSAT',
        'ogDesc': 'Review Digital SAT punctuation and grammar rules with examples, a step-by-step method, and links to free practice questions.',
        'twTitle': 'Digital SAT Grammar Rules &amp; Examples | Free Study Guide | WoodpeckerSAT',
        'twDesc': 'Learn Digital SAT punctuation and grammar rules with examples for clauses, commas, semicolons, agreement, verbs, pronouns, and modifiers.',
        'pageType': 'LearningResource',
        'breadName': 'Grammar Guide',
        'pageUrl': 'https://woodpeckersat.online/grammar.html'
    }
pages['privacy.html'] = {
        'title': 'Privacy Policy | WoodpeckerSAT - SAT Practice &amp; Data',
        'desc': 'Learn how WoodpeckerSAT handles locally saved practice progress, analytics, and question submissions.',
        'ogTitle': 'Privacy Policy | WoodpeckerSAT',
        'ogDesc': 'Learn how WoodpeckerSAT handles locally saved practice progress, analytics, and question submissions.',
        'twTitle': 'Privacy Policy | WoodpeckerSAT',
        'twDesc': 'Learn how WoodpeckerSAT handles locally saved practice progress, analytics, and question submissions.',
        'pageType': 'WebPage',
        'breadName': 'Privacy',
        'pageUrl': 'https://woodpeckersat.online/privacy.html'
    }
pages['reading-practice.html'] = {
        'title': 'SAT Reading &amp; Writing Practice | 2,000+ Free Questions | WoodpeckerSAT',
        'desc': 'Browse and practice free SAT Reading and Writing questions across four domains. Save your progress on this device.',
        'ogTitle': 'SAT Reading &amp; Writing Practice | 2,000+ Free Questions | WoodpeckerSAT',
        'ogDesc': 'Browse and practice free SAT Reading and Writing questions. Save your progress on this device.',
        'twTitle': 'SAT Reading &amp; Writing Practice | 2,000+ Free Questions | WoodpeckerSAT',
        'twDesc': 'Browse and practice free SAT Reading and Writing questions across four domains.',
        'pageType': 'WebPage',
        'breadName': 'Reading Practice',
        'pageUrl': 'https://woodpeckersat.online/reading-practice.html'
    }
pages['rewards.html'] = {
        'title': 'WoodpeckerSAT Rewards | Share &amp; Earn Rewards | SAT Referral Program',
        'desc': 'Share your referral link and earn rewards when friends sign up for free SAT practice.',
        'ogTitle': 'WoodpeckerSAT Rewards | Share &amp; Earn Rewards | SAT Referral Program',
        'ogDesc': 'Share your referral link with a friend. When they sign up using it, you become eligible for a free gift.',
        'twTitle': 'WoodpeckerSAT Rewards | Share &amp; Earn Rewards | SAT Referral Program',
        'twDesc': 'Share your referral link and earn rewards when friends sign up for free SAT practice.',
        'pageType': 'WebPage',
        'breadName': 'Rewards',
        'pageUrl': 'https://woodpeckersat.online/rewards.html'
    }
pages['sat-grammar-practice-test-3.html'] = {
        'title': 'Timed SAT Grammar Quiz Part 3 | 29 Free Questions | WoodpeckerSAT',
        'desc': 'Timed Digital SAT grammar quiz, Part 3: 29 free questions with 30 seconds per question, instant feedback, and explanations.',
        'ogTitle': 'Timed SAT Grammar Quiz Part 3 | 29 Free Questions | WoodpeckerSAT',
        'ogDesc': 'Timed Digital SAT grammar quiz, Part 3: 29 free questions with 30 seconds per question.',
        'twTitle': 'Timed SAT Grammar Quiz Part 3 | 29 Free Questions | WoodpeckerSAT',
        'twDesc': 'Timed Digital SAT grammar quiz, Part 3: 29 free questions with 30 seconds per question.',
        'pageType': 'Quiz',
        'breadName': 'Grammar Quiz Part 3',
        'pageUrl': 'https://woodpeckersat.online/sat-grammar-practice-test-3.html'
    }
pages['sat-grammar-videos.html'] = {
        'title': 'SAT Grammar Video Lesson | WoodpeckerSAT',
        'desc': 'Watch a helpful video to learn SAT grammar, then practice Digital SAT Reading and Writing questions.',
        'ogTitle': 'SAT Grammar Video Lesson | WoodpeckerSAT',
        'ogDesc': 'Watch a helpful video to learn SAT grammar and build your Reading and Writing skills.',
        'twTitle': 'SAT Grammar Video Lesson | WoodpeckerSAT',
        'twDesc': 'Watch a helpful video to learn SAT grammar, then practice Digital SAT Reading and Writing questions.',
        'pageType': 'WebPage',
        'breadName': 'Grammar Video',
        'pageUrl': 'https://woodpeckersat.online/sat-grammar-videos.html'
    }
pages['upload.html'] = {
        'title': 'Submit 10 SAT Questions for Free Mentorship | WoodpeckerSAT',
        'desc': 'Submit 10 multiple-choice SAT Math or English questions to qualify for free mentorship from a recent 1500 scorer.',
        'ogTitle': 'Submit 10 SAT Questions for Free Mentorship | WoodpeckerSAT',
        'ogDesc': 'Submit 10 multiple-choice SAT Math or English questions to qualify for free mentorship.',
        'twTitle': 'Submit 10 SAT Questions for Free Mentorship | WoodpeckerSAT',
        'twDesc': 'Submit 10 SAT Math or English questions to qualify for free mentorship with a recent 1500 scorer.',
        'pageType': 'WebPage',
        'breadName': 'Submit Questions',
        'pageUrl': 'https://woodpeckersat.online/upload.html'
    }
pages['volunteer-hours.html'] = {
        'title': 'Earn Volunteer Hours / NHS Hours | WoodpeckerSAT',
        'desc': 'Earn 1 NHS or service hour by creating a useful SAT cheat sheet.',
        'ogTitle': 'Earn Volunteer Hours / NHS Hours | WoodpeckerSAT',
        'ogDesc': 'Earn 1 NHS or service hour by creating a useful SAT cheat sheet.',
        'twTitle': 'Earn Volunteer Hours / NHS Hours | WoodpeckerSAT',
        'twDesc': 'Earn 1 NHS or service hour by creating a useful SAT cheat sheet.',
        'pageType': 'WebPage',
        'breadName': 'Volunteer Hours',
        'pageUrl': 'https://woodpeckersat.online/volunteer-hours.html'
    }
pages['practice-test.html'] = {
        'title': 'SAT Practice Test | Full-Length Digital SAT | WoodpeckerSAT',
        'desc': 'Take a full Digital SAT Reading &amp; Writing practice test with timer and instant scoring.',
        'ogTitle': 'SAT Practice Test | Full-Length Digital SAT | WoodpeckerSAT',
        'ogDesc': 'Take a full Digital SAT Reading &amp; Writing practice test with timer and instant scoring.',
        'twTitle': 'SAT Practice Test | Full-Length Digital SAT | WoodpeckerSAT',
        'twDesc': 'Take a full Digital SAT Reading &amp; Writing practice test with timer and instant scoring.',
        'pageType': 'WebPage',
        'breadName': 'Practice Test',
        'pageUrl': 'https://woodpeckersat.online/practice-test.html'
    }
for fname, pg in pages.items():
    path = os.path.join(base, fname)
    with open(path, 'r', encoding='utf-8') as f:
        c = f.read()
    
    c = re.sub(r'<meta name="description"[^>]*>', f'<meta name="description" content="{pg["desc"]}">', c)
    c = re.sub(r'<meta property="og:title"[^>]*>', f'<meta property="og:title" content="{pg["ogTitle"]}">', c)
    c = re.sub(r'<meta property="og:description"[^>]*>', f'<meta property="og:description" content="{pg["ogDesc"]}">', c)
    if 'og:image:width' not in c:
        c = c.replace('<meta property="og:image" content="https://woodpeckersat.online/assets/woodpecker-1500-instagram.png">',
                      '<meta property="og:image" content="https://woodpeckersat.online/assets/woodpecker-1500-instagram.png">\n    <meta property="og:image:width" content="1500">\n    <meta property="og:image:height" content="1500">')
    c = re.sub(r'<meta name="twitter:card" content="summary">',
               f'<meta name="twitter:card" content="summary_large_image">\n    <meta name="twitter:title" content="{pg["twTitle"]}">\n    <meta name="twitter:description" content="{pg["twDesc"]}">\n    <meta name="twitter:image" content="https://woodpeckersat.online/assets/woodpecker-1500-instagram.png">', c)
    c = re.sub(r'<title>[^<]*</title>', f'<title>{pg["title"]}</title>', c)
    c = re.sub(r'<script type="application/ld\+json">.*?</script>', '', c, flags=re.DOTALL)
    
    jsonld = f'''    <script type="application/ld+json">
{{
    "@context": "https://schema.org",
    "@graph": [
        {{
            "@type": "{pg['pageType']}",
            "@id": "{pg['pageUrl']}#webpage",
            "url": "{pg['pageUrl']}",
            "name": "{pg['title']}",
            "description": "{pg['desc']}",
            "inLanguage": "en-US",
            "isPartOf": {{ "@id": "https://woodpeckersat.online/#website" }}
        }},
        {{
            "@type": "WebSite",
            "@id": "https://woodpeckersat.online/#website",
            "name": "WoodpeckerSAT",
            "url": "https://woodpeckersat.online/",
            "publisher": {{
                "@type": "EducationalOrganization",
                "@id": "https://woodpeckersat.online/#organization",
                "name": "WoodpeckerSAT",
                "url": "https://woodpeckersat.online/"
            }}
        }},
        {{
            "@type": "EducationalOrganization",
            "@id": "https://woodpeckersat.online/#organization",
            "name": "WoodpeckerSAT",
            "url": "https://woodpeckersat.online/",
            "logo": "https://woodpeckersat.online/assets/favicon.png",
            "contactPoint": {{
                "@type": "ContactPoint",
                "contactType": "customer service",
                "email": "ranangib@gmail.com",
                "availableLanguage": "en"
            }}
        }},
        {{
            "@type": "BreadcrumbList",
            "@id": "{pg['pageUrl']}#breadcrumb",
            "itemListElement": [
                {{
                    "@type": "ListItem",
                    "position": 1,
                    "name": "Home",
                    "item": "https://woodpeckersat.online/"
                }},
                {{
                    "@type": "ListItem",
                    "position": 2,
                    "name": "{pg['breadName']}",
                    "item": "{pg['pageUrl']}"
                }}
            ]
        }}
    ]
}}
</script>'''
    
    c = c.replace('</head>', jsonld + '\n</head>')
    
    with open(path, 'w', encoding='utf-8') as f:
        f.write(c)
    print(fname + ' DONE')
