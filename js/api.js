/* ═══════════════════════════════════════════════════
   api.js — All API calls + session + utilities
═══════════════════════════════════════════════════ */

const BASE_URL = 'http://localhost:8080/api';

// ── HTTP helpers ───────────────────────────────────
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

async function patch(path, body) {
  const res = await fetch(BASE_URL + path, {
    method: 'PATCH',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined
  });
  return res.json();
}

async function del(path) {
  const res = await fetch(BASE_URL + path, { method: 'DELETE' });
  return res.json();
}

// ── API methods ────────────────────────────────────
const API = {
  // Student
  register: (data) => post('/students/register', data),
  login: (email, password) =>
    postParams(`/students/login?email=${encodeURIComponent(email)}&password=${encodeURIComponent(password)}`),
  getStudent: (id) => get(`/students/${id}`),

  // Exam Goals
  createExamGoal: (data) => post('/exam-goals', data),
  getExamGoals: (studentId) => get(`/exam-goals/student/${studentId}`),
  getExamGoal: (id) => get(`/exam-goals/${id}`),
  deleteExamGoal: (id) => del(`/exam-goals/${id}`),

  // Topics
  createTopic: (data) => post('/topics', data),
  getTopics: (examGoalId) => get(`/topics/exam-goal/${examGoalId}`),
  updateTopic: (id, data) => fetch(BASE_URL + `/topics/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  }).then(r => r.json()),
  deleteTopic: (id) => del(`/topics/${id}`),

  // Study Plan
  generatePlan: (studentId, examGoalId) =>
    post('/study-plan/generate', { studentId, examGoalId }),
  getPlan: (studentId, examGoalId) =>
    get(`/study-plan/${studentId}/${examGoalId}`),
  getTodayPlan: (studentId, examGoalId) =>
    get(`/study-plan/today/${studentId}/${examGoalId}`),
  markComplete: (itemId) => patch(`/study-plan/item/${itemId}/complete`),
  checkEligibility: (studentId, examGoalId) =>
    get(`/study-plan/eligible/${studentId}/${examGoalId}`),

  // Quiz
  generateQuizzes: (topicId) => post('/quiz/generate', { topicId }),
  getQuizzesByTopic: (topicId) => get(`/quiz/topic/${topicId}`),
  getQuiz: (quizId) => get(`/quiz/${quizId}`),
  startAttempt: (quizId, studentId) =>
    post('/quiz/attempt/start', { quizId, studentId }),
  submitAttempt: (quizAttemptId, responses) =>
    post('/quiz/attempt/submit', { quizAttemptId, responses }),
  getAttempts: (studentId) => get(`/quiz/attempts/${studentId}`),

  // Study Time Log
  logStudyTime: (data) => post('/study-log', data),
  getStudyLogs: (studentId) => get(`/study-log/student/${studentId}`),

  // ML Regeneration
  regeneratePlan: (studentId, examGoalId) =>
    fetch(BASE_URL.replace('/api','') + `/api/regenerate/${studentId}/${examGoalId}`, {
      method: 'POST'
    }).then(r => r.json()),

  // ML Analysis
  analyzML: (studentId, examGoalId) =>
    fetch(`http://localhost:5000/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId, examGoalId })
    }).then(r => r.json()),
};

// ── Session helpers ────────────────────────────────
function saveSession(student) {
  localStorage.setItem('ssp_student', JSON.stringify(student));
}

function getSession() {
  const s = localStorage.getItem('ssp_student');
  return s ? JSON.parse(s) : null;
}

function clearSession() {
  localStorage.removeItem('ssp_student');
  localStorage.removeItem('ssp_examGoal');
}

function saveExamGoal(examGoal) {
  localStorage.setItem('ssp_examGoal', JSON.stringify(examGoal));
}

function getExamGoal() {
  const e = localStorage.getItem('ssp_examGoal');
  return e ? JSON.parse(e) : null;
}

function requireLogin() {
  const student = getSession();
  if (!student) {
    window.location.href = '../index.html';
    return null;
  }
  return student;
}

// ── Toast notifications ────────────────────────────
function toast(message, type = 'info', duration = 3500) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const icons = { success: '✓', error: '✕', info: 'ℹ' };
  const t = document.createElement('div');
  t.className = `toast toast-${type}`;
  t.innerHTML = `<span style="font-size:14px">${icons[type]}</span><span>${message}</span>`;
  container.appendChild(t);

  setTimeout(() => {
    t.classList.add('toast-out');
    setTimeout(() => t.remove(), 300);
  }, duration);
}

// ── Format helpers ─────────────────────────────────
function formatDate(str) {
  if (!str) return '—';
  return new Date(str + (str.includes('T') ? '' : 'T00:00:00'))
    .toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatDateLong(str) {
  if (!str) return '—';
  return new Date(str + (str.includes('T') ? '' : 'T00:00:00'))
    .toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

function formatTime(secs) {
  if (!secs) return '0m 0s';
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}m ${s}s`;
}

function daysUntil(dateStr) {
  const diff = new Date(dateStr) - new Date();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function proficiencyColor(p) {
  return p === 'BEGINNER' ? 'red' : p === 'INTERMEDIATE' ? 'amber' : 'green';
}

function classificationColor(c) {
  return c === 'WEAK' ? 'red' : c === 'STRONG' ? 'green' : 'amber';
}

function accuracyColor(acc) {
  if (acc >= 75) return 'var(--success)';
  if (acc >= 50) return 'var(--warning)';
  return 'var(--danger)';
}

// ── Render helpers ─────────────────────────────────
function renderLoader(text = 'Loading...') {
  return `<div class="loader-overlay">
    <div class="spinner spinner-lg"></div>
    <span>${text}</span>
  </div>`;
}

function renderEmpty(icon, title, sub, action = '') {
  return `<div class="empty-state">
    <div class="empty-icon">${icon}</div>
    <div class="empty-title">${title}</div>
    <p class="empty-sub">${sub}</p>
    ${action}
  </div>`;
}
