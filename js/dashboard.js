const student = requireLogin();
let allTopicsCount = 0;
let allAttemptsCount = 0;

document.getElementById('welcome-name').textContent =
    'Welcome, ' + student.fullName;
document.getElementById('welcome-sub').textContent =
    student.courseOrBranch || 'Smart Study Planner';

async function loadDashboard() {
    try {
        // Load exam goals
        const goalsRes = await API.getExamGoals(student.id);
        const goals    = goalsRes.data || [];

        document.getElementById('stat-exams').textContent = goals.length;

        const examList = document.getElementById('exam-list');
        if (goals.length === 0) {
            examList.innerHTML = `
                <p style="color:#718096;text-align:center;padding:1rem">
                    No exam goals yet.
                    <a href="exam-setup.html" style="color:#2b6cb0">Create one →</a>
                </p>`;
        } else {
            examList.innerHTML = goals.map(g => `
                <div class="topic-item" style="cursor:pointer"
                     onclick="selectExam('${g.id}', '${g.examName}')">
                    <div>
                        <div class="topic-name">${g.examName}</div>
                        <div style="font-size:0.8rem;color:#718096;margin-top:2px">
                            Deadline: ${formatDate(g.examDeadline)} &nbsp;·&nbsp;
                            ${g.dailyStudyHours}h/day &nbsp;·&nbsp;
                            <span style="color:${g.status === 'ACTIVE' ? '#38a169' : '#718096'}">
                                ${g.status}
                            </span>
                        </div>
                    </div>
                    <div style="display:flex;gap:8px">
                        <button class="btn btn-secondary" style="padding:6px 12px;font-size:0.8rem"
                                onclick="event.stopPropagation();openPlan('${g.id}')">
                            View Plan
                        </button>
                        <button class="btn btn-primary" style="padding:6px 12px;font-size:0.8rem"
                                onclick="event.stopPropagation();openQuiz('${g.id}')">
                            Take Quiz
                        </button>
                    </div>
                </div>
            `).join('');

            // Load topic count
            let totalTopics = 0;
            for (const g of goals) {
                const tRes = await API.getTopics(g.id);
                totalTopics += (tRes.data || []).length;
            }
            document.getElementById('stat-topics').textContent = totalTopics;

            // Load today's plan for first active goal
            const activeGoal = goals.find(g => g.status === 'ACTIVE');
            if (activeGoal) {
                saveExamGoal(activeGoal);
                loadTodayPlan(activeGoal.id);
            } else {
                document.getElementById('today-plan').innerHTML =
                    '<p style="color:#718096;text-align:center;padding:1rem">No active exam goal.</p>';
            }
        }

        // Load attempts count
        const attRes = await API.getAttempts(student.id);
        document.getElementById('stat-quizzes').textContent =
            (attRes.data || []).length;

    } catch (e) {
        showAlert('Failed to load dashboard', 'error');
    }
}

async function loadTodayPlan(examGoalId) {
    const planDiv = document.getElementById('today-plan');
    try {
        const res   = await API.getTodayPlan(student.id, examGoalId);
        const items = res.data || [];

        if (items.length === 0) {
            planDiv.innerHTML = `
                <p style="color:#718096;text-align:center;padding:1rem">
                    No plan for today yet.
                    <a href="study-plan.html" style="color:#2b6cb0">Generate plan →</a>
                </p>`;
            return;
        }

        planDiv.innerHTML = items.map(item => `
            <div class="plan-item ${item.completed ? 'completed' : ''}" id="item-${item.id}">
                <div class="check" onclick="toggleComplete('${item.id}')">
                    ${item.completed ? '✓' : ''}
                </div>
                <div class="plan-info">
                    <div class="plan-topic">${item.topicName}</div>
                    <div class="plan-meta">
                        ${item.allocatedMinutes} mins &nbsp;·&nbsp;
                        <span style="text-transform:capitalize;color:#2b6cb0">
                            ${item.sessionType.toLowerCase()}
                        </span>
                    </div>
                </div>
            </div>
        `).join('');

    } catch (e) {
        planDiv.innerHTML = `
            <p style="color:#718096;text-align:center;padding:1rem">
                No plan generated yet.
                <a href="study-plan.html" style="color:#2b6cb0">Generate →</a>
            </p>`;
    }
}

async function toggleComplete(itemId) {
    const res = await API.markComplete(itemId);
    if (res.success) {
        const el = document.getElementById('item-' + itemId);
        el.classList.add('completed');
        el.querySelector('.check').textContent = '✓';
        el.querySelector('.check').style.background = '#38a169';
        el.querySelector('.check').style.borderColor = '#38a169';
        el.querySelector('.check').style.color = 'white';
    }
}

function selectExam(id, name) {
    saveExamGoal({ id, examName: name });
    window.location.href = 'study-plan.html';
}

function openPlan(examGoalId) {
    saveExamGoal({ id: examGoalId });
    window.location.href = 'study-plan.html';
}

function openQuiz(examGoalId) {
    saveExamGoal({ id: examGoalId });
    window.location.href = 'quiz.html';
}

function logout() {
    clearSession();
    window.location.href = 'index.html';
}

function showAlert(msg, type) {
    const el = document.getElementById('alert');
    el.textContent = msg;
    el.className = `alert alert-${type} show`;
}

function formatDate(dateStr) {
    return new Date(dateStr).toLocaleDateString('en-IN', {
        day: 'numeric', month: 'short', year: 'numeric'
    });
}

loadDashboard();