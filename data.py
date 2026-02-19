import pandas as pd
import numpy as np

np.random.seed(42)
n_rows = 1000

def create_data():
    # 1. Steady Learners (High effort, High reward)
    c1 = 300
    df1 = pd.DataFrame({
        'study_hours': np.random.normal(35, 5, c1),
        'avg_quiz_score': np.random.normal(85, 5, c1),
        'completion_rate': np.random.normal(90, 5, c1),
        'time_per_question': np.random.normal(100, 10, c1)
    })

    # 2. Fast Learners (Low effort, High reward) <-- NEW!
    c2 = 200
    df2 = pd.DataFrame({
        'study_hours': np.random.normal(15, 3, c2),
        'avg_quiz_score': np.random.normal(90, 4, c2),
        'completion_rate': np.random.normal(95, 3, c2),
        'time_per_question': np.random.normal(50, 8, c2)
    })

    # 3. Rushers (Low effort, Medium/Low reward, VERY fast)
    c3 = 250
    df3 = pd.DataFrame({
        'study_hours': np.random.normal(10, 3, c3),
        'avg_quiz_score': np.random.normal(55, 12, c3),
        'completion_rate': np.random.normal(40, 10, c3),
        'time_per_question': np.random.normal(30, 5, c3)
    })

    # 4. Strugglers (High effort, Low reward, Slow)
    c4 = 250
    df4 = pd.DataFrame({
        'study_hours': np.random.normal(25, 6, c4),
        'avg_quiz_score': np.random.normal(45, 10, c4),
        'completion_rate': np.random.normal(35, 12, c4),
        'time_per_question': np.random.normal(180, 25, c4)
    })

    df = pd.concat([df1, df2, df3, df4]).sample(frac=1).reset_index(drop=True)
    
    # Clean up any impossible values (like scores > 100)
    df['avg_quiz_score'] = df['avg_quiz_score'].clip(0, 100)
    df['completion_rate'] = df['completion_rate'].clip(0, 100)
    
    df.to_csv('student_data.csv', index=False)
    print("✅ Created improved synthetic_student_data.csv with 4 Student Types!")

if __name__ == "__main__":
    create_data()