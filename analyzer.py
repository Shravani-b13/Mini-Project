import pandas as pd
import numpy as np
from sqlalchemy import create_engine, text
import os
from dotenv import load_dotenv

load_dotenv()


def get_engine():
    url = (
        f"mysql+pymysql://{os.getenv('DB_USER')}:{os.getenv('DB_PASSWORD')}"
        f"@{os.getenv('DB_HOST')}:{os.getenv('DB_PORT')}/{os.getenv('DB_NAME')}"
    )
    return create_engine(url)


def uuid_to_str(val):
    if isinstance(val, (bytes, bytearray)):
        h = val.hex()
        return f"{h[0:8]}-{h[8:12]}-{h[12:16]}-{h[16:20]}-{h[20:]}"
    return str(val)


def analyze_student(student_id: str, exam_goal_id: str) -> dict:
    engine = get_engine()

    attempts_query = text("""
        SELECT
            qa.id                       AS attempt_id,
            qa.score                    AS score,
            qa.total_marks              AS total_marks,
            qa.accuracy_percent         AS accuracy_percent,
            qa.total_time_taken_seconds AS total_time_taken_seconds,
            q.topic_id                  AS topic_id,
            t.topic_name                AS topic_name,
            t.proficiency               AS proficiency,
            q.difficulty                AS difficulty,
            qa.attempted_at             AS attempted_at
        FROM quiz_attempts qa
        JOIN quizzes q  ON qa.quiz_id  = q.id
        JOIN topics  t  ON q.topic_id  = t.id
        WHERE LOWER(HEX(qa.student_id))  = LOWER(REPLACE(:student_id,  '-', ''))
        AND   LOWER(HEX(t.exam_goal_id)) = LOWER(REPLACE(:exam_goal_id, '-', ''))
        AND   qa.status = 'COMPLETED'
    """)

    responses_query = text("""
        SELECT
            qr.quiz_attempt_id          AS quiz_attempt_id,
            qr.is_correct               AS is_correct,
            qr.time_taken_seconds       AS time_taken_seconds,
            q2.topic_id                 AS topic_id
        FROM question_responses qr
        JOIN questions q  ON qr.question_id = q.id
        JOIN quizzes   q2 ON q.quiz_id      = q2.id
        JOIN topics    t  ON q2.topic_id    = t.id
        WHERE LOWER(HEX(t.exam_goal_id)) = LOWER(REPLACE(:exam_goal_id, '-', ''))
        AND EXISTS (
            SELECT 1 FROM quiz_attempts qa
            WHERE qa.id = qr.quiz_attempt_id
            AND LOWER(HEX(qa.student_id)) = LOWER(REPLACE(:student_id, '-', ''))
        )
    """)

    study_log_query = text("""
        SELECT
            stl.topic_id                        AS topic_id,
            SUM(stl.duration_minutes)           AS total_study_minutes
        FROM study_time_logs stl
        JOIN topics t ON stl.topic_id = t.id
        WHERE LOWER(HEX(stl.student_id))  = LOWER(REPLACE(:student_id,  '-', ''))
        AND   LOWER(HEX(t.exam_goal_id))  = LOWER(REPLACE(:exam_goal_id, '-', ''))
        GROUP BY stl.topic_id
    """)

    with engine.connect() as conn:
        attempts_df  = pd.read_sql(attempts_query,  conn,
                params={"student_id": student_id, "exam_goal_id": exam_goal_id})
        responses_df = pd.read_sql(responses_query, conn,
                params={"student_id": student_id, "exam_goal_id": exam_goal_id})
        study_log_df = pd.read_sql(study_log_query, conn,
                params={"student_id": student_id, "exam_goal_id": exam_goal_id})

    if attempts_df.empty:
        return {"error": "Not enough data to analyze"}

    # ── Force numeric types ────────────────────────────────────────────
    attempts_df['score'] = pd.to_numeric(
            attempts_df['score'], errors='coerce').fillna(0)
    attempts_df['total_marks'] = pd.to_numeric(
            attempts_df['total_marks'], errors='coerce').fillna(10)
    attempts_df['accuracy_percent'] = pd.to_numeric(
            attempts_df['accuracy_percent'], errors='coerce').fillna(0)
    attempts_df['total_time_taken_seconds'] = pd.to_numeric(
            attempts_df['total_time_taken_seconds'], errors='coerce').fillna(0)

    if not responses_df.empty:
        responses_df['is_correct'] = pd.to_numeric(
                responses_df['is_correct'], errors='coerce').fillna(0)
        responses_df['time_taken_seconds'] = pd.to_numeric(
                responses_df['time_taken_seconds'], errors='coerce').fillna(0)

    if not study_log_df.empty:
        study_log_df['total_study_minutes'] = pd.to_numeric(
                study_log_df['total_study_minutes'], errors='coerce').fillna(0)

    # ── Convert binary UUID columns to string ─────────────────────────
    attempts_df['topic_id'] = attempts_df['topic_id'].apply(uuid_to_str)
    attempts_df['attempt_id'] = attempts_df['attempt_id'].apply(uuid_to_str)

    if not responses_df.empty:
        responses_df['topic_id'] = responses_df['topic_id'].apply(uuid_to_str)
        responses_df['quiz_attempt_id'] = responses_df['quiz_attempt_id'].apply(uuid_to_str)

    if not study_log_df.empty:
        study_log_df['topic_id'] = study_log_df['topic_id'].apply(uuid_to_str)

    # ── Per-topic stats ────────────────────────────────────────────────
    topic_stats = attempts_df.groupby(
            ['topic_id', 'topic_name', 'proficiency']).agg(
        avg_score        =('score',                    'mean'),
        avg_accuracy     =('accuracy_percent',         'mean'),
        avg_time_seconds =('total_time_taken_seconds', 'mean'),
        attempt_count    =('attempt_id',               'count'),
        total_marks      =('total_marks',              'mean')
    ).reset_index()

    # ── Per-question time per topic ────────────────────────────────────
    if not responses_df.empty:
        q_time = responses_df.groupby('topic_id').agg(
            avg_q_time   =('time_taken_seconds', 'mean'),
            correct_rate =('is_correct',         'mean')
        ).reset_index()
        topic_stats = topic_stats.merge(q_time, on='topic_id', how='left')
    else:
        topic_stats['avg_q_time']   = 0.0
        topic_stats['correct_rate'] = 0.0

    topic_stats['avg_q_time']   = topic_stats['avg_q_time'].fillna(0).astype(float)
    topic_stats['correct_rate'] = topic_stats['correct_rate'].fillna(0).astype(float)

    # ── Merge study time ───────────────────────────────────────────────
    if not study_log_df.empty:
        topic_stats = topic_stats.merge(study_log_df, on='topic_id', how='left')
    else:
        topic_stats['total_study_minutes'] = 0

    topic_stats['total_study_minutes'] = pd.to_numeric(
            topic_stats['total_study_minutes'], errors='coerce').fillna(0)

    # ── Weakness score ─────────────────────────────────────────────────
    # Formula:
    # weakness = (1 - accuracy/100) * 0.5
    #          + (avg_q_time / max_q_time) * 0.3
    #          + (1 - correct_rate) * 0.2
    max_q_time = float(topic_stats['avg_q_time'].max())
    if max_q_time == 0:
        max_q_time = 1.0

    topic_stats['weakness_score'] = (
        (1 - topic_stats['avg_accuracy'].astype(float) / 100) * 0.5 +
        (topic_stats['avg_q_time'].astype(float) / max_q_time) * 0.3 +
        (1 - topic_stats['correct_rate'].astype(float)) * 0.2
    )

    # ── Priority — weaker = lower number = higher priority ─────────────
    topic_stats = topic_stats.sort_values(
            'weakness_score', ascending=False).reset_index(drop=True)
    topic_stats['priority'] = topic_stats.index + 1

    # ── Classify each topic ────────────────────────────────────────────
    def classify(row):
        acc    = float(row['avg_accuracy'])
        q_time = float(row['avg_q_time'])
        if acc >= 75 and q_time <= 30:
            return 'STRONG'
        elif acc < 50 or q_time > 60:
            return 'WEAK'
        else:
            return 'MODERATE'

    topic_stats['classification'] = topic_stats.apply(classify, axis=1)

    # ── Build recommendations ──────────────────────────────────────────
    recommendations = []
    for _, row in topic_stats.iterrows():
        topic_id = uuid_to_str(row['topic_id'])

        recommendations.append({
            'topicId':           topic_id,
            'topicName':         str(row['topic_name']),
            'priority':          int(row['priority']),
            'weaknessScore':     round(float(row['weakness_score']), 3),
            'avgAccuracy':       round(float(row['avg_accuracy']), 1),
            'avgTimeSecs':       round(float(row['avg_time_seconds']), 1),
            'avgQTimeSecs':      round(float(row['avg_q_time']), 1),
            'correctRate':       round(float(row['correct_rate']) * 100, 1),
            'attemptCount':      int(row['attempt_count']),
            'totalStudyMinutes': int(row['total_study_minutes']),
            'classification':    str(row['classification']),
            'recommendation':    get_recommendation(row)
        })

    return {
        'studentId':       student_id,
        'examGoalId':      exam_goal_id,
        'totalTopics':     len(recommendations),
        'weakTopics':      len([r for r in recommendations
                                if r['classification'] == 'WEAK']),
        'strongTopics':    len([r for r in recommendations
                                if r['classification'] == 'STRONG']),
        'recommendations': recommendations
    }


def get_recommendation(row) -> str:
    topic   = str(row['topic_name'])
    cls     = str(row['classification'])
    q_time  = float(row['avg_q_time'])
    acc     = float(row['avg_accuracy'])

    if cls == 'WEAK':
        if q_time > 60:
            return (f"Increase daily study time for {topic}. "
                    f"You are taking too long per question — practice speed.")
        else:
            return (f"Focus heavily on {topic}. "
                    f"Accuracy is {round(acc, 1)}% — revisit fundamentals.")
    elif cls == 'MODERATE':
        return (f"{topic} needs regular practice. "
                f"Attempt more quizzes to improve consistency.")
    else:
        return (f"{topic} is strong at {round(acc, 1)}% accuracy. "
                f"Maintain with weekly revision only.")