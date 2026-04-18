// Redirect if already logged in
if (getSession()) window.location.href = 'dashboard.html';

function switchTab(tab) {
    document.querySelectorAll('.auth-tab').forEach((t, i) => {
        t.classList.toggle('active', (i === 0) === (tab === 'login'));
    });
    document.getElementById('login-form').style.display =
        tab === 'login' ? 'block' : 'none';
    document.getElementById('signup-form').style.display =
        tab === 'signup' ? 'block' : 'none';
    hideAlert();
}

async function login() {
    const email    = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value.trim();

    if (!email || !password) {
        showAlert('Please enter email and password', 'error');
        return;
    }

    try {
        const res = await API.login(email, password);
        if (res.success) {
            saveSession(res.data);
            window.location.href = 'dashboard.html';
        } else {
            showAlert(res.message || 'Login failed', 'error');
        }
    } catch (e) {
        showAlert('Could not connect to server', 'error');
    }
}

async function signup() {
    const name     = document.getElementById('signup-name').value.trim();
    const email    = document.getElementById('signup-email').value.trim();
    const password = document.getElementById('signup-password').value.trim();
    const phone    = document.getElementById('signup-phone').value.trim();
    const course   = document.getElementById('signup-course').value.trim();
    const slot     = document.getElementById('signup-slot').value;
    const style    = document.getElementById('signup-style').value;
    const hours    = parseInt(document.getElementById('signup-hours').value);

    if (!name || !email || !password) {
        showAlert('Name, email and password are required', 'error');
        return;
    }

    try {
        const res = await API.register({
            fullName: name,
            email,
            password,
            phone,
            courseOrBranch: course,
            preferredSlot: slot,
            learningStyle: style,
            dailyStudyHours: hours || 4
        });

        if (res.success) {
            saveSession(res.data);
            window.location.href = 'dashboard.html';
        } else {
            showAlert(res.message || 'Signup failed', 'error');
        }
    } catch (e) {
        showAlert('Could not connect to server', 'error');
    }
}

function showAlert(msg, type) {
    const el = document.getElementById('alert');
    el.textContent = msg;
    el.className = `alert alert-${type} show`;
}

function hideAlert() {
    document.getElementById('alert').className = 'alert';
}