const student    = requireLogin();
let currentGoal  = null;
let topicsList   = [];

async function createExamGoal() {
    const name     = document.getElementById('exam-name').value.trim();
    const deadline = document.getElementById('exam-deadline').value;
    const hours    = parseInt(document.getElementById('exam-hours').value);

    if (!name || !deadline || !hours) {
        showAlert('Please fill all exam details', 'error');
        return;
    }

    try {
        const res = await API.createExamGoal({
            studentId:      student.id,
            examName:       name,
            examDeadline:   deadline,
            dailyStudyHours: hours
        });

        if (res.success) {
            currentGoal = res.data;
            saveExamGoal(currentGoal);
            document.getElementById('exam-name-display').textContent = name;
            document.getElementById('step-exam').style.display   = 'none';
            document.getElementById('step-topics').style.display = 'block';
            showAlert('Exam goal created! Now add your topics.', 'success');
        } else {
            showAlert(res.message || 'Failed to create exam goal', 'error');
        }
    } catch (e) {
        showAlert('Could not connect to server', 'error');
    }
}

async function addTopic() {
    const name        = document.getElementById('topic-name').value.trim();
    const proficiency = document.getElementById('topic-proficiency').value;
    const hours       = parseInt(document.getElementById('topic-hours').value) || null;

    if (!name) { showAlert('Enter a topic name', 'error'); return; }

    try {
        const res = await API.createTopic({
            examGoalId:     currentGoal.id,
            topicName:      name,
            proficiency,
            estimatedHours: hours
        });

        if (res.success) {
            topicsList.push(res.data);
            document.getElementById('topic-name').value  = '';
            document.getElementById('topic-hours').value = '';
            renderTopics();
            hideAlert();
            document.getElementById('generate-btn').disabled = false;
        } else {
            showAlert(res.message || 'Failed to add topic', 'error');
        }
    } catch (e) {
        showAlert('Could not connect to server', 'error');
    }
}

function renderTopics() {
    const list = document.getElementById('topics-list');
    if (topicsList.length === 0) {
        list.innerHTML = '';
        return;
    }
    list.innerHTML = topicsList.map(t => `
        <div class="topic-item">
            <div>
                <span class="topic-name">${t.topicName}</span>
                ${t.estimatedHours ? `<span style="color:#718096;font-size:0.8rem;margin-left:8px">${t.estimatedHours}h</span>` : ''}
            </div>
            <span class="badge badge-${t.proficiency.toLowerCase()}">${t.proficiency}</span>
        </div>
    `).join('');
}

async function generatePlan() {
    if (topicsList.length === 0) {
        showAlert('Add at least one topic first', 'error');
        return;
    }

    const btn = document.getElementById('generate-btn');
    btn.textContent = 'Generating...';
    btn.disabled    = true;

    try {
        const res = await API.generatePlan(student.id, currentGoal.id);
        if (res.success) {
            document.getElementById('step-topics').style.display = 'none';
            document.getElementById('step-done').style.display   = 'block';
        } else {
            showAlert(res.message || 'Failed to generate plan', 'error');
            btn.textContent = 'Generate Study Plan →';
            btn.disabled    = false;
        }
    } catch (e) {
        showAlert('Could not connect to server', 'error');
        btn.textContent = 'Generate Study Plan →';
        btn.disabled    = false;
    }
}

function logout() { clearSession(); window.location.href = 'index.html'; }

function showAlert(msg, type) {
    const el = document.getElementById('alert');
    el.textContent = msg;
    el.className = `alert alert-${type} show`;
}

function hideAlert() {
    document.getElementById('alert').className = 'alert';
}