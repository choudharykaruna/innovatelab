const API = 'https://innovatelab.onrender.com/api';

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

  const thumbColors = {
    purple: 'linear-gradient(135deg,#667eea,#764ba2)',
    teal:   'linear-gradient(135deg,#11998e,#38ef7d)',
    amber:  'linear-gradient(135deg,#f59e0b,#ef4444)',
    blue:   'linear-gradient(135deg,#2196f3,#00acc1)',
    green:  'linear-gradient(135deg,#22c55e,#16a34a)',
    rose:   'linear-gradient(135deg,#f43f5e,#ec4899)',
  };

  grid.innerHTML = courses.map(c => {
    const thumbBg = thumbColors[c.thumb] || thumbColors.purple;
    return `
    <div class="course-card-new" onclick="window.location.href='course.html?id=${c._id || c.id}'">
      <div class="course-card-thumb" style="background:${thumbBg};position:relative;overflow:hidden;">
        ${c.image
          ? `<img src="${c.image}" style="width:100%;height:100%;object-fit:cover;position:absolute;inset:0;" onerror="this.style.display='none'">`
          : `<span style="font-size:56px;">${c.emoji || '📚'}</span>`
        }
        <div class="course-card-level">${c.level || 'Beginner'}</div>
      </div>
      <div class="course-card-body">
        <span class="course-card-tag">${c.tag || ''}</span>
        <div class="course-card-title">${c.title}</div>
        ${c.trainerId ? `
        <div class="course-card-trainer">
          <div class="course-trainer-av" style="background:${c.trainerId.avatarColor||'#5b4cf5'}">${c.trainerId.avatar||'TR'}</div>
          <div class="course-trainer-name">${c.trainerId.name||'Trainer'}</div>
        </div>` : ''}
        <div class="course-card-footer">
          <div class="course-card-meta">
            <span>📅 ${c.duration || 'TBD'}</span>
            <span>📚 ${c.modules || 0} lessons</span>
          </div>
          <div class="course-card-price">₹${c.price || 999}</div>
        </div>
      </div>
    </div>
  `}).join('');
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
    

  } catch {
    if (scene) scene.innerHTML = '';
  }
}

// ── LOAD EVENTS ──────────────────────────────────────
async function loadEvents() {
  const track = document.getElementById('events-track');
  const dots  = document.getElementById('events-dots');
  if (!track) return;

  try {
    const events = await api('GET', '/events');

    if (!events.length) {
      track.innerHTML = `<div style="font-size:14px;color:#64748b;padding:20px;">No upcoming events yet. Check back soon!</div>`;
      return;
    }

    const tagColors = {
      workshop:   { bg: 'rgba(52,211,153,.2)',  color: '#059669',  label: 'WORKSHOP'   },
      hackathon:  { bg: 'rgba(99,102,241,.2)',  color: '#4338ca',  label: 'HACKATHON'  },
      webinar:    { bg: 'rgba(245,158,11,.2)',  color: '#d97706',  label: 'WEBINAR'    },
      live_class: { bg: 'rgba(52,211,153,.2)',  color: '#059669',  label: 'LIVE CLASS' },
    };

    const backTagColors = {
      workshop:   { bg: 'rgba(52,211,153,.25)',  color: '#34d399' },
      hackathon:  { bg: 'rgba(99,102,241,.25)',  color: '#a5b4fc' },
      webinar:    { bg: 'rgba(245,158,11,.25)',  color: '#fcd34d' },
      live_class: { bg: 'rgba(52,211,153,.25)',  color: '#34d399' },
    };

    track.innerHTML = events.map(e => {
      const tag     = tagColors[e.type]     || tagColors.workshop;
      const backTag = backTagColors[e.type] || backTagColors.workshop;
      const feats   = e.features ? e.features.split(',').map(f => f.trim()).filter(Boolean) : [];
      const stars   = '⭐'.repeat(Math.round(e.rating || 5));
      const regText = e.registered ? `<div style="display:inline-flex;align-items:center;gap:5px;font-size:10px;color:#059669;background:rgba(52,211,153,.1);padding:4px 10px;border-radius:8px;margin-top:4px;">✅ ${e.registered}</div>` : '';
      const btnClass = e.type === 'webinar' ? 'amber' : '';

     return `
  <div style="width:250px;height:320px;flex-shrink:0;perspective:1000px;cursor:pointer;" class="flip-wrap-home">
    <div class="flip-inner-home" style="width:100%;height:100%;position:relative;transform-style:preserve-3d;transition:transform .6s cubic-bezier(.4,0,.2,1);">

      <!-- FRONT — full image cover -->
      <div style="position:absolute;width:100%;height:100%;border-radius:18px;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden;background:#0d1117;">
        ${e.image
          ? `<img src="${e.image}" style="width:100%;height:100%;object-fit:cover;display:block;" onerror="this.style.display='none'">`
          : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:64px;background:${e.bgColor};">${e.emoji}</div>`
        }
        <div style="position:absolute;inset:0;background:linear-gradient(to top, rgba(0,0,0,.85) 40%, rgba(0,0,0,.1) 100%);"></div>
        <div style="position:absolute;top:14px;left:14px;padding:4px 12px;border-radius:100px;font-size:9px;font-weight:800;letter-spacing:.08em;background:${tag.bg};color:${tag.color};">${tag.label}</div>
        <div style="position:absolute;bottom:0;left:0;right:0;padding:16px;">
          <div style="font-family:'Syne',sans-serif;font-size:15px;font-weight:800;color:white;margin-bottom:4px;line-height:1.2;">${e.title}</div>
          <div style="font-size:10px;color:rgba(255,255,255,.6);margin-bottom:6px;">📅 ${e.date}${e.mode ? ' • ' + e.mode : ''}${e.location ? ' | ' + e.location : ''}</div>
          <div style="font-size:10px;color:white;margin-bottom:4px;">⭐ <strong>${e.rating}</strong> (${e.reviews}) 🔥</div>
          ${regText}
        </div>
        <div style="position:absolute;bottom:0;left:0;right:0;background:rgba(255,255,255,.06);backdrop-filter:blur(4px);text-align:center;padding:5px;font-size:8px;color:rgba(255,255,255,.4);">🔄 Hover to see details</div>
      </div>

      <!-- BACK -->
      <div style="position:absolute;width:100%;height:100%;border-radius:18px;backface-visibility:hidden;-webkit-backface-visibility:hidden;background:#0d0d2b;border:1.5px solid #4a3aff;transform:rotateY(180deg);display:flex;flex-direction:column;padding:18px;justify-content:space-between;overflow:hidden;">
        <div style="overflow-y:auto;flex:1;padding-right:2px;">
          <div style="display:inline-block;padding:3px 10px;border-radius:100px;font-size:8px;font-weight:800;letter-spacing:.08em;margin-bottom:8px;background:${backTag.bg};color:${backTag.color};">${tag.label}</div>
          <div style="font-family:'Syne',sans-serif;font-size:14px;font-weight:800;color:white;margin-bottom:6px;line-height:1.3;">${e.title}</div>
          <div style="font-size:10px;color:rgba(255,255,255,.6);line-height:1.6;margin-bottom:8px;">${e.desc}</div>
          <ul style="list-style:none;display:flex;flex-direction:column;gap:3px;">
            ${feats.slice(0,3).map(f => `<li style="font-size:10px;color:rgba(255,255,255,.8);display:flex;align-items:center;gap:5px;"><span style="color:#4a3aff;font-weight:800;font-size:9px;background:rgba(74,58,255,.2);width:14px;height:14px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex-shrink:0;">✓</span>${f}</li>`).join('')}
          </ul>
        </div>
        <div style="flex-shrink:0;margin-top:10px;">
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;padding:7px 0;border-top:1px solid rgba(255,255,255,.08);border-bottom:1px solid rgba(255,255,255,.08);margin-bottom:10px;">
            <div><div style="font-size:7px;color:rgba(255,255,255,.35);">Date</div><div style="font-family:'Syne',sans-serif;font-size:10px;font-weight:700;color:white;">${e.date.split(' ').slice(0,2).join(' ')}</div></div>
            <div><div style="font-size:7px;color:rgba(255,255,255,.35);">Mode</div><div style="font-family:'Syne',sans-serif;font-size:10px;font-weight:700;color:white;">${e.mode}</div></div>
            <div><div style="font-size:7px;color:rgba(255,255,255,.35);">Rating</div><div style="font-family:'Syne',sans-serif;font-size:10px;font-weight:700;color:#f59e0b;">★ ${e.rating}</div></div>
          </div>
          <a href="${e.link || '#'}" target="_blank" style="display:flex;align-items:center;justify-content:space-between;width:100%;padding:9px 14px;border-radius:10px;font-family:'Syne',sans-serif;font-size:11px;font-weight:700;cursor:pointer;border:none;background:${e.type === 'webinar' ? '#f59e0b' : '#4a3aff'};color:${e.type === 'webinar' ? '#0d0d1a' : 'white'};text-decoration:none;">
            ${e.type === 'webinar' ? 'Notify Me 🔔' : 'Register Now'} <span>→</span>
          </a>
        </div>
      </div>

    </div>
  </div>
`;
    }).join('');

    // Dots
    dots.innerHTML = events.map((_, i) => `
      <div class="event-dot ${i === 0 ? 'active' : ''}" onclick="evGoTo(${i})" style="width:8px;height:8px;border-radius:50%;background:${i === 0 ? '#4a3aff' : '#d0d4f0'};cursor:pointer;transition:all .3s;display:inline-block;"></div>
    `).join('');

    // Start auto scroll
    initEventScroll(events.length);

  } catch (err) {
    console.error('Events error:', err);
  }
}

// ── EVENT SCROLL ─────────────────────────────────────
let evCur = 0, evAuto;

function initEventScroll(total) {
  evCur = 0;
  clearInterval(evAuto);
  evAuto = setInterval(() => evGoTo((evCur + 1) % total), 3200);
}

function evGoTo(n) {
  const track = document.getElementById('events-track');
  const dots  = document.querySelectorAll('.event-dot');
  if (!track) return;
  evCur = n;
  track.style.transform = `translateX(-${n * 236}px)`;
  dots.forEach((d, i) => {
    d.style.background = i === n ? '#4a3aff' : '#d0d4f0';
    d.style.width = i === n ? '20px' : '8px';
    d.style.borderRadius = i === n ? '4px' : '50%';
  });
}

function evScroll(dir) {
  const total = document.querySelectorAll('.flip-wrap-home').length;
  evGoTo(((evCur + dir) + total) % total);
  clearInterval(evAuto);
  evAuto = setInterval(() => evGoTo((evCur + 1) % total), 3200);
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
  loadEvents();
});