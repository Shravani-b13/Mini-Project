const BASE_URL = 'http://localhost:8080/api';
//const BASE_URL = "http://localhost:8080";
const API = {

    // ── Student ──────────────────────────────────────────
    register: (data) =>
        post('/students/register', data),

    login: (email, password) =>
        postParams(`/students/login?email=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}`),

    getStudent: (id) =>
        get(`/students/${id}`),

    // ── Exam Goal ─────────────────────────────────────────
    createExamGoal: (data) =>
        post('/exam-goals', data),

    getExamGoals: (studentId) =>
        get(`/exam-goals/student/${studentId}`),

    // ── Topics ────────────────────────────────────────────
    createTopic: (data) =>
        post('/topics', data),

    getTopics: (examGoalId) =>
        get(`/topics/exam-goal/${examGoalId}`),

    deleteTopic: (id) =>
        del(`/topics/${id}`),

    // ── Study Plan ────────────────────────────────────────
    generatePlan: (studentId, examGoalId) =>
        post('/study-plan/generate', { studentId, examGoalId }),

    getPlan: (studentId, examGoalId) =>
        get(`/study-plan/${studentId}/${examGoalId}`),

    getTodayPlan: (studentId, examGoalId) =>
        get(`/study-plan/today/${studentId}/${examGoalId}`),

    markComplete: (itemId) =>
        patch(`/study-plan/item/${itemId}/complete`),

    checkEligibility: (studentId, examGoalId) =>
        get(`/study-plan/eligible/${studentId}/${examGoalId}`),

    // ── Quiz ──────────────────────────────────────────────
    generateQuizzes: (topicId) =>
        post('/quiz/generate', { topicId }),

    getQuizzesByTopic: (topicId) =>
        get(`/quiz/topic/${topicId}`),

    getQuiz: (quizId) =>
        get(`/quiz/${quizId}`),

    startAttempt: (quizId, studentId) =>
        post('/quiz/attempt/start', { quizId, studentId }),

    submitAttempt: (quizAttemptId, responses) =>
        post('/quiz/attempt/submit', { quizAttemptId, responses }),

    getAttempts: (studentId) =>
        get(`/quiz/attempts/${studentId}`),

    // ── Study Time Log ────────────────────────────────────
    logStudyTime: (data) =>
        post('/study-log', data),

    getStudyLogs: (studentId) =>
        get(`/study-log/student/${studentId}`),
};

// ── HTTP helpers ──────────────────────────────────────────
async function get(path) {
    const res = await fetch(BASE_URL + path);
    return res.json();
}

async function post(path, body) {
    const res = await fetch(BASE_URL + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });
    return res.json();
}

async function postParams(path) {
    const res = await fetch(BASE_URL + path, { method: 'POST' });
    return res.json();
}

async function patch(path) {
    const res = await fetch(BASE_URL + path, { method: 'PATCH' });
    return res.json();
}

async function del(path) {
    const res = await fetch(BASE_URL + path, { method: 'DELETE' });
    return res.json();
}

// ── Session helpers ───────────────────────────────────────
function saveSession(student) {
    localStorage.setItem('student', JSON.stringify(student));
}

function getSession() {
    const s = localStorage.getItem('student');
    return s ? JSON.parse(s) : null;
}

function clearSession() {
    localStorage.removeItem('student');
    localStorage.removeItem('currentExamGoal');
}

function saveExamGoal(examGoal) {
    localStorage.setItem('currentExamGoal', JSON.stringify(examGoal));
}

function getExamGoal() {
    const e = localStorage.getItem('currentExamGoal');
    return e ? JSON.parse(e) : null;
}

function requireLogin() {
    const student = getSession();
    if (!student) {
        window.location.href = 'index.html';
        return null;
    }
    return student;
}