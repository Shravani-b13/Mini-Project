const student = requireLogin();
let goals        = [];
let questions    = [];
let currentQ     = 0;
let responses    = [];
let attemptId    = null;
let qStartTime   = null;
let timerInterval = null;
let totalSeconds = 0;

async function init() {
    const res = await API.getExamGoals(student.id);
    goals     = res.data || [];

    const sel = document.getElementById('goal-select');
    sel.innerHTML = goals.map(g =>
        `<option value="${g.id}">${g.examName}</option>`
    ).join('');

    const saved = getExamGoal();
    if (saved) sel.value = saved.id;

    if (goals.length > 0) loadTopics();
}

async function loadTopics() {
    const goalId = document.getElementById('goal-select').value;
    const res    = await API.getTopics(goalId);
    const topics = res.data || [];

    const sel = document.getElementById('topic-select');
    sel.innerHTML = '<option value="">Select a topic</option>' +
        topics.map(t =>
            `<option value="${t.id}">${t.topicName} (${t.proficiency})</option>`
        ).join('');

    document.getElementById('quiz-list-card').style.display = 'none';
    document.getElementById('gen-btn').style.display = 'none';
}

async function loadQuizzes() {
    const topicId = document.getElementById('topic-select').value;
    if (!topicId) return;

    const res    = await API.getQuizzesByTopic(topicId);
    const quizzes = res.data || [];

    const card = document.getElementById('quiz-list-card');
    const list = document.getElementById('quiz-list');
    const genBtn = document.getElementById('gen-btn');

    if (quizzes.length === 0) {
        card.style.display  = 'none';
        genBtn.style.display = 'block';
        return;
    }

    genBtn.style.display = 'none';
    card.style.display   = 'block';

    list.innerHTML = quizzes.map(q => `
        <div class="quiz-card" onclick="startQuiz('${q.id}')">
            <div class="quiz-info">
                <div class="quiz-title">${q.title}</div>
                <div class="quiz-meta">
                    ${q.totalQuestions} questions &nbsp;·&nbsp;
                    ${q.totalMarks} marks
                </div>
            </div>
            <span class="badge badge-${q.difficulty.toLowerCase()}">${q.difficulty}</span>
        </div>
    `).join('');
}

async function generateQuizzes() {
    const topicId = document.getElementById('topic-select').value;
    if (!topicId) return;

    const btn = document.getElementById('gen-btn');
    btn.textContent = 'Generating 10 quizzes... (this takes ~30 seconds)';
    btn.disabled    = true;

    try {
        const res = await API.generateQuizzes(topicId);
        if (res.success) {
            btn.style.display = 'none';
            loadQuizzes();
        } else {
            showAlert(res.message || 'Failed to generate quizzes', 'error');
            btn.textContent = 'Generate Quizzes for this Topic';
            btn.disabled    = false;
        }
    } catch (e) {
        showAlert('Error generating quizzes', 'error');
        btn.textContent = 'Generate Quizzes for this Topic';
        btn.disabled    = false;
    }
}

async function startQuiz(quizId) {
    // Start attempt
    const attRes = await API.startAttempt(quizId, student.id);
    if (!attRes.success) {
        showAlert('Could not start quiz', 'error');
        return;
    }
    attemptId = attRes.data.id;

    // Load quiz with questions
    const quizRes  = await API.getQuiz(quizId);
    questions      = quizRes.data.questions || [];
    responses      = [];
    currentQ       = 0;
    totalSeconds   = 0;

    document.getElementById('quiz-take-title').textContent = quizRes.data.title;
    document.getElementById('quiz-select-view').style.display = 'none';
    document.getElementById('quiz-take-view').style.display   = 'block';

    startTimer();
    renderQuestion();
}

function renderQuestion() {
    const q = questions[currentQ];

    if (!q) {
        console.error('No question found at index', currentQ);
        return;
    }

    console.log('Rendering question:', q); // ← add this to debug

    const total    = questions.length;
    const progress = (currentQ / total) * 100;

    document.getElementById('quiz-q-counter').textContent =
        `Question ${currentQ + 1} of ${total}`;
    document.getElementById('progress-fill').style.width = progress + '%';
    document.getElementById('next-btn').textContent =
        currentQ === total - 1 ? 'Submit Quiz' : 'Next →';

    qStartTime = Date.now();

    let html = `<div class="question-text">${q.questionText}</div>`;

    if (q.questionType === 'MCQ' || q.questionType === 'TRUE_FALSE') {
        const opts = q.options
            ? q.options.split(',').map(o => o.trim())
            : ['True', 'False'];

        html += `<ul class="options-list">` +
            opts.map((opt, i) => `
                <li class="option-item" id="opt-${i}"
                    onclick="selectOption(${i}, this)"
                    data-value="${opt}">
                    ${opt}
                </li>
            `).join('') +
            `</ul>`;
    } else {
        html += `
            <textarea id="short-answer"
                placeholder="Type your answer here..."
                style="width:100%;padding:10px;border:1.5px solid #e2e8f0;
                       border-radius:8px;min-height:80px;font-size:0.95rem">
            </textarea>`;
    }

    document.getElementById('question-area').innerHTML = html;
}
function selectOption(index, el) {
    document.querySelectorAll('.option-item').forEach(o =>
        o.classList.remove('selected'));
    el.classList.add('selected');
}

function nextQuestion() {
    const q         = questions[currentQ];
    const timeTaken = Math.round((Date.now() - qStartTime) / 1000);
    let   answer    = null;

    if (q.questionType === 'SHORT_ANSWER') {
        answer = document.getElementById('short-answer').value.trim();
    } else {
        const selected = document.querySelector('.option-item.selected');
        answer = selected ? selected.dataset.value : '';
    }

    responses.push({
        questionId:       q.id,
        studentAnswer:    answer || '',
        timeTakenSeconds: timeTaken
    });

    if (currentQ < questions.length - 1) {
        currentQ++;
        renderQuestion();
    } else {
        submitQuiz();
    }
}

async function submitQuiz() {
    clearInterval(timerInterval);

    const res = await API.submitAttempt(attemptId, responses);

    document.getElementById('quiz-take-view').style.display   = 'none';
    document.getElementById('quiz-result-view').style.display = 'block';

    if (res.success) {
        const d = res.data;
        document.getElementById('result-score').textContent =
            `${d.score}/${d.totalMarks}`;
        document.getElementById('result-title').textContent =
            d.accuracyPercent >= 70 ? '🎉 Great job!' :
            d.accuracyPercent >= 50 ? '👍 Good effort!' : '📚 Keep practising!';
        document.getElementById('result-meta').textContent =
            `Accuracy: ${d.accuracyPercent?.toFixed(1)}%  ·  ` +
            `Time: ${formatTime(d.totalTimeTakenSeconds)}  ·  ` +
            `${d.topicName}`;
    }
}

function startTimer() {
    totalSeconds = 0;
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
        totalSeconds++;
        const el = document.getElementById('timer');
        el.textContent = formatTime(totalSeconds);
        el.className   = 'timer' + (totalSeconds > 600 ? ' warning' : '');
    }, 1000);
}

function formatTime(secs) {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
}

function backToQuizzes() {
    document.getElementById('quiz-result-view').style.display = 'none';
    document.getElementById('quiz-select-view').style.display = 'block';
    questions = []; responses = []; attemptId = null; currentQ = 0;
}

function logout() { clearSession(); window.location.href = 'index.html'; }

function showAlert(msg, type) {
    const el = document.getElementById('alert');
    el.textContent = msg;
    el.className = `alert alert-${type} show`;
}

init();