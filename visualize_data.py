import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

# 1. Load your dataset
df = pd.read_csv('student_data.csv')

# 2. Set the style
plt.figure(figsize=(10, 6))
sns.set_theme(style="whitegrid")

# 3. Create a scatter plot: Speed vs. Accuracy
# This is the most important view to tell Fast Learners from Rushers
sns.scatterplot(
    data=df, 
    x='time_per_question', 
    y='avg_quiz_score', 
    alpha=0.6
)

plt.title('Student Distribution: Speed vs. Accuracy')
plt.xlabel('Time per Question (Seconds)')
plt.ylabel('Average Quiz Score (%)')

# 4. Save the plot so you can show your team
plt.savefig('student_distribution.png')
print("✅ Visualization saved as 'student_distribution.png'. Open it to check your clusters!")
plt.show()