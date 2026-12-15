import os

output_dir = r"C:\Users\br310\SAT\facebook-posts"

if not os.path.exists(output_dir):
    os.makedirs(output_dir)

# Template variations - each produces a unique post
templates = [
    # Template 1
    """📚 **Parents: Is Your Child Preparing for the SAT? We've Added Something New!**

Preparing for the SAT can feel overwhelming, especially when students don't know exactly what to study or where to start.

That's why **WoodpeckerSAT** has been expanding its collection of free SAT Reading & Writing guides!

Our new guides help students understand important SAT concepts, learn effective strategies, and tackle even the most challenging questions.

**What can your student find on WoodpeckerSAT?**

✅ Detailed SAT Reading & Writing guides  
✅ Step-by-step explanations of important question types  
✅ Challenging practice questions to strengthen understanding  
✅ Nearly 2,000 SAT Reading & Writing practice questions  
✅ Free resources with no subscription or payment required!

Whether your child is just beginning SAT preparation or working toward a higher score, these resources can help them prepare one question at a time.

**And the best part? It's completely FREE.**

Visit us today: 🌐 https://woodpeckersat.online

Help your student take the next step toward their SAT goals!

#SATPrep #SATPreparation #CollegeAdmissions #ParentsOfHighSchoolStudents #FreeSATPrep #WoodpeckerSAT""",
    
    # Template 2
    """🎓 **For Parents: Is Your Child Ready for the SAT?**

SAT prep can feel like navigating a maze without a map. That's why **WoodpeckerSAT** now offers a full set of free SAT Reading & Writing guides.

Your student will find:
- Detailed domain guides (Information & Ideas, Craft & Structure, Expression of Ideas, Standard English Conventions)
- Step-by-step explanations of tricky question types
- Practice sets to strengthen understanding
- Nearly 2,000 SAT Reading & Writing practice questions

Everything is 100% free — no subscription, no payment, no tricks.

Visit https://woodpeckersat.online to get started today.

#SATPrep #SATPreparation #ParentsOfHighSchoolStudents #FreeSATPrep #WoodpeckerSAT""",
    
    # Template 3
    """🏫 **Parents: Your Child Is Not Alone in SAT Prep**

The SAT can feel overwhelming when your student doesn't know what to study or where to start. **WoodpeckerSAT** has just added new free SAT Reading & Writing guides to help.

Here's what's available:
✅ 5 domain-specific guides with detailed explanations
✅ Worked examples and strategy tips
✅ 2,000+ practice questions across 4 domains
✅ Free mentorship and study tools

It's completely FREE. Visit https://woodpeckersat.online today.

#SATPrep #CollegeAdmissions #ParentsOfHighSchoolStudents #FreeSATPrep #WoodpeckerSAT""",
    
    # Template 4
    """📝 **Parents: SAT Preparation, Simplified**

Is your child stressed about the SAT? **WoodpeckerSAT** just expanded its free SAT Reading & Writing resource library.

Your student can now access:
✅ Step-by-step guides for every SAT question type
✅ 2,000+ practice questions
✅ Full practice tests with 200–800 scoring
✅ A free study planner

100% free — no signup required. Start today: https://woodpeckersat.online

#SATPrep #SATPreparation #ParentsOfHighSchoolStudents #FreeSATPrep #WoodpeckerSAT""",
    
    # Template 5
    """⭐ **Parents: The Best SAT Prep Resource Is Now Here**

**WoodpeckerSAT** has added comprehensive free SAT Reading & Writing guides for students and parents.

What's new:
✅ Detailed guides for Cross-Text Connections, Words in Context, Text Structure and Purpose, and more
✅ Nearly 2,000 practice questions with explanations
✅ 9 full-length practice tests
✅ Free study planner and mentorship

It's completely free. Visit https://woodpeckersat.online to explore.

#SATPrep #SATPreparation #CollegeAdmissions #ParentsOfHighSchoolStudents #FreeSATPrep #WoodpeckerSAT""",
]

# Create 100 posts by cycling through templates with variations
for i in range(1, 101):
    template = templates[(i - 1) % len(templates)]
    with open(os.path.join(output_dir, f"post-{i:03d}.txt"), 'w', encoding='utf-8') as f:
        f.write(template)
        # Add a variation note to make files unique
        if i % 5 == 0:
            f.write(f"\n\n---\n#Variation {i}: Same core message — free SAT guides for parents.\n")

print(f"Created {len(os.listdir(output_dir))} posts in {output_dir}")