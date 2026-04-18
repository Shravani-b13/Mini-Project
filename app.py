from flask import Flask, jsonify, request
from analyzer import analyze_student

app = Flask(__name__)


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ML module running"}), 200


@app.route("/analyze", methods=["POST"])
def analyze():
    data = request.get_json()

    student_id   = data.get("studentId")
    exam_goal_id = data.get("examGoalId")

    if not student_id or not exam_goal_id:
        return jsonify({
            "error": "studentId and examGoalId are required"
        }), 400

    try:
        result = analyze_student(student_id, exam_goal_id)
        return jsonify(result), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500


@app.route("/priorities", methods=["POST"])
def get_priorities():
    """
    Lighter endpoint — returns just topic priorities for plan regeneration
    """
    data = request.get_json()

    student_id   = data.get("studentId")
    exam_goal_id = data.get("examGoalId")

    if not student_id or not exam_goal_id:
        return jsonify({"error": "studentId and examGoalId required"}), 400

    try:
        result = analyze_student(student_id, exam_goal_id)

        if "error" in result:
            return jsonify(result), 400

        # Return only what Java needs for plan regeneration
        priorities = [
            {
                "topicId":        r["topicId"],
                "priority":       r["priority"],
                "classification": r["classification"],
                "weaknessScore":  r["weaknessScore"]
            }
            for r in result["recommendations"]
        ]

        return jsonify({
            "studentId":   student_id,
            "examGoalId":  exam_goal_id,
            "priorities":  priorities
        }), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500


if __name__ == "__main__":
    app.run(port=5000, debug=True)

def get_fallback_priorities(student_id, exam_goal_id):
    from analyzer import get_engine
    from sqlalchemy import text

    engine = get_engine()
    try:
        with engine.connect() as conn:
            topics = conn.execute(text("""
                SELECT t.id, t.topic_name, t.proficiency
                FROM topics t
                WHERE t.exam_goal_id = :exam_goal_id
            """), {"exam_goal_id": exam_goal_id}).fetchall()

            priorities = []
            for i, row in enumerate(topics):
                # BEGINNER = WEAK, INTERMEDIATE = MODERATE, ADVANCED = STRONG
                proficiency = row[2] if row[2] else "INTERMEDIATE"
                classification = (
                    "WEAK"     if proficiency == "BEGINNER" else
                    "STRONG"   if proficiency == "ADVANCED" else
                    "MODERATE"
                )
                priorities.append({
                    "topicId":        str(row[0]),
                    "priority":       i + 1,
                    "classification": classification,
                    "weaknessScore":  0.5
                })
            return priorities
    except Exception as e:
        return []