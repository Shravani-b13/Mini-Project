from study_strategy import analyze_student

def calculate_plan(student_stats, chapters, days):
    # Get the AI's strategy for this student
    strategy = analyze_student(student_stats)
    
    # Use the multiplier from that strategy
    factor = strategy['multiplier']
    
    total_time = chapters * 2 * factor
    daily_time = total_time / days
    
    return {
        "Profile": strategy['type'],
        "Advice": strategy['advice'],
        "Daily Hours": round(daily_time, 1)
    }

# Test it
print(calculate_plan([2, 30, 15, 10], 5, 2))