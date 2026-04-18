const student = requireLogin();

async function loadResults() {
    const res      = await API.getAttempts(student.id);
    const attempts = res.data || [];

    // Stats
    const total    = attempts.length;
    const avgAcc   = total > 0
        ? (attempts.reduce((s, a) => s + (a.accuracyPercent || 0), 0) / total).toFixed(1)
        : 0;
    const completed = attempts.filter(a => a.status === 'COMPLETED').length;

    document.getElementById('stats').innerHTML = `
        <div class="stat-card">
            <div class="stat-num">${total}</div>
            <div class="stat-label">Total Attempts</div>
        </div>
        <div class="stat-card">
            <div class="stat-num">${avgAcc}%</div>
            <div class="stat-label">Avg Accuracy</div>
        </div>
        <div class="stat-card">
            <div class="stat-num">${completed}</div>
            <div class="stat-label">Completed</div>
        </div>
    `;

    const list = document.getElementById('results-list');
    if (attempts.length === 0) {
        list.innerHTML = `
            <p style="text-align:center;color:#718096;padding:2rem">
                No quiz attempts yet.
                <a href="quiz.html" style="color:#2b6cb0">Take a quiz →</a>
            </p>`;
        return;
    }

    // Sort newest first
    attempts.sort((a, b) =>
        new Date(b.attemptedAt) - new Date(a.attemptedAt));

    list.innerHTML = attempts.map(a => {
        const acc     = a.accuracyPercent?.toFixed(1) || 0;
        const color   = acc >= 70 ? '#38a169' : acc >= 50 ? '#c05621' : '#c53030';
        const label   = acc >= 70 ? 'STRONG' : acc >= 50 ? 'MODERATE' : 'WEAK';
        const bgColor = acc >= 70 ? '#f0fff4' : acc >= 50 ? '#fffaf0' : '#fff5f5';

        return `
        <div class="topic-item" style="background:${bgColor}">
            <div>
                <div class="topic-name">${a.quizTitle || 'Quiz'}</div>
                <div style="font-size:0.8rem;color:#718096;margin-top:3px">
                    ${a.topicName || ''} &nbsp;·&nbsp;
                    ${new Date(a.attemptedAt).toLocaleDateString('en-IN', {
                        day:'numeric', month:'short', year:'numeric'
                    })} &nbsp;·&nbsp;
                    Time: ${formatTime(a.totalTimeTakenSeconds || 0)}
                </div>
            </div>
            <div style="text-align:right">
                <div style="font-size:1.1rem;font-weight:700;color:${color}">
                    ${a.score || 0}/${a.totalMarks || 10}
                </div>
                <div style="font-size:0.75rem;font-weight:500;color:${color}">
                    ${acc}% · ${label}
                </div>
            </div>
        </div>
    `}).join('');
}

function formatTime(secs) {
    if (!secs) return '—';
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}m ${s}s`;
}

function logout() { clearSession(); window.location.href = 'index.html'; }

loadResults();