const API = 'https://innovatelab-backend.onrender.com/api';

// ── TOKEN HELPERS ────────────────────────────────────
function getToken() { return localStorage.getItem('token'); }
function getUser()  { return JSON.parse(localStorage.getItem('user') || 'null'); }
function saveAuth(token, user) {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
}
function clearAuth() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

// ── API HELPER ───────────────────────────────────────
async function api(method, path, body) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = 'Bearer ' + token;
  const res = await fetch(API + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Something went wrong');
  return data;
}

// ── TOAST ────────────────────────────────────────────
function toast(msg, type = 'default') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  t.textContent = msg;
  container.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

// ── MODAL ────────────────────────────────────────────
function openModal(id)  { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }
function switchModal(closeId, openId) { closeModal(closeId); openModal(openId); }

// ── NAV ──────────────────────────────────────────────
function updateNav() {
  const user = getUser();
  const navGuest = document.getElementById('nav-guest');
  const navUser  = document.getElementById('nav-user');
  if (!navGuest || !navUser) return;
  if (user) {
    navGuest.style.display = 'none';
    navUser.style.display  = 'flex';
    const nameEl = document.getElementById('nav-username');
    if (nameEl) nameEl.textContent = 'Hi, ' + user.name.split(' ')[0];
  } else {
    navGuest.style.display = 'flex';
    navUser.style.display  = 'none';
  }
}

function gotoDashboard() {
  const user = getUser();
  if (!user) return openModal('login-modal');
  window.location.href = 'dashboard.html';
}

function logout() {
  clearAuth();
  updateNav();
  toast('Signed out successfully');
}

function scrollToSection(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ── LOGIN ────────────────────────────────────────────
async function handleLogin() {
  const email    = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  const errorEl  = document.getElementById('login-error');

  errorEl.classList.remove('visible');

  if (!email || !password) {
    errorEl.textContent = 'Please fill in all fields';
    errorEl.classList.add('visible');
    return;
  }

  try {
    const data = await api('POST', '/auth/login', { email, password });
    saveAuth(data.token, data.user);
    closeModal('login-modal');
    updateNav();
    toast('Welcome back, ' + data.user.name.split(' ')[0] + '!', 'success');
    setTimeout(() => window.location.href = 'dashboard.html', 800);
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.classList.add('visible');
  }
}

// ── REGISTER ─────────────────────────────────────────
async function handleRegister() {
  const name     = document.getElementById('reg-name').value.trim();
  const grade    = document.getElementById('reg-grade').value;
  const email    = document.getElementById('reg-email').value.trim();
  const school   = document.getElementById('reg-school').value.trim();
  const password = document.getElementById('reg-password').value;
  const errorEl  = document.getElementById('reg-error');

  errorEl.classList.remove('visible');

  // ── Required fields ──────────────────────────────
  if (!name || !email || !password) {
    errorEl.textContent = 'Name, email and password are required';
    errorEl.classList.add('visible');
    return;
  }

  // ── Email format ──────────────────────────────────
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    errorEl.textContent = 'Please enter a valid email like example@gmail.com';
    errorEl.classList.add('visible');
    return;
  }

  // ── Password strength ─────────────────────────────
  if (password.length < 8) {
    errorEl.textContent = 'Password must be at least 8 characters';
    errorEl.classList.add('visible');
    return;
  }
  if (!/[A-Z]/.test(password)) {
    errorEl.textContent = 'Password must contain at least one uppercase letter (A-Z)';
    errorEl.classList.add('visible');
    return;
  }
  if (!/[0-9]/.test(password)) {
    errorEl.textContent = 'Password must contain at least one number (0-9)';
    errorEl.classList.add('visible');
    return;
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    errorEl.textContent = 'Password must contain at least one special character (!@#$...)';
    errorEl.classList.add('visible');
    return;
  }

  // ── Submit ────────────────────────────────────────
  const btn = document.querySelector('#register-modal .btn-accent');
  if (btn) { btn.textContent = 'Creating...'; btn.disabled = true; }

  try {
    const data = await api('POST', '/auth/register', {
      name, email, password, grade, school, role: 'student'
    });
    saveAuth(data.token, data.user);
    closeModal('register-modal');
    updateNav();
    if (data.requiresVerification) {
      toast('Account created! Check your email to verify 📧', 'success');
    } else {
      toast('Welcome, ' + data.user.name.split(' ')[0] + '!', 'success');
    }
    setTimeout(() => window.location.href = 'dashboard.html', 800);
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.classList.add('visible');
  } finally {
    if (btn) { btn.textContent = 'Create Account →'; btn.disabled = false; }
  }
}
// ── LOAD COURSES ─────────────────────────────────────
let allCourses = [];

async function loadCourses() {
  const grid = document.getElementById('courses-grid');
  if (!grid) return;
  try {
    allCourses = await api('GET', '/courses');
    renderCourses(allCourses);
  } catch (err) {
    grid.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📚</div><div class="empty-state-text">No courses available yet</div></div>`;
  }
}

function renderCourses(courses) {
  const grid = document.getElementById('courses-grid');
  if (!courses.length) {
    grid.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📚</div>
        <div class="empty-state-text">No courses available yet</div>
      </div>`;
    return;
  }
  grid.innerHTML = courses.map(c => `
    <div class="course-card-new" onclick="window.location.href='course.html?id=${c._id}'">
      <div class="course-card-thumb course-thumb-${c.thumb}">
        ${c.emoji}
        <div class="course-card-level">${c.level}</div>
      </div>
      <div class="course-card-body">
        <span class="course-card-tag">${c.tag}</span>
        <div class="course-card-title">${c.title}</div>
        ${c.trainerId ? `
        <div class="course-card-trainer">
          <div class="course-trainer-av" style="background:${c.trainerId.avatarColor||'#5b4cf5'}">${c.trainerId.avatar||'TR'}</div>
          <div class="course-trainer-name">${c.trainerId.name||'Trainer'}</div>
        </div>` : ''}
        <div class="course-card-footer">
          <div class="course-card-meta">
            <span>📅 ${c.duration}</span>
            <span>📖 ${c.modules} lessons</span>
          </div>
          <div class="course-card-price">₹${c.price||999}</div>
        </div>
      </div>
    </div>
  `).join('');
}

function filterCourses(el, level) {
  document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
  el.classList.add('active');
  const filtered = level ? allCourses.filter(c => c.level === level) : allCourses;
  renderCourses(filtered);
}

// ── LOAD MENTORS ─────────────────────────────────────
async function loadMentors() {
  const scene = document.getElementById('mentor-3d-scene');
  if (!scene) return;

  try {
    const users = await api('GET', '/admin/users?role=trainer');

    if (!users.length) {
      scene.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">👨‍🏫</div>
          <div class="empty-state-text">No trainers yet</div>
        </div>`;
      return;
    }

    scene.innerHTML = users.map((t, i) => `
      <div class="mentor-3d-card" id="mentor-card-${i}">
        <div class="mentor-3d-av" style="background:${t.avatarColor||'#5b4cf5'}">${t.avatar||'TR'}</div>
        <div class="mentor-3d-name">${t.name}</div>
        <div class="mentor-3d-spec">${t.specialization||'Trainer'}</div>
        <div class="mentor-3d-rating">★ ${t.rating||'5.0'}</div>
      </div>
    `).join('');

    // Start 3D scroll animation
    init3DMentors();

  } catch {
    if (scene) scene.innerHTML = '';
  }
}

// ── KEYBOARD SUPPORT ─────────────────────────────────
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    if (document.getElementById('login-modal').classList.contains('open'))    handleLogin();
    if (document.getElementById('register-modal').classList.contains('open')) handleRegister();
  }
  if (e.key === 'Escape') {
    closeModal('login-modal');
    closeModal('register-modal');
  }
});

// ── INIT ─────────────────────────────────────────────
// ── LOAD STATS ───────────────────────────────────────
async function loadStats() {
  try {
    const stats = await api('GET', '/admin/stats-public');
    const studEl = document.getElementById('stat-students');
    const courEl = document.getElementById('stat-courses');
    if (studEl) studEl.textContent = (stats.students || 0) + '+';
    if (courEl) courEl.textContent = (stats.courses  || 0) + '+';
  } catch {
    const studEl = document.getElementById('stat-students');
    const courEl = document.getElementById('stat-courses');
    if (studEl) studEl.textContent = '500+';
    if (courEl) courEl.textContent = '18+';
  }
}

// ── KEYBOARD SUPPORT ─────────────────────────────────
document.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    if (document.getElementById('login-modal')?.classList.contains('open'))    handleLogin();
    if (document.getElementById('register-modal')?.classList.contains('open')) handleRegister();
  }
  if (e.key === 'Escape') {
    closeModal('login-modal');
    closeModal('register-modal');
  }
});

// ── INIT ─────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  updateNav();
  loadCourses();
  loadMentors();
  loadStats();
});