import joblib
import numpy as np

def get_strategy_details(cluster_id):
    """Maps the cluster number to human-readable advice and math factors."""
    strategies = {
        0: {"type": "Steady Learner", "multiplier": 1.0, "advice": "On track! Stick to the plan."},
        1: {"type": "Fast Learner", "multiplier": 0.8, "advice": "You're ahead! Try some advanced challenges."},
        2: {"type": "Rusher", "multiplier": 1.4, "advice": "High speed, low accuracy. Slow down and review."},
        3: {"type": "Struggler", "multiplier": 1.8, "advice": "Don't give up! We've added extra time for core concepts."}
    }
    return strategies.get(cluster_id, {"type": "General", "multiplier": 1.0, "advice": "Keep studying!"})

def analyze_student(stats):
    """Predicts the cluster based on input stats."""
    model = joblib.load('models/student_cluster_model.pkl')
    scaler = joblib.load('models/data_scaler.pkl')
    
    scaled_stats = scaler.transform([stats])
    cluster = model.predict(scaled_stats)[0]
    
    return get_strategy_details(cluster)