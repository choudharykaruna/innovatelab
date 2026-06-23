// ── INIT ─────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const user = getUser();
  if (!user) return window.location.href = 'index.html';

  document.getElementById('nav-username').textContent = user.name.split(' ')[0];

  const navAv = document.getElementById('nav-av');
if (navAv) {
  navAv.textContent = user.name.slice(0,2).toUpperCase();
  navAv.style.background = user.avatarColor || '#2196f3';
}
const ddName = document.getElementById('dd-name');
const ddRole = document.getElementById('dd-role');
if (ddName) ddName.textContent = user.name;
if (ddRole) ddRole.textContent = user.role.charAt(0) + user.role.slice(1).toLowerCase();
// Hide profile option for non-students
const ddProfileBtn = document.getElementById('dd-profile-btn');
if (ddProfileBtn) {
  ddProfileBtn.style.display = user.role === 'STUDENT' ? 'flex' : 'none';
}

  // Show correct sidebar nav
  if (user.role === 'STUDENT') {
    document.getElementById('student-nav').style.display = 'block';
    loadStudentDashboard();
  } else if (user.role === 'TRAINER') {
    document.getElementById('trainer-nav').style.display = 'block';
    showTab('t-overview');
    loadTrainerDashboard();
  } else if (user.role === 'ADMIN') {
    document.getElementById('admin-nav').style.display = 'block';
    showTab('a-overview');
    loadAdminDashboard();
  }
});
// ── TAB SWITCHING ─────────────────────────────────────
function showTab(tabId) {
  document.querySelectorAll('.dash-tab').forEach(t => t.style.display = 'none');
  const tab = document.getElementById('tab-' + tabId);
  if (tab) tab.style.display = 'block';
  document.querySelectorAll('.dash-nav-item').forEach(i => i.classList.remove('active'));

  // Load data when tab opens
  if (tabId === 'a-trainers')      loadAdminTrainers();
  if (tabId === 'a-students')      loadAdminStudents();
  if (tabId === 'a-courses')       loadAdminCourses();
  if (tabId === 'a-devices')       loadAdminDevices();
  if (tabId === 'a-requests')      loadAdminRequests();
  if (tabId === 'a-announcements') loadAnnouncements('a-announcements-list');
  if (tabId === 't-liveclasses') { loadTrainerLiveClasses(); loadCoursesDropdown(); }
if (tabId === 's-liveclasses') loadStudentLiveClasses();
if (tabId === 'a-liveclasses') loadAdminLiveClasses();
if (tabId === 'a-events') loadAdminEvents();
}
function openModal(id)  { document.getElementById(id).classList.add('open'); }
function closeModal(id) { document.getElementById(id).classList.remove('open'); }

// ══════════════════════════════════════════════════════
//  STUDENT DASHBOARD
// ══════════════════════════════════════════════════════
async function loadStudentDashboard() {
  // Log activity
api('POST', '/activity/log', { action: 'dashboard_opened', meta: '' }).catch(() => {});
  const user = getUser();
  showTab('s-overview');

  // Greeting
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';
  document.getElementById('s-greeting').textContent = `${greeting}, ${user.name.split(' ')[0]}! 👋`;

  try {
    // Fetch all data in parallel
    const [enrollments, courses, liveClasses, announcements] = await Promise.all([
      api('GET', '/admin/my-enrollments'),
      api('GET', '/courses'),
      api('GET', '/liveclasses'),
      api('GET', '/admin/announcements'),
    ]);

    const completed = enrollments.filter(e => e.status === 'completed');
    const active    = enrollments.filter(e => e.status === 'active');
    const avgProgress = enrollments.length
      ? Math.round(enrollments.reduce((a, e) => a + (e.progress || 0), 0) / enrollments.length)
      : 0;

    // ── Stats ──────────────────────────────────────
    document.getElementById('ss-active').textContent    = active.length;
    document.getElementById('ss-completed').textContent = completed.length;
    document.getElementById('ss-certs').textContent     = completed.length;
    document.getElementById('ss-live').textContent      = liveClasses.filter(c => c.status !== 'completed' && c.status !== 'cancelled').length;
    document.getElementById('ss-progress').textContent  = avgProgress + '%';
    document.getElementById('s-greeting-sub').textContent = `You have ${active.length} active course${active.length !== 1 ? 's' : ''} and ${completed.length} completed.`;

    // Load hourly activity chart
loadHourlyActivity();

    // ── Continue Learning ──────────────────────────
    const clEl = document.getElementById('s-continue-learning');
    const lastActive = active[0] || enrollments[0];
    if (!lastActive) {
      clEl.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📚</div><div class="empty-state-text">No courses yet. <span onclick="showTab('s-courses')" style="color:var(--accent);cursor:pointer;">Browse courses</span></div></div>`;
    } else {
      const c = lastActive.courseId;
      const thumbColors = { purple:'linear-gradient(135deg,#667eea,#764ba2)', teal:'linear-gradient(135deg,#11998e,#38ef7d)', amber:'linear-gradient(135deg,#f59e0b,#ef4444)', blue:'linear-gradient(135deg,#2196f3,#00acc1)', green:'linear-gradient(135deg,#22c55e,#16a34a)', rose:'linear-gradient(135deg,#f43f5e,#ec4899)' };
      const bg = thumbColors[c?.thumb] || thumbColors.blue;
      const totalLessons = c?.modules || 10;
      const doneLessons  = lastActive.lessonsCompleted || 0;
      clEl.innerHTML = `
        <div class="s-cl-wrap">
          <div class="s-cl-thumb" style="background:${bg};">
            ${c?.image ? `<img src="${c.image}" style="width:100%;height:100%;object-fit:cover;border-radius:8px;">` : `<span style="font-size:28px;">${c?.emoji || '📚'}</span>`}
          </div>
          <div style="flex:1;">
            <div class="s-cl-name">${c?.title || 'Course'}</div>
            <div class="s-cl-lesson">Lesson ${doneLessons} of ${totalLessons}</div>
            <div class="s-pb-wrap">
              <div class="s-pb-bg"><div class="s-pb-fill" style="width:${lastActive.progress || 0}%"></div></div>
              <span class="s-pb-pct">${lastActive.progress || 0}%</span>
            </div>
            <div class="s-cl-desc">${c?.description?.slice(0, 80) || 'Continue where you left off.'}...</div>
            <div class="s-cl-btns">
              <button class="s-btn-p" onclick="window.location.href='course.html?id=${c?._id || c?.id}'">Continue Learning</button>
              <button class="s-btn-g" onclick="window.location.href='course.html?id=${c?._id || c?.id}'">Go to Course</button>
            </div>
          </div>
        </div>`;
    }

    // ── Upcoming Live Classes ──────────────────────
    const upEl = document.getElementById('s-upcoming-list');
    const upcoming = liveClasses.filter(c => c.status !== 'completed' && c.status !== 'cancelled').slice(0, 4);
    if (!upcoming.length) {
      upEl.innerHTML = `<div style="font-size:12px;color:var(--muted);text-align:center;padding:20px;">No upcoming classes</div>`;
    } else {
      upEl.innerHTML = upcoming.map(cls => {
        const d = new Date(cls.date);
        const dateStr = d.toLocaleDateString('en-IN', { day:'numeric', month:'short' });
        const timeStr = d.toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit' });
        const isLive  = cls.status === 'live';
        return `
          <div class="s-up-item">
            <div class="s-up-ico" style="background:${isLive ? 'var(--rose-dim)' : 'var(--accent-glow)'};">${isLive ? '🔴' : '📅'}</div>
            <div>
              <div class="s-up-name">${cls.title}</div>
              <div class="s-up-sub">${cls.courseId?.title || 'Live Session'}</div>
            </div>
            <div class="s-up-date">${isLive ? '<span style="color:var(--rose);font-weight:700;">LIVE</span>' : dateStr}<br>${timeStr}</div>
          </div>`;
      }).join('');
    }

    // ── Recent Activity ────────────────────────────
    const actEl = document.getElementById('s-activity-list');
    const activities = [];
    enrollments.slice(0, 3).forEach(e => {
      if (e.status === 'completed') activities.push({ icon: '🏆', bg: '#d1fae5', text: `Completed "${e.courseId?.title || 'Course'}"`, time: 'Recently' });
      else activities.push({ icon: '📚', bg: '#dbeafe', text: `Enrolled in "${e.courseId?.title || 'Course'}"`, time: 'Recently' });
    });
    liveClasses.filter(c => c.status === 'completed').slice(0, 2).forEach(c => {
      activities.push({ icon: '🔴', bg: '#fce7f3', text: `Attended "${c.title}"`, time: 'Recently' });
    });
    if (!activities.length) {
      actEl.innerHTML = `<div style="font-size:12px;color:var(--muted);text-align:center;padding:20px;">No activity yet</div>`;
    } else {
      actEl.innerHTML = activities.slice(0, 5).map(a => `
        <div class="s-act-item">
          <div class="s-act-dot" style="background:${a.bg};">${a.icon}</div>
          <div class="s-act-text">${a.text}</div>
          <div class="s-act-time">${a.time}</div>
        </div>`).join('');
    }

    // ── Course Progress ────────────────────────────
    const prEl = document.getElementById('s-progress-list');
    if (!enrollments.length) {
      prEl.innerHTML = `<div style="font-size:12px;color:var(--muted);text-align:center;padding:20px;">No courses yet</div>`;
    } else {
      prEl.innerHTML = enrollments.slice(0, 5).map(e => `
        <div class="s-pr-item">
          <div class="s-pr-row">
            <span class="s-pr-name">${e.courseId?.title || 'Course'}</span>
            <span class="s-pr-pct">${e.progress || 0}%</span>
          </div>
          <div class="s-pr-bg"><div class="s-pr-fill" style="width:${e.progress || 0}%"></div></div>
        </div>`).join('');
    }

    // ── Announcements ──────────────────────────────
    const annEl = document.getElementById('s-ann-list');
    if (!announcements.length) {
      annEl.innerHTML = `<div style="font-size:12px;color:var(--muted);text-align:center;padding:20px;">No announcements</div>`;
    } else {
      annEl.innerHTML = announcements.slice(0, 4).map(a => `
        <div class="s-ann-item">
          <div class="s-ann-ico">📢</div>
          <div class="s-ann-text">${a.title}</div>
          <div class="s-ann-time">${new Date(a.createdAt).toLocaleDateString()}</div>
        </div>`).join('');
    }

    // ── Recommended Courses ────────────────────────
    const recEl = document.getElementById('s-recommended');
    const enrolledIds = enrollments.map(e => e.courseId?._id || e.courseId?.id || e.courseId);
    const notEnrolled = courses.filter(c => !enrolledIds.includes(c._id || c.id)).slice(0, 4);
    const thumbColors = { purple:'linear-gradient(135deg,#667eea,#764ba2)', teal:'linear-gradient(135deg,#11998e,#38ef7d)', amber:'linear-gradient(135deg,#f59e0b,#ef4444)', blue:'linear-gradient(135deg,#2196f3,#00acc1)', green:'linear-gradient(135deg,#22c55e,#16a34a)', rose:'linear-gradient(135deg,#f43f5e,#ec4899)' };
    if (!notEnrolled.length) {
      recEl.innerHTML = `<div style="font-size:12px;color:var(--muted);padding:20px;grid-column:span 4;">You are enrolled in all available courses! 🎉</div>`;
    } else {
      recEl.innerHTML = notEnrolled.map(c => {
        const bg = thumbColors[c.thumb] || thumbColors.blue;
        const levelColor = c.level === 'Beginner' ? 'background:#f0fdf4;color:#15803d;' : c.level === 'Advanced' ? 'background:#fef2f2;color:#dc2626;' : 'background:#fff7ed;color:#c2410c;';
        return `
          <div class="s-rec-card" onclick="window.location.href='course.html?id=${c._id || c.id}'">
            <div class="s-rec-thumb" style="background:${bg};">
              ${c.image ? `<img src="${c.image}" style="width:100%;height:100%;object-fit:cover;">` : `<span>${c.emoji || '📚'}</span>`}
            </div>
            <div class="s-rec-body">
              <div class="s-rec-name">${c.title}</div>
              <span class="s-rec-level" style="${levelColor}">${c.level || 'Beginner'}</span>
              <div class="s-rec-rating">★ ${c.rating || '5.0'}</div>
            </div>
          </div>`;
      }).join('');
    }

    // Load other tabs data
    loadStudentCourses(enrollments);
    loadStudentDevices();
    loadStudentCertificates(enrollments);
    loadStudentLiveClasses();

  } catch (err) {
    toast('Error loading dashboard: ' + err.message, 'error');
  }
}

async function loadStudentCourses(enrollments) {
  // Enrolled courses
  const enrolledEl = document.getElementById('s-enrolled-courses');
  if (!enrollments.length) {
    enrolledEl.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📚</div><div class="empty-state-text">Not enrolled in any course yet</div></div>`;
  } else {
    enrolledEl.innerHTML = enrollments.map(e => `
      <div class="enrolled-course-card">
        <div class="enrolled-course-emoji">
  ${e.courseId?.image
    ? `<img src="${e.courseId.image}" style="width:48px;height:48px;object-fit:cover;border-radius:8px;">`
    : e.courseId?.emoji || '📚'}
</div>
        <div class="enrolled-course-info">
          <div class="enrolled-course-name">${e.courseId?.title || 'Course'}</div>
          <div class="enrolled-course-meta">${e.courseId?.tag || ''} · ${e.courseId?.duration || ''}</div>
          <div class="progress-wrap">
            <div class="progress-bar-bg"><div class="progress-bar-fill" style="width:${e.progress}%"></div></div>
            <span class="progress-label">${e.progress}%</span>
          </div>
        </div>
        <span class="badge ${e.status === 'completed' ? 'badge-green' : 'badge-purple'}">${e.status}</span>
      </div>
    `).join('');
  }

  // All courses
  try {
    const courses = await api('GET', '/courses');
    const enrolledIds = enrollments.map(e => e.courseId?._id || e.courseId?.id || e.courseId);
    const allCoursesEl = document.getElementById('s-all-courses');
    if (!courses.length) {
      allCoursesEl.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📚</div><div class="empty-state-text">No courses available yet</div></div>`;
      return;
    }
    allCoursesEl.innerHTML = `<div class="courses-grid">` + courses.map(c => {
      const enrolled = enrolledIds.includes(c._id || c.id);
      return `
        <div class="course-card">
          <div class="course-thumb course-thumb-${c.thumb}" style="position:relative;overflow:hidden;">
  ${c.image
    ? `<img src="${c.image}" alt="${c.title}" style="width:100%;height:100%;object-fit:cover;position:absolute;inset:0;" onerror="this.style.display='none'">`
    : c.emoji}
</div>
          <div class="course-body">
            <span class="course-tag">${c.tag}</span>
            <div class="course-name">${c.title}</div>
            <div class="course-meta"><span>📅 ${c.duration}</span><span>📖 ${c.modules} modules</span></div>
           <div style="margin-top:12px;display:flex;align-items:center;gap:8px;">
  ${enrolled
    ? `<a href="course.html?id=${c._id || c.id}" class="btn btn-accent btn-sm">Continue →</a>`
    : `<span style="font-family:'Syne',sans-serif;font-size:15px;font-weight:800;color:var(--accent);">₹${c.price || 999}</span>
       <button class="btn btn-accent btn-sm" onclick="enrollCourse('${c._id || c.id}','${c.title}',${c.price || 999})">Pay & Enroll</button>`
  }
  <a href="course.html?id=${c._id || c.id}" class="btn btn-ghost btn-sm">View</a>
</div>
          </div>
        </div>
      `;
    }).join('') + `</div>`;
  } catch (err) {
    document.getElementById('s-all-courses').innerHTML = `<div class="empty-state"><div class="empty-state-icon">⚠️</div><div class="empty-state-text">${err.message}</div></div>`;
  }
}

async function enrollCourse(courseId, courseName, price) {
  try {
    // Step 1 — Create order on backend
    const order = await api('POST', '/payment/create-order', { courseId });

    // Step 2 — Open Razorpay popup
    const options = {
      key:         order.keyId,
      amount:      order.amount,
      currency:    order.currency,
      name:        'InnovateLab',
      description: order.courseName,
      order_id:    order.orderId,
      theme:       { color: '#5b4cf5' },

      // Step 3 — On successful payment
      handler: async function (response) {
        try {
          await api('POST', '/payment/verify', {
            razorpay_order_id:   response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature:  response.razorpay_signature,
            courseId:            courseId,
          });
          toast('Payment successful! Course unlocked 🎉', 'success');
          api('POST', '/activity/log', { action: 'course_enrolled', meta: courseId }).catch(() => {});
          loadStudentDashboard();
        } catch (err) {
          toast('Payment verification failed: ' + err.message, 'error');
        }
      },

      prefill: {
  name:    getUser()?.name  || 'Test User',
  email:   getUser()?.email || 'test@test.com',
  contact: '9999999999',
},

      modal: {
        ondismiss: function () {
          toast('Payment cancelled', 'error');
        }
      }
    };

    const rzp = new window.Razorpay(options);
    rzp.open();

  } catch (err) {
    toast(err.message, 'error');
  }
}
async function loadStudentDevices() {
  try {
    // My issued device
    const myDevice = await api('GET', '/devices/mine');
    const myEl     = document.getElementById('s-my-device');

    if (myDevice) {
      myEl.innerHTML = `
        <div class="card" style="border:2px solid var(--teal);background:var(--teal-dim);">
          <div class="card-title">✅ Your Issued Device</div>
          <div style="display:flex;align-items:center;gap:20px;">
            <div style="font-size:44px;">🔌</div>
            <div style="flex:1;">
              <div style="font-family:'Syne',sans-serif;font-size:18px;font-weight:800;color:var(--ink);margin-bottom:4px;">${myDevice.name}</div>
              <div style="font-size:13px;color:var(--muted);margin-bottom:8px;">Code: ${myDevice.code} · Condition: ${myDevice.condition}</div>
              <div style="display:flex;align-items:center;gap:10px;">
                <span class="badge ${myDevice.status === 'overdue' ? 'badge-rose' : 'badge-green'}">${myDevice.status}</span>
                ${myDevice.dueDate ? `<span style="font-size:12px;color:var(--muted);">Due: ${new Date(myDevice.dueDate).toLocaleDateString()}</span>` : ''}
              </div>
            </div>
          </div>
        </div>`;
    } else {
      myEl.innerHTML = `
        <div class="card" style="border:1px dashed var(--border-2);">
          <div style="text-align:center;padding:16px;color:var(--muted);">
            <div style="font-size:32px;margin-bottom:8px;">📭</div>
            <div style="font-size:14px;">No device issued to you yet. Request one below.</div>
          </div>
        </div>`;
    }

    // All devices
    const devices = await api('GET', '/devices');
    const allEl   = document.getElementById('s-all-devices');

    if (!devices.length) {
      allEl.innerHTML = `<div class="empty-state"><div class="empty-state-icon">🔧</div><div class="empty-state-text">No devices in inventory yet</div></div>`;
      return;
    }

    allEl.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>Device</th>
            <th>Code</th>
            <th>Condition</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          ${devices.map(d => `
            <tr>
              <td>
                <div style="display:flex;align-items:center;gap:10px;">
                  <span style="font-size:20px;">🔌</span>
                  <span style="font-weight:600;font-size:14px;">${d.name}</span>
                </div>
              </td>
              <td><code style="font-size:12px;">${d.code}</code></td>
              <td>${d.condition}</td>
              <td>
                <span class="badge ${
                  d.status === 'available' ? 'badge-green' :
                  d.status === 'overdue'   ? 'badge-rose'  : 'badge-amber'
                }">${d.status}</span>
              </td>
              <td>
                ${d.status === 'available' && !myDevice
                  ? `<button class="btn btn-accent btn-sm" onclick="openRequestModal('${d._id}','${d.name}')">Request</button>`
                  : d.issuedTo?._id === getUser()?.id || d.issuedTo === getUser()?.id
                    ? `<span style="font-size:12px;color:var(--teal);font-weight:600;">✓ Yours</span>`
                    : `<span style="font-size:12px;color:var(--muted);">Unavailable</span>`
                }
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>`;

  } catch (err) {
    toast('Error loading devices: ' + err.message, 'error');
  }
}
async function requestDevice() {
  const deviceType = document.getElementById('req-device-type').value;
  const reason     = document.getElementById('req-reason').value;
  try {
    await api('POST', '/devices/request', { deviceType, reason });
    toast('Device request submitted!', 'success');
    document.getElementById('req-reason').value = '';
  } catch (err) {
    toast(err.message, 'error');
  }
}

function loadStudentCertificates(enrollments) {
  const completed = enrollments.filter(e => e.status === 'completed');
  const el = document.getElementById('s-certs-list');

  if (!completed.length) {
    el.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🏆</div>
        <div class="empty-state-text">Complete a course to earn your certificate!</div>
      </div>`;
    return;
  }

  el.innerHTML = completed.map(e => `
    <div style="background:linear-gradient(135deg,#0a0a0f,#1c1c28);border:1px solid #2e2e42;border-radius:20px;padding:32px;margin-bottom:20px;position:relative;overflow:hidden;">

      <!-- Accent top bar -->
      <div style="position:absolute;top:0;left:0;right:0;height:4px;background:var(--accent);"></div>

      <!-- Content -->
      <div style="display:flex;align-items:center;gap:24px;">

        <!-- Badge -->
        <div style="width:80px;height:80px;border-radius:50%;background:var(--accent);display:flex;align-items:center;justify-content:center;font-size:36px;flex-shrink:0;">🏆</div>

        <!-- Info -->
        <div style="flex:1;">
          <div style="font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.12em;color:var(--accent-2);margin-bottom:8px;">Certificate of Completion</div>
          <div style="font-family:'Syne',sans-serif;font-size:22px;font-weight:800;color:white;margin-bottom:6px;">${e.courseId?.title || 'Course'}</div>
          <div style="font-size:13px;color:#6b6b85;">${e.courseId?.tag || ''} · ${e.courseId?.level || ''} · ${e.courseId?.duration || ''}</div>
          <div style="display:flex;align-items:center;gap:12px;margin-top:12px;">
            <span style="background:rgba(0,201,167,.15);color:#059669;padding:3px 12px;border-radius:100px;font-size:12px;font-weight:600;">✓ Completed</span>
            <span style="font-size:12px;color:#3d3d55;">Grade: <strong style="color:#f59e0b;">A+</strong></span>
          </div>
        </div>

        <!-- Download Button -->
        <button
          onclick="downloadCertificate('${e.courseId?._id || e.courseId?.id || e.courseId}')"
          style="background:var(--accent);color:white;border:none;padding:14px 24px;border-radius:12px;font-family:'Syne',sans-serif;font-size:14px;font-weight:700;cursor:pointer;display:flex;align-items:center;gap:8px;transition:all .2s;flex-shrink:0;"
          onmouseover="this.style.background='#7c6ff7';this.style.transform='translateY(-2px)'"
          onmouseout="this.style.background='var(--accent)';this.style.transform='translateY(0)'"
        >
          ⬇ Download PDF
        </button>
      </div>
    </div>
  `).join('');
}

// ══════════════════════════════════════════════════════
//  TRAINER DASHBOARD
// ══════════════════════════════════════════════════════
async function loadTrainerDashboard() {
  try {
    const user = getUser();
    const [enrollments, courses, liveClasses] = await Promise.all([
      api('GET', '/admin/enrollments'),
      api('GET', '/courses'),
      api('GET', '/liveclasses'),
    ]);

  const myCourses = courses.filter(c =>
  c.trainerId?._id === user.id || c.trainerId?.id === user.id || c.trainerId === user.id
);
   const myStudents = enrollments.filter(e =>
  myCourses.find(c => (c._id || c.id) === (e.courseId?._id || e.courseId?.id || e.courseId))
);

    // ── Welcome Banner ──
    const hour = new Date().getHours();
    const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';
    document.getElementById('t-greeting').textContent = `${greeting}, ${user.name.split(' ')[0]}! 👋`;

    // ── Profile Card ──
    document.getElementById('t-profile-avatar').textContent = user.avatar || user.name.slice(0,2).toUpperCase();
    document.getElementById('t-profile-avatar').style.background = user.avatarColor || '#5b4cf5';
    document.getElementById('t-profile-id').textContent = '#T' + user._id?.slice(-6).toUpperCase();
    document.getElementById('t-profile-name').textContent = user.name;
    document.getElementById('t-profile-spec').textContent = user.specialization || 'Trainer';

    // ── Syllabus Chart ──
    const totalLessons   = myCourses.reduce((a, c) => a + (c.lessons?.length || c.modules || 0), 0);
    const completedCount = myStudents.filter(e => e.status === 'completed').length;
    const completedPct   = myStudents.length ? Math.round((completedCount / myStudents.length) * 100) : 0;
    const pendingPct     = 100 - completedPct;

    document.getElementById('syllabus-completed').textContent = completedPct + '%';
    document.getElementById('syllabus-pending').textContent   = pendingPct + '%';
    drawDonutChart('syllabus-chart', completedPct, pendingPct);

    // ── Today's Summary ──
    const todayClasses = liveClasses.filter(c => {
      const d = new Date(c.date);
      const n = new Date();
      return d.toDateString() === n.toDateString();
    });

    document.getElementById('t-today-stats').innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;font-size:14px;">
        <span style="color:var(--muted);">👥 Total Students</span>
        <strong>${myStudents.length}</strong>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;font-size:14px;">
        <span style="color:var(--muted);">📚 My Courses</span>
        <strong>${myCourses.length}</strong>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;font-size:14px;">
        <span style="color:var(--muted);">✅ Completions</span>
        <strong>${completedCount}</strong>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;font-size:14px;">
        <span style="color:var(--muted);">🔴 Today's Classes</span>
        <strong>${todayClasses.length}</strong>
      </div>
    `;

    // ── Today's Classes ──
    const todayEl = document.getElementById('t-today-classes');
    if (!todayClasses.length) {
      todayEl.innerHTML = `<div style="color:var(--muted);font-size:14px;padding:20px;">No live classes scheduled for today</div>`;
    } else {
      todayEl.innerHTML = todayClasses.map(cls => {
        const t = new Date(cls.date);
        const timeStr = t.toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit' });
        const isLive  = cls.status === 'live';
        return `
          <div style="background:${isLive ? 'var(--rose)' : 'var(--accent)'};border-radius:10px;padding:14px;color:white;">
            <div style="font-size:11px;font-weight:600;opacity:.8;margin-bottom:4px;">⏰ ${timeStr} · ${cls.duration}</div>
            <div style="font-family:'Syne',sans-serif;font-size:14px;font-weight:700;">${cls.title}</div>
            ${isLive ? '<div style="font-size:11px;margin-top:6px;opacity:.8;">● LIVE NOW</div>' : ''}
          </div>`;
      }).join('');
    }

    // ── Best Performers ──
    const sorted = [...myStudents].sort((a,b) => b.progress - a.progress).slice(0,3);
    document.getElementById('t-best-performers').innerHTML = sorted.length ? sorted.map(e => `
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
        <div class="avatar-sm" style="background:${e.studentId?.avatarColor||'#5b4cf5'}">${e.studentId?.avatar||'?'}</div>
        <div style="flex:1;">
          <div style="font-size:13px;font-weight:600;color:var(--ink);margin-bottom:4px;">${e.studentId?.name||'Student'}</div>
          <div style="height:6px;background:var(--surface-2);border-radius:3px;overflow:hidden;">
            <div style="height:100%;background:var(--accent);width:${e.progress}%;border-radius:3px;"></div>
          </div>
        </div>
        <span style="font-size:12px;font-weight:700;color:var(--accent);">${e.progress}%</span>
      </div>
    `).join('') : '<div style="color:var(--muted);font-size:14px;">No students yet</div>';

    // ── Student Progress ──
    document.getElementById('t-student-progress-list').innerHTML = myStudents.slice(0,5).map(e => `
      <div style="display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--border);">
        <div class="avatar-sm" style="background:${e.studentId?.avatarColor||'#5b4cf5'}">${e.studentId?.avatar||'?'}</div>
        <div style="flex:1;">
          <div style="font-size:13px;font-weight:600;color:var(--ink);">${e.studentId?.name||'Student'}</div>
          <div style="font-size:11px;color:var(--muted);">${e.courseId?.title||'Course'}</div>
        </div>
        <span class="badge ${e.progress >= 80 ? 'badge-green' : e.progress >= 40 ? 'badge-purple' : 'badge-amber'}">${e.progress}%</span>
      </div>
    `).join('') || '<div style="color:var(--muted);font-size:14px;">No students yet</div>';

    // ── Students Table ──
    const tbody = document.getElementById('t-students-body');
    if (!myStudents.length) {
      tbody.innerHTML = `<tr><td colspan="4"><div class="empty-state"><div class="empty-state-icon">👥</div><div class="empty-state-text">No students yet</div></div></td></tr>`;
    } else {
      tbody.innerHTML = myStudents.map(e => `
        <tr>
          <td><div class="user-cell">
            <div class="avatar-sm" style="background:${e.studentId?.avatarColor||'#5b4cf5'}">${e.studentId?.avatar||'??'}</div>
            <div><div class="user-cell-name">${e.studentId?.name||'Student'}</div><div class="user-cell-sub">Grade ${e.studentId?.grade||'-'}</div></div>
          </div></td>
          <td>${e.courseId?.title||'-'}</td>
          <td><div class="progress-wrap"><div class="progress-bar-bg"><div class="progress-bar-fill" style="width:${e.progress}%"></div></div><span class="progress-label">${e.progress}%</span></div></td>
          <td><span class="badge ${e.status==='completed'?'badge-green':'badge-purple'}">${e.status}</span></td>
        </tr>
      `).join('');
    }

    // ── Courses Tab ──
    const coursesEl = document.getElementById('t-courses-list');
    if (!myCourses.length) {
      coursesEl.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📚</div><div class="empty-state-text">No courses assigned yet</div></div>`;
    } else {
      coursesEl.innerHTML = `<div class="courses-grid">` + myCourses.map(c => `
        <div class="course-card">
          <div class="course-thumb course-thumb-${c.thumb}" style="position:relative;overflow:hidden;">
  ${c.image
    ? `<img src="${c.image}" alt="${c.title}" style="width:100%;height:100%;object-fit:cover;position:absolute;inset:0;" onerror="this.style.display='none'">`
    : c.emoji}
</div>
          <div class="course-body">
            <span class="course-tag">${c.tag}</span>
            <div class="course-name">${c.title}</div>
            <div class="course-meta"><span>📅 ${c.duration}</span><span>👥 ${c.enrolled} enrolled</span></div>
            <div style="margin-top:10px;"><a href="course.html?id=${c._id || c.id}" target="_blank" class="btn btn-ghost btn-sm">View Course</a></div>
          </div>
        </div>
      `).join('') + `</div>`;
    }

    // ── Load Profile Form ──
    loadProfileForm();

    // ── Load Live Classes ──
    loadTrainerLiveClasses();
    loadCoursesDropdown();

  } catch (err) {
    toast('Error loading trainer dashboard: ' + err.message, 'error');
  }
}

// ── DONUT CHART ───────────────────────────────────────
function drawDonutChart(canvasId, completed, pending) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const cx = 50, cy = 50, r = 38, lineW = 10;

  ctx.clearRect(0, 0, 100, 100);

  const total = completed + pending || 1;
  const angles = [
    { val: completed, color: '#22c55e' },
    { val: pending,   color: '#ef4444' },
  ];

  let start = -Math.PI / 2;
  angles.forEach(({ val, color }) => {
    const sweep = (val / total) * 2 * Math.PI;
    ctx.beginPath();
    ctx.arc(cx, cy, r, start, start + sweep);
    ctx.strokeStyle = color;
    ctx.lineWidth = lineW;
    ctx.stroke();
    start += sweep;
  });

  // Center hole
  ctx.beginPath();
  ctx.arc(cx, cy, r - lineW / 2, 0, 2 * Math.PI);
  ctx.fillStyle = '#fff';
  ctx.fill();
}

// ── LOAD PROFILE FORM ─────────────────────────────────
async function loadProfileForm() {
  try {
    const res  = await api('GET', '/admin/profile');
    const user = res;

    const nameParts = (user.name || '').split(' ');
    document.getElementById('p-trainerid').value     = '#T' + (user._id?.slice(-6)||'').toUpperCase();
    document.getElementById('p-firstname').value     = nameParts[0] || '';
    document.getElementById('p-lastname').value      = nameParts.slice(1).join(' ') || '';
    document.getElementById('p-email').value         = user.email || '';
    document.getElementById('p-phone').value         = user.phone || '';
    document.getElementById('p-specialization').value = user.specialization || '';
    document.getElementById('p-experience').value    = user.experience || '';
    document.getElementById('p-gender').value        = user.gender || 'Male';
    document.getElementById('p-bloodgroup').value    = user.bloodGroup || 'O+ve';
    document.getElementById('p-joining').value       = user.dateOfJoining || '';
    document.getElementById('p-father').value        = user.fatherName || '';
    document.getElementById('p-mother').value        = user.motherName || '';
    document.getElementById('p-dob').value           = user.dateOfBirth || '';
    document.getElementById('p-marital').value       = user.maritalStatus || 'Single';
    document.getElementById('p-languages').value     = user.languages || '';
    document.getElementById('p-qualification').value = user.qualification || '';
    document.getElementById('p-address').value       = user.address || '';
    document.getElementById('p-permaddress').value   = user.permanentAddress || '';
    document.getElementById('p-pan').value           = user.panNumber || '';
    document.getElementById('p-notes').value         = user.notes || '';
    document.getElementById('p-epf').value           = user.epfNo || '';
    document.getElementById('p-salary').value        = user.basicSalary || '';
    document.getElementById('p-contract').value      = user.contractType || 'Permanent';
    document.getElementById('p-shift').value         = user.workShift || 'Morning';
    document.getElementById('p-location').value      = user.workLocation || '';
    document.getElementById('p-accname').value       = user.accountName || '';
    document.getElementById('p-accnum').value        = user.accountNumber || '';
    document.getElementById('p-bankname').value      = user.bankName || '';
    document.getElementById('p-ifsc').value          = user.ifscCode || '';
    document.getElementById('p-branch').value        = user.branchName || '';

  } catch (err) {
    console.error('Profile load error:', err);
  }
}

// ── SAVE PROFILE ──────────────────────────────────────
async function saveProfile() {
  try {
    const firstName = document.getElementById('p-firstname').value.trim();
    const lastName  = document.getElementById('p-lastname').value.trim();
    const newPass   = document.getElementById('p-newpass').value;
    const confPass  = document.getElementById('p-confirmpass').value;

    if (newPass && newPass !== confPass)
      return toast('Passwords do not match', 'error');

    const body = {
      name:            `${firstName} ${lastName}`.trim(),
      phone:           document.getElementById('p-phone').value,
      specialization:  document.getElementById('p-specialization').value,
      experience:      document.getElementById('p-experience').value,
      gender:          document.getElementById('p-gender').value,
      bloodGroup:      document.getElementById('p-bloodgroup').value,
      dateOfJoining:   document.getElementById('p-joining').value,
      fatherName:      document.getElementById('p-father').value,
      motherName:      document.getElementById('p-mother').value,
      dateOfBirth:     document.getElementById('p-dob').value,
      maritalStatus:   document.getElementById('p-marital').value,
      languages:       document.getElementById('p-languages').value,
      qualification:   document.getElementById('p-qualification').value,
      address:         document.getElementById('p-address').value,
      permanentAddress:document.getElementById('p-permaddress').value,
      panNumber:       document.getElementById('p-pan').value,
      notes:           document.getElementById('p-notes').value,
      epfNo:           document.getElementById('p-epf').value,
      basicSalary:     document.getElementById('p-salary').value,
      contractType:    document.getElementById('p-contract').value,
      workShift:       document.getElementById('p-shift').value,
      workLocation:    document.getElementById('p-location').value,
      accountName:     document.getElementById('p-accname').value,
      accountNumber:   document.getElementById('p-accnum').value,
      bankName:        document.getElementById('p-bankname').value,
      ifscCode:        document.getElementById('p-ifsc').value,
      branchName:      document.getElementById('p-branch').value,
    };

    if (newPass) {
      body.newPassword     = newPass;
      body.confirmPassword = confPass;
    }

    const updated = await api('PATCH', '/admin/profile', body);

    // Update localStorage
    const user = getUser();
    Object.assign(user, { name: body.name, specialization: body.specialization });
    localStorage.setItem('user', JSON.stringify(user));

    toast('Profile saved successfully! ✅', 'success');
    document.getElementById('nav-username').textContent = body.name.split(' ')[0];

  } catch (err) {
    toast(err.message, 'error');
  }
}

function previewPhoto(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    const preview = document.getElementById('profile-photo-preview');
    preview.innerHTML = `<img src="${e.target.result}" style="width:100%;height:100%;object-fit:cover;">`;
  };
  reader.readAsDataURL(file);
}

function removePhoto() {
  document.getElementById('profile-photo-preview').innerHTML = '📷';
}

// ══════════════════════════════════════════════════════
//  ADMIN DASHBOARD
// ══════════════════════════════════════════════════════
async function loadAdminDashboard() {
  try {
    const stats = await api('GET', '/admin/stats');

    // Stats
    document.getElementById('a-stats').innerHTML = `
      <div class="stat-card">
        <div class="stat-card-icon" style="background:var(--accent-glow)">👥</div>
        <div class="stat-card-num">${stats.students}</div>
        <div class="stat-card-label">Total Students</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon" style="background:var(--teal-dim)">📚</div>
        <div class="stat-card-num">${stats.courses}</div>
        <div class="stat-card-label">Total Courses</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon" style="background:var(--amber-dim)">🔧</div>
        <div class="stat-card-num">${stats.devices}</div>
        <div class="stat-card-label">Total Devices</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon" style="background:var(--rose-dim)">👨‍🏫</div>
        <div class="stat-card-num">${stats.trainers}</div>
        <div class="stat-card-label">Trainers</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon" style="background:var(--teal-dim)">📋</div>
        <div class="stat-card-num">${stats.enrollments}</div>
        <div class="stat-card-label">Enrollments</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon" style="background:var(--amber-dim)">⏳</div>
        <div class="stat-card-num">${stats.pendingRequests}</div>
        <div class="stat-card-label">Pending Requests</div>
      </div>
    `;

    // Recent students
    const tbody = document.getElementById('a-recent-students');
    if (!stats.recentStudents?.length) {
      tbody.innerHTML = `<tr><td colspan="4"><div class="empty-state"><div class="empty-state-icon">👥</div><div class="empty-state-text">No students yet</div></div></td></tr>`;
    } else {
      tbody.innerHTML = stats.recentStudents.map(s => `
        <tr>
          <td>
            <div class="user-cell">
              <div class="avatar-sm" style="background:${s.avatarColor}">${s.avatar}</div>
              <div class="user-cell-name">${s.name}</div>
            </div>
          </td>
          <td>${s.school || '-'}</td>
          <td>${s.grade || '-'}</td>
          <td>${new Date(s.createdAt).toLocaleDateString()}</td>
        </tr>
      `).join('');
    }

    // Load other admin sections
    loadAdminStudents();
    loadAdminCourses();
    loadAdminDevices();
    loadAdminRequests();
    loadAnnouncements('a-announcements-list');
    loadAdminTrainers();

  } catch (err) {
    toast('Error loading admin dashboard: ' + err.message, 'error');
  }
}

async function loadAdminStudents() {
  try {
    const students = await api('GET', '/admin/users?role=student');
    const tbody = document.getElementById('a-students-body');
    if (!students.length) {
      tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state"><div class="empty-state-icon">👥</div><div class="empty-state-text">No students registered yet</div></div></td></tr>`;
      return;
    }
    tbody.innerHTML = students.map(s => `
      <tr>
        <td>
          <div class="user-cell">
            <div class="avatar-sm" style="background:${s.avatarColor}">${s.avatar}</div>
            <div class="user-cell-name">${s.name}</div>
          </div>
        </td>
        <td>${s.email}</td>
        <td>${s.grade || '-'}</td>
        <td>${s.school || '-'}</td>
        <td>${new Date(s.createdAt).toLocaleDateString()}</td>
      </tr>
    `).join('');
  } catch (err) {
    toast('Error loading students: ' + err.message, 'error');
  }
}

async function loadAdminCourses() {
  try {
    const courses = await api('GET', '/courses');
    const el = document.getElementById('a-courses-list');
    if (!courses.length) {
      el.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📚</div>
          <div class="empty-state-text">No courses yet. Add your first course!</div>
        </div>`;
      return;
    }
    el.innerHTML = courses.map(c => `
      <div class="card" style="margin-bottom:16px;">
        <div style="display:flex;align-items:center;gap:16px;">
          <div style="width:56px;height:56px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:28px;background:var(--surface-2);">${c.emoji}</div>
          <div style="flex:1;">
            <div style="font-family:'Syne',sans-serif;font-size:16px;font-weight:700;color:var(--ink);margin-bottom:4px;">${c.title}</div>
            <div style="font-size:13px;color:var(--muted);">${c.tag} · ${c.level} · ${c.lessons?.length || 0} lessons · ₹${c.price || 999}</div>
          </div>
          <div style="display:flex;gap:8px;">
            <button class="btn btn-ghost btn-sm" onclick="openLessonsTab('${c._id || c.id}','${c.title}','${c.tag}')">
              📹 Manage Lessons
            </button>
            <a href="course.html?id=${c._id || c.id}" target="_blank" class="btn btn-ghost btn-sm">👁 Preview</a>
            <button class="btn btn-danger btn-sm" onclick="deleteCourse('${c._id || c.id}')">Delete</button>
          </div>
        </div>
      </div>
    `).join('');
  } catch (err) {
    toast('Error loading courses: ' + err.message, 'error');
  }
}

async function loadAdminDevices() {
  try {
    const devices = await api('GET', '/devices');
    const tbody = document.getElementById('a-devices-body');
    if (!devices.length) {
      tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><div class="empty-state-icon">🔧</div><div class="empty-state-text">No devices in inventory yet</div></div></td></tr>`;
      return;
    }
    tbody.innerHTML = devices.map(d => `
      <tr>
        <td>
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="font-size:18px;">🔌</span>
            <span style="font-weight:600;font-size:14px;">${d.name}</span>
          </div>
        </td>
        <td><code style="font-size:12px;">${d.code}</code></td>
        <td>
          <span class="badge ${
            d.status === 'available'    ? 'badge-green' :
            d.status === 'overdue'      ? 'badge-rose'  :
            d.status === 'maintenance'  ? 'badge-amber' : 'badge-purple'
          }">${d.status}</span>
        </td>
        <td>${d.issuedTo?.name || '-'}</td>
        <td>${d.dueDate ? new Date(d.dueDate).toLocaleDateString() : '-'}</td>
        <td>
          <button class="btn btn-danger btn-sm" onclick="deleteDevice('${d._id}')">Delete</button>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    toast('Error loading devices: ' + err.message, 'error');
  }
}

async function loadAdminRequests() {
  try {
    const requests = await api('GET', '/devices/requests');
    const tbody = document.getElementById('a-requests-body');
    const pending = requests.filter(r => r.status === 'pending');
    if (!pending.length) {
      tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state"><div class="empty-state-icon">📋</div><div class="empty-state-text">No pending requests</div></div></td></tr>`;
      return;
    }
    tbody.innerHTML = pending.map(r => `
      <tr>
        <td>
          <div class="user-cell">
            <div class="avatar-sm" style="background:${r.studentId?.avatarColor || '#5b4cf5'}">${r.studentId?.avatar || '??'}</div>
            <div><div class="user-cell-name">${r.studentId?.name || 'Student'}</div><div class="user-cell-sub">Grade ${r.studentId?.grade || '-'}</div></div>
          </div>
        </td>
        <td>${r.deviceType}</td>
        <td>${r.reason || '-'}</td>
        <td>${new Date(r.createdAt).toLocaleDateString()}</td>
        <td>
          <button class="approve-btn approve-btn-yes" onclick="handleRequest('${r._id}','approved')">✓ Approve</button>
          <button class="approve-btn approve-btn-no"  onclick="handleRequest('${r._id}','rejected')">✕ Reject</button>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    toast('Error loading requests: ' + err.message, 'error');
  }
}

async function handleRequest(id, status) {
  try {
    await api('PATCH', `/devices/requests/${id}`, { status });
    toast(`Request ${status}!`, 'success');
    loadAdminRequests();
    loadAdminDevices();
    loadAdminDashboard();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function addCourse() {
  const body = {
    title:       document.getElementById('c-title').value,
    tag:         document.getElementById('c-tag').value,
    emoji:       document.getElementById('c-emoji').value || '📚',
    thumb:       document.getElementById('c-thumb').value,
    duration:    document.getElementById('c-duration').value || '8 weeks',
    modules:     parseInt(document.getElementById('c-modules').value) || 10,
    level:       document.getElementById('c-level').value,
    description: document.getElementById('c-desc').value,
    price:       parseInt(document.getElementById('c-price').value) || 999,
    image: document.getElementById('c-image')?.value || '',
  };
  if (!body.title) return toast('Title is required', 'error');
  try {
    await api('POST', '/courses', body);
    toast('Course created!', 'success');
    closeModal('add-course-modal');
    loadAdminCourses();
    loadAdminDashboard();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function deleteCourse(id) {
  if (!confirm('Delete this course?')) return;
  try {
    await api('DELETE', `/courses/${id}`);
    toast('Course deleted', 'success');
    loadAdminCourses();
    loadAdminDashboard();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function addDevice() {
  const body = {
    name:      document.getElementById('d-name').value,
    code:      document.getElementById('d-code').value,
    condition: document.getElementById('d-condition').value,
  };
  if (!body.name || !body.code) return toast('Name and code are required', 'error');
  try {
    await api('POST', '/devices', body);
    toast('Device added!', 'success');
    closeModal('add-device-modal');
    loadAdminDevices();
    loadAdminDashboard();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function postAnnouncement() {
  const title = document.getElementById('ann-title').value;
  const body  = document.getElementById('ann-body').value;
  const type  = document.getElementById('ann-type').value;
  if (!title || !body) return toast('Title and message are required', 'error');
  try {
    await api('POST', '/admin/announcements', { title, body, type });
    toast('Announcement posted!', 'success');
    document.getElementById('ann-title').value = '';
    document.getElementById('ann-body').value  = '';
    loadAnnouncements('a-announcements-list');
  } catch (err) {
    toast(err.message, 'error');
  }
}

// ── SHARED: LOAD ANNOUNCEMENTS ────────────────────────
async function loadAnnouncements(elId) {
  try {
    const announcements = await api('GET', '/admin/announcements');
    const el = document.getElementById(elId);
    if (!el) return;
    if (!announcements.length) {
      el.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📢</div><div class="empty-state-text">No announcements yet</div></div>`;
      return;
    }
    el.innerHTML = announcements.map(a => `
      <div class="ann-item">
        <div class="ann-item-title">${a.title}</div>
        <div class="ann-item-body">${a.body}</div>
        <div class="ann-item-date">${new Date(a.createdAt).toLocaleDateString()}</div>
      </div>
    `).join('');
  } catch {
    document.getElementById(elId).innerHTML = '';
  }
}

// ── LESSONS MANAGEMENT ────────────────────────────────
let currentManagingCourseId = null;

function openLessonsTab(courseId, courseTitle, courseTag) {
  currentManagingCourseId = courseId;
  document.getElementById('lessons-course-title').textContent = courseTitle;
  document.getElementById('lessons-course-sub').textContent   = courseTag + ' · Manage video lessons';
  showTab('a-lessons');
  loadLessons(courseId);
}

async function loadLessons(courseId) {
  try {
    const course  = await api('GET', '/courses/' + courseId);
    const el      = document.getElementById('a-modules-list');
    const modules = course.courseModules || [];

    if (!modules.length) {
      el.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📦</div>
          <div class="empty-state-text">No modules yet. Add your first module above!</div>
        </div>`;
      return;
    }

    el.innerHTML = modules.map((mod, mi) => `
      <div class="card" style="margin-bottom:16px;">

        <!-- Module Header -->
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;">
          <div>
            <div style="font-family:'Syne',sans-serif;font-size:16px;font-weight:700;color:var(--ink);">
              Module ${mi + 1}: ${mod.title}
            </div>
            <div style="font-size:12px;color:var(--muted);">${mod.lessons?.length || 0} lessons</div>
          </div>
          <button class="btn btn-danger btn-sm" onclick="deleteModule('${courseId}','${mod._id || mod.id}')">
            Delete Module
          </button>
        </div>

        <!-- Lessons in this module -->
        <div style="margin-bottom:16px;">
          ${mod.lessons?.length ? mod.lessons.map((l, li) => `
            <div style="display:flex;align-items:center;gap:12px;padding:10px 12px;background:var(--surface);border-radius:8px;margin-bottom:8px;">
              <div style="width:24px;height:24px;border-radius:50%;background:var(--accent-glow);display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:var(--accent);">${li+1}</div>
              <div style="flex:1;">
                <div style="font-size:13px;font-weight:600;color:var(--ink);">${l.title}</div>
                <div style="font-size:11px;color:var(--muted);">${l.duration||'10 min'} ${l.vimeoUrl ? '· 🎬 Video added' : '· ⚠️ No video'}</div>
              </div>
              <button class="btn btn-danger btn-sm" onclick="deleteModuleLesson('${courseId}','${mod._id || mod.id}','${l._id || l.id}')">✕</button>
            </div>
          `).join('') : '<div style="font-size:13px;color:var(--muted);padding:8px;">No lessons yet</div>'}
        </div>

        <!-- Add Lesson to this Module -->
        <div style="border-top:1px solid var(--border);padding-top:16px;">
          <div style="font-size:13px;font-weight:600;color:var(--ink);margin-bottom:10px;">+ Add Lesson to this module</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px;">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Lesson Title</label>
              <input class="form-input" id="l-title-${mod._id || mod.id}" type="text" placeholder="e.g. What is IoT?">
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Duration</label>
              <input class="form-input" id="l-dur-${mod._id || mod.id}" type="text" placeholder="e.g. 15 min">
            </div>
          </div>
          <div class="form-group" style="margin-bottom:10px;">
            <label class="form-label">Vimeo URL</label>
            <input class="form-input" id="l-vimeo-${mod._id || mod.id}" type="text" placeholder="https://vimeo.com/123456789">
          </div>
          <button class="btn btn-accent btn-sm" onclick="addLessonToModule('${courseId}','${mod._id || mod.id}')">
            + Add Lesson
          </button>
        </div>
      </div>
    `).join('');

  } catch (err) {
    toast('Error loading modules: ' + err.message, 'error');
  }
}

async function addLesson() {
  const title    = document.getElementById('l-title').value.trim();
  const duration = document.getElementById('l-duration').value.trim();
  const vimeoUrl = document.getElementById('l-vimeo').value.trim();
  const desc     = document.getElementById('l-desc').value.trim();

  if (!title) return toast('Lesson title is required', 'error');
  if (!currentManagingCourseId) return toast('No course selected', 'error');

  try {
    await api('POST', `/courses/${currentManagingCourseId}/lessons`, {
      title, duration, vimeoUrl, description: desc
    });
    toast('Lesson added!', 'success');

    // Clear form
    document.getElementById('l-title').value    = '';
    document.getElementById('l-duration').value = '';
    document.getElementById('l-vimeo').value    = '';
    document.getElementById('l-desc').value     = '';

    // Reload lessons
    loadLessons(currentManagingCourseId);

  } catch (err) {
    toast(err.message, 'error');
  }
}

async function deleteLesson(courseId, lessonId) {
  if (!confirm('Delete this lesson?')) return;
  try {
    await api('DELETE', `/courses/${courseId}/lessons/${lessonId}`);
    toast('Lesson deleted', 'success');
    loadLessons(courseId);
  } catch (err) {
    toast(err.message, 'error');
  }
}
async function downloadCertificate(courseId) {
  try {
    const token = getToken();
    toast('Generating certificate...', 'default');

    const res = await fetch(`https://innovatelab.onrender.com/api/certificate/${courseId}`, {
      headers: { 'Authorization': 'Bearer ' + token }
    });

    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.error);
    }

    // Download the PDF
    const blob = await res.blob();
    const url  = window.URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = 'InnovateLab-Certificate.pdf';
    a.click();
    window.URL.revokeObjectURL(url);
    toast('Certificate downloaded! 🎉', 'success');

  } catch (err) {
    toast(err.message, 'error');
  }
}
// ── TRAINER MANAGEMENT ────────────────────────────────
async function loadAdminTrainers() {
  try {
    const trainers = await api('GET', '/admin/users?role=trainer');
    const el = document.getElementById('a-trainers-list');

    if (!trainers.length) {
      el.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">👨‍🏫</div>
          <div class="empty-state-text">No trainers yet. Add your first trainer above!</div>
        </div>`;
      return;
    }

    el.innerHTML = trainers.map(t => `
      <div class="card" style="margin-bottom:16px;">
        <div style="display:flex;align-items:center;gap:16px;">
          <div style="width:56px;height:56px;border-radius:50%;background:${t.avatarColor};display:flex;align-items:center;justify-content:center;font-family:'Syne',sans-serif;font-size:20px;font-weight:800;color:white;flex-shrink:0;">${t.avatar}</div>
          <div style="flex:1;">
            <div style="font-family:'Syne',sans-serif;font-size:16px;font-weight:700;color:var(--ink);margin-bottom:4px;">${t.name}</div>
            <div style="font-size:13px;color:var(--muted);margin-bottom:4px;">${t.email}</div>
            <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
              <span style="font-size:13px;color:var(--ink);">🎯 ${t.specialization || 'Not set'}</span>
              <span style="font-size:13px;color:var(--amber);">★ ${t.rating || '5.0'}</span>
              <span class="badge badge-purple">Trainer</span>
            </div>
          </div>
          <div style="display:flex;gap:8px;">
            <button class="btn btn-ghost btn-sm" onclick="assignCourseToTrainer('${t._id}','${t.name}')">Assign Course</button>
            <button class="btn btn-danger btn-sm" onclick="deleteTrainer('${t._id}','${t.name}')">Remove</button>
          </div>
        </div>
      </div>
    `).join('');

  } catch (err) {
    toast('Error loading trainers: ' + err.message, 'error');
  }
}

async function addTrainer() {
  const name           = document.getElementById('tr-name').value.trim();
  const email          = document.getElementById('tr-email').value.trim();
  const password       = document.getElementById('tr-password').value;
  const specialization = document.getElementById('tr-specialization').value.trim();
  const rating         = parseFloat(document.getElementById('tr-rating').value) || 5.0;

  if (!name || !email || !password) {
    return toast('Name, email and password are required', 'error');
  }
  if (password.length < 8) {
  return toast('Password must be at least 8 characters', 'error');
}
if (!/[A-Z]/.test(password)) {
  return toast('Password must contain at least one uppercase letter', 'error');
}
if (!/[0-9]/.test(password)) {
  return toast('Password must contain at least one number', 'error');
}
if (!/[^A-Za-z0-9]/.test(password)) {
  return toast('Password must contain at least one special character (!@#$...)', 'error');
}

  try {
    // Register trainer using auth endpoint
    const data = await api('POST', '/auth/register', {
      name,
      email,
      password,
      role:           'TRAINER',
      specialization,
      rating,
    });

    toast('Trainer added successfully!', 'success');

    // Clear form
    document.getElementById('tr-name').value           = '';
    document.getElementById('tr-email').value          = '';
    document.getElementById('tr-password').value       = '';
    document.getElementById('tr-specialization').value = '';
    document.getElementById('tr-rating').value         = '';
    document.getElementById('tr-bio').value            = '';

    // Reload trainers list
    loadAdminTrainers();
    loadAdminDashboard();

  } catch (err) {
    toast(err.message, 'error');
  }
}

async function deleteTrainer(id, name) {
  if (!confirm(`Remove trainer ${name}? This cannot be undone.`)) return;
  try {
    await api('DELETE', '/admin/users/' + id);
    toast('Trainer removed', 'success');
    loadAdminTrainers();
    loadAdminDashboard();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function assignCourseToTrainer(trainerId, trainerName) {
  try {
    const courses = await api('GET', '/courses');
    if (!courses.length) return toast('No courses available', 'error');

    const courseList = courses.map((c, i) => `${i + 1}. ${c.title}`).join('\n');
    const choice     = prompt(`Assign course to ${trainerName}:\n\n${courseList}\n\nEnter course number:`);

    if (!choice) return;
    const index  = parseInt(choice) - 1;
    const course = courses[index];
    if (!course) return toast('Invalid selection', 'error');

    await api('PATCH', '/admin/courses/' + (course._id || course.id), { trainerId });
    toast(`${course.title} assigned to ${trainerName}!`, 'success');
    loadAdminCourses();

  } catch (err) {
    toast(err.message, 'error');
  }
}
// ══════════════════════════════════════════════════════
//  LIVE CLASSES
// ══════════════════════════════════════════════════════

// Load courses into dropdown
async function loadCoursesDropdown() {
  try {
    const courses = await api('GET', '/courses');
    const select  = document.getElementById('lc-course');
    if (!select) return;
    courses.forEach(c => {
      const opt   = document.createElement('option');
      opt.value   =  c._id || c.id;
      opt.textContent = c.emoji + ' ' + c.title;
      select.appendChild(opt);
    });
  } catch (err) {
    console.error('Could not load courses dropdown');
  }
}

// Schedule a live class (trainer)
async function scheduleLiveClass() {
  const title    = document.getElementById('lc-title').value.trim();
  const courseId = document.getElementById('lc-course').value;
  const date     = document.getElementById('lc-date').value;
  const time     = document.getElementById('lc-time').value;
  const duration = document.getElementById('lc-duration').value;
  const joinLink = document.getElementById('lc-link').value.trim();
  const desc     = document.getElementById('lc-desc').value.trim();

  if (!title)    return toast('Class title is required', 'error');
  if (!date)     return toast('Date is required', 'error');
  if (!time)     return toast('Time is required', 'error');
  if (!joinLink) return toast('Join link is required', 'error');

  const dateTime = new Date(`${date}T${time}`);
  if (dateTime < new Date()) return toast('Please select a future date and time', 'error');

  try {
    await api('POST', '/liveclasses', {
      title, description: desc,
      courseId: courseId || null,
      date: dateTime.toISOString(),
      duration, joinLink,
    });

    toast('Live class scheduled! Students notified ✅', 'success');

    // Clear form
    document.getElementById('lc-title').value = '';
    document.getElementById('lc-date').value  = '';
    document.getElementById('lc-time').value  = '';
    document.getElementById('lc-link').value  = '';
    document.getElementById('lc-desc').value  = '';

    loadTrainerLiveClasses();
  } catch (err) {
    toast(err.message, 'error');
  }
}

// Load live classes for trainer
async function loadTrainerLiveClasses() {
  try {
    const classes = await api('GET', '/liveclasses');
    const el      = document.getElementById('t-liveclasses-list');
    if (!el) return;

    if (!classes.length) {
      el.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📅</div>
          <div class="empty-state-text">No live classes scheduled yet</div>
        </div>`;
      return;
    }

    el.innerHTML = classes.map(cls => {
      const classDate = new Date(cls.date);
      const dateStr   = classDate.toLocaleDateString('en-IN', { weekday:'short', day:'numeric', month:'short', year:'numeric' });
      const timeStr   = classDate.toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit' });
      const isLive    = cls.status === 'live';
      const isDone    = cls.status === 'completed';
      const isCancelled = cls.status === 'cancelled';

      return `
        <div style="display:flex;align-items:center;gap:16px;padding:16px 0;border-bottom:1px solid var(--border);">
          <!-- Date Box -->
          <div style="width:56px;height:56px;border-radius:12px;background:${isLive ? 'var(--rose)' : isDone ? 'var(--surface-2)' : 'var(--accent-glow)'};display:flex;flex-direction:column;align-items:center;justify-content:center;flex-shrink:0;">
            <div style="font-family:'Syne',sans-serif;font-size:18px;font-weight:800;color:${isLive ? 'white' : isDone ? 'var(--muted)' : 'var(--accent)'};">${classDate.getDate()}</div>
            <div style="font-size:10px;font-weight:600;color:${isLive ? 'rgba(255,255,255,.8)' : 'var(--muted)'};">${classDate.toLocaleDateString('en-IN',{month:'short'}).toUpperCase()}</div>
          </div>

          <!-- Info -->
          <div style="flex:1;min-width:0;">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
              <div style="font-family:'Syne',sans-serif;font-size:15px;font-weight:700;color:var(--ink);">${cls.title}</div>
              ${isLive ? '<span style="background:var(--rose);color:white;padding:2px 8px;border-radius:100px;font-size:11px;font-weight:700;animation:pulse 1.5s infinite;">● LIVE</span>' : ''}
              ${isDone ? '<span class="badge badge-gray">Completed</span>' : ''}
              ${isCancelled ? '<span class="badge badge-rose">Cancelled</span>' : ''}
              ${!isLive && !isDone && !isCancelled ? '<span class="badge badge-purple">Upcoming</span>' : ''}
            </div>
            <div style="font-size:13px;color:var(--muted);margin-bottom:4px;">📅 ${dateStr} · ⏰ ${timeStr} · ⏱ ${cls.duration}</div>
            ${cls.courseId ? `<div style="font-size:12px;color:var(--accent);">${cls.courseId.emoji} ${cls.courseId.title}</div>` : ''}
            ${cls.description ? `<div style="font-size:12px;color:var(--muted);margin-top:4px;">${cls.description}</div>` : ''}
          </div>

          <!-- Actions -->
          <div style="display:flex;gap:8px;flex-shrink:0;">
            ${!isDone && !isCancelled ? `
              <a href="${cls.joinLink}" target="_blank" class="btn btn-accent btn-sm">
                ${isLive ? '🔴 Start Now' : '🔗 Join Link'}
              </a>
              <button class="btn btn-danger btn-sm" onclick="cancelLiveClass('${cls._id}')">Cancel</button>
            ` : ''}
            ${isDone ? `<span style="font-size:13px;color:var(--muted);">👥 ${cls.attendees?.length || 0} attended</span>` : ''}
          </div>
        </div>
      `;
    }).join('');

  } catch (err) {
    toast('Error loading live classes: ' + err.message, 'error');
  }
}

// Load live classes for student
async function loadStudentLiveClasses() {
  try {
    const classes = await api('GET', '/liveclasses');
    const el      = document.getElementById('s-liveclasses-list');
    if (!el) return;

    if (!classes.length) {
      el.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📅</div>
          <div class="empty-state-text">No live classes scheduled yet</div>
        </div>`;
      return;
    }

    // Split upcoming and past
    const upcoming = classes.filter(c => c.status !== 'completed' && c.status !== 'cancelled');
    const past     = classes.filter(c => c.status === 'completed');

    let html = '';

    if (upcoming.length) {
      html += `<div style="font-family:'Syne',sans-serif;font-size:16px;font-weight:700;color:var(--ink);margin-bottom:16px;">📅 Upcoming Classes</div>`;
      html += upcoming.map(cls => buildStudentClassCard(cls)).join('');
    }

    if (past.length) {
      html += `<div style="font-family:'Syne',sans-serif;font-size:16px;font-weight:700;color:var(--ink);margin:24px 0 16px;">✅ Past Classes</div>`;
      html += past.map(cls => buildStudentClassCard(cls, true)).join('');
    }

    el.innerHTML = html;

  } catch (err) {
    toast('Error loading live classes: ' + err.message, 'error');
  }
}
// Load live classes for admin
async function loadAdminLiveClasses() {
  try {
    const classes = await api('GET', '/liveclasses');
    const el = document.getElementById('a-liveclasses-list');
    if (!classes.length) {
      el.innerHTML = `<div class="empty-state"><div class="empty-state-icon">📅</div><div class="empty-state-text">No live classes yet</div></div>`;
      return;
    }
    el.innerHTML = classes.map(cls => {
      const d = new Date(cls.date);
      return `
        <div class="card" style="margin-bottom:12px;">
          <div style="display:flex;align-items:center;gap:16px;">
            <div style="flex:1;">
              <div style="font-family:'Syne',sans-serif;font-size:15px;font-weight:700;">${cls.title}</div>
              <div style="font-size:13px;color:var(--muted);">📅 ${d.toLocaleDateString()} · ⏰ ${d.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})} · ⏱ ${cls.duration}</div>
            </div>
            <span class="badge ${cls.status==='live'?'badge-rose':cls.status==='completed'?'badge-green':'badge-purple'}">${cls.status}</span>
          </div>
        </div>`;
    }).join('');
  } catch (err) {
    toast('Error loading live classes: ' + err.message, 'error');
  }
}

function buildStudentClassCard(cls, isPast = false) {
  const classDate = new Date(cls.date);
  const dateStr   = classDate.toLocaleDateString('en-IN', { weekday:'long', day:'numeric', month:'long', year:'numeric' });
  const timeStr   = classDate.toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit' });
  const isLive    = cls.status === 'live';

  return `
    <div style="background:var(--white);border:1px solid var(--border);border-radius:var(--radius-lg);padding:20px;margin-bottom:16px;${isLive ? 'border-color:var(--rose);box-shadow:0 0 0 3px rgba(244,63,94,.1);' : ''}">
      <div style="display:flex;align-items:flex-start;gap:16px;">

        <!-- Date box -->
        <div style="width:60px;height:60px;border-radius:12px;background:${isLive ? 'var(--rose)' : isPast ? 'var(--surface-2)' : 'var(--accent-glow)'};display:flex;flex-direction:column;align-items:center;justify-content:center;flex-shrink:0;">
          <div style="font-family:'Syne',sans-serif;font-size:20px;font-weight:800;color:${isLive ? 'white' : isPast ? 'var(--muted)' : 'var(--accent)'};">${classDate.getDate()}</div>
          <div style="font-size:10px;font-weight:600;color:${isLive ? 'rgba(255,255,255,.8)' : 'var(--muted)'};">${classDate.toLocaleDateString('en-IN',{month:'short'}).toUpperCase()}</div>
        </div>

        <!-- Info -->
        <div style="flex:1;">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;flex-wrap:wrap;">
            <div style="font-family:'Syne',sans-serif;font-size:16px;font-weight:800;color:var(--ink);">${cls.title}</div>
            ${isLive ? '<span style="background:var(--rose);color:white;padding:3px 10px;border-radius:100px;font-size:11px;font-weight:700;">● LIVE NOW</span>' : ''}
          </div>
          <div style="font-size:13px;color:var(--muted);margin-bottom:6px;">
            ⏰ ${dateStr} at ${timeStr} · ⏱ ${cls.duration}
          </div>
          ${cls.courseId ? `<div style="font-size:12px;color:var(--accent);margin-bottom:6px;">${cls.courseId.emoji} ${cls.courseId.title}</div>` : ''}
          <div style="display:flex;align-items:center;gap:8px;margin-top:4px;">
            <div class="avatar-sm" style="background:${cls.trainerId?.avatarColor||'#5b4cf5'};width:24px;height:24px;font-size:10px;">${cls.trainerId?.avatar||'TR'}</div>
            <span style="font-size:13px;color:var(--muted);">${cls.trainerId?.name||'Trainer'}</span>
          </div>
          ${cls.description ? `<div style="font-size:13px;color:var(--muted);margin-top:8px;line-height:1.5;">${cls.description}</div>` : ''}
        </div>

        <!-- Join Button -->
        ${!isPast ? `
          <a href="${cls.joinLink}" target="_blank"
            onclick="markAttendance('${cls._id}')"
            class="btn ${isLive ? 'btn-danger' : 'btn-accent'} btn-sm"
            style="flex-shrink:0;">
            ${isLive ? '🔴 Join Now' : '🔗 Join Class'}
          </a>
        ` : `<span style="font-size:12px;color:var(--muted);">Completed</span>`}
      </div>
    </div>
  `;
}

async function cancelLiveClass(id) {
  if (!confirm('Cancel this live class?')) return;
  try {
    await api('PATCH', '/liveclasses/' + id, { status: 'cancelled' });
    toast('Class cancelled', 'success');
    loadTrainerLiveClasses();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function markAttendance(classId) {
  try {
    await api('POST', `/liveclasses/${classId}/attend`);
  } catch (err) {
    console.error('Attendance error:', err);
  }
}

// ── LOGOUT ────────────────────────────────────────────
function logout() {
  clearAuth();
  window.location.href = 'index.html';
}
async function addModule() {
  const title = document.getElementById('mod-title').value.trim();
  if (!title) return toast('Module title is required', 'error');
  if (!currentManagingCourseId) return toast('No course selected', 'error');

  try {
    await api('POST', `/courses/${currentManagingCourseId}/modules`, { title });
    toast('Module added!', 'success');
    document.getElementById('mod-title').value = '';
    loadLessons(currentManagingCourseId);
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function addLessonToModule(courseId, moduleId) {
  const title    = document.getElementById(`l-title-${moduleId}`).value.trim();
  const duration = document.getElementById(`l-dur-${moduleId}`).value.trim();
  const vimeoUrl = document.getElementById(`l-vimeo-${moduleId}`).value.trim();

  if (!title) return toast('Lesson title is required', 'error');

  try {
    await api('POST', `/courses/${courseId}/modules/${moduleId}/lessons`, {
      title, duration, vimeoUrl,
    });
    toast('Lesson added!', 'success');
    loadLessons(courseId);
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function deleteModule(courseId, moduleId) {
  if (!confirm('Delete this module and all its lessons?')) return;
  try {
    await api('DELETE', `/courses/${courseId}/modules/${moduleId}`);
    toast('Module deleted', 'success');
    loadLessons(courseId);
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function deleteModuleLesson(courseId, moduleId, lessonId) {
  if (!confirm('Delete this lesson?')) return;
  try {
    await api('DELETE', `/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}`);
    toast('Lesson deleted', 'success');
    loadLessons(courseId);
  } catch (err) {
    toast(err.message, 'error');
  }
}
let requestingDeviceId = null;

function openRequestModal(deviceId, deviceName) {
  requestingDeviceId = deviceId;
  document.getElementById('req-device-name').textContent = `Requesting: ${deviceName}`;
  document.getElementById('req-reason-input').value = '';
  openModal('device-req-modal');
}

async function submitDeviceRequest() {
  const reason = document.getElementById('req-reason-input').value.trim();
  if (!reason) return toast('Please provide a reason', 'error');
  if (!requestingDeviceId) return toast('No device selected', 'error');

  try {
    await api('POST', '/devices/request', {
      deviceId: requestingDeviceId,
      reason,
    });
    toast('Device request submitted! Admin will review it.', 'success');
    closeModal('device-req-modal');
    loadStudentDevices();
  } catch (err) {
    toast(err.message, 'error');
  }
}
async function deleteDevice(id) {
  if (!confirm('Delete this device?')) return;
  try {
    await api('DELETE', '/devices/' + id);
    toast('Device deleted', 'success');
    loadAdminDevices();
  } catch (err) {
    toast(err.message, 'error');
  }
}
function handleModalOverlayClick(e, id) {
  if (e.target === e.currentTarget) closeModal(id);
}

// ── EVENTS ────────────────────────────────────────────
async function loadAdminEvents() {
  try {
   const events = await api('GET', '/events?all=true');
    const el = document.getElementById('a-events-list');
    if (!events.length) {
      el.innerHTML = `<div class="empty-state"><div class="empty-state-icon">🎯</div><div class="empty-state-text">No events yet. Add your first event above!</div></div>`;
      return;
    }
    el.innerHTML = events.map(e => `
      <div class="card" style="margin-bottom:12px;">
        <div style="display:flex;align-items:center;gap:16px;">
          <div style="width:56px;height:56px;border-radius:12px;background:${e.bgColor};display:flex;align-items:center;justify-content:center;font-size:28px;flex-shrink:0;">${e.emoji}</div>
          <div style="flex:1;">
            <div style="font-family:'Syne',sans-serif;font-size:15px;font-weight:700;color:var(--ink);">${e.title}</div>
            <div style="font-size:12px;color:var(--muted);">${e.type} · ${e.date} · ${e.mode}${e.location ? ' | ' + e.location : ''}</div>
            <div style="font-size:12px;color:var(--muted);">⭐ ${e.rating} (${e.reviews}) · ${e.registered}</div>
          </div>
          <div style="display:flex;gap:8px;">
            <button class="btn btn-ghost btn-sm" onclick="toggleEvent('${e.id}', ${!e.isActive})">${e.isActive ? '🟢 Active' : '🔴 Hidden'}</button>
            <button class="btn btn-danger btn-sm" onclick="deleteEvent('${e.id}')">Delete</button>
          </div>
        </div>
      </div>
    `).join('');
  } catch (err) {
    toast('Error loading events: ' + err.message, 'error');
  }
}

async function addEvent() {
  const title = document.getElementById('ev-title').value.trim();
  if (!title) return toast('Title is required', 'error');

  try {
    await api('POST', '/events', {
      title,
      type:       document.getElementById('ev-type').value,
      image:      document.getElementById('ev-image').value || '',
      bgColor:    document.getElementById('ev-bgcolor').value || '#0d1117',
      date:       document.getElementById('ev-date').value,
      mode:       document.getElementById('ev-mode').value,
      location:   document.getElementById('ev-location').value,
      rating:     parseFloat(document.getElementById('ev-rating').value) || 5.0,
      reviews:    parseInt(document.getElementById('ev-reviews').value) || 0,
      registered: document.getElementById('ev-registered').value,
      desc:       document.getElementById('ev-desc').value,
      features:   document.getElementById('ev-features').value,
      link:       document.getElementById('ev-link').value,
    });

    toast('Event added! ✅', 'success');

    ['ev-title','ev-image','ev-bgcolor','ev-date','ev-location',
     'ev-registered','ev-rating','ev-reviews','ev-link','ev-desc','ev-features']
    .forEach(id => document.getElementById(id).value = '');

    loadAdminEvents();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function deleteEvent(id) {
  if (!confirm('Delete this event?')) return;
  try {
    await api('DELETE', '/events/' + id);
    toast('Event deleted', 'success');
    loadAdminEvents();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function toggleEvent(id, isActive) {
  try {
    await api('PATCH', '/events/' + id, { isActive });
    toast(isActive ? 'Event is now visible' : 'Event hidden', 'success');
    loadAdminEvents();
  } catch (err) {
    toast(err.message, 'error');
  }
}

// ── HOURLY ACTIVITY CHART ─────────────────────────────
let hourlyChartInstance = null;

async function loadHourlyActivity() {
  try {
    const data = await api('GET', '/activity/today');

    // Update meta
    document.getElementById('s-most-active').textContent = data.mostActive;
    document.getElementById('s-total-time').textContent  = data.totalTime;

    // Labels — 12AM to 11PM
    const labels = [];
    for (let i = 0; i < 24; i++) {
      if (i === 0)       labels.push('12AM');
      else if (i < 12)   labels.push(i + 'AM');
      else if (i === 12) labels.push('12PM');
      else               labels.push((i - 12) + 'PM');
    }

    // Show only every 3rd label
    const displayLabels = labels.map((l, i) => i % 3 === 0 ? l : '');

    const canvas = document.getElementById('hourly-chart');
    if (!canvas) return;

    // Destroy existing chart
    if (hourlyChartInstance) {
      hourlyChartInstance.destroy();
      hourlyChartInstance = null;
    }

    hourlyChartInstance = new Chart(canvas, {
      type: 'line',
      data: {
        labels: displayLabels,
        datasets: [{
          data:            data.hours,
          borderColor:     '#2196f3',
          backgroundColor: 'rgba(33,150,243,.08)',
          borderWidth:     2,
          pointRadius:     3,
          pointBackgroundColor: '#2196f3',
          pointBorderColor:     'white',
          pointBorderWidth:     1.5,
          tension:         0.4,
          fill:            true,
        }]
      },
      options: {
        responsive:          true,
        maintainAspectRatio: true,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              title: (items) => labels[items[0].dataIndex],
              label: (item)  => `${item.raw} actions`,
            }
          }
        },
        scales: {
          x: {
            grid:  { display: false },
            ticks: { font: { size: 9 }, color: '#94a3b8' },
          },
          y: {
            beginAtZero: true,
            grid:  { color: 'rgba(0,0,0,.04)' },
            ticks: {
              font:      { size: 9 },
              color:     '#94a3b8',
              stepSize:  1,
              precision: 0,
            },
          }
        }
      }
    });

  } catch (err) {
    console.error('Activity chart error:', err);
  }
}

// ══════════════════════════════════════════════════════
//  STUDENT PROFILE
// ══════════════════════════════════════════════════════

function toggleProfileDropdown() {
  const dd = document.getElementById('nav-dropdown');
  dd.style.display = dd.style.display === 'none' ? 'block' : 'none';
}

// Close dropdown when clicking outside
document.addEventListener('click', (e) => {
  const wrap = document.getElementById('nav-profile-wrap');
  if (wrap && !wrap.contains(e.target)) {
    const dd = document.getElementById('nav-dropdown');
    if (dd) dd.style.display = 'none';
  }
});

function showStudentProfile() {
  showTab('s-profile');
  loadStudentProfile();
}

async function loadStudentProfile() {
  const user = getUser();

  // Fill nav avatar
  const navAv = document.getElementById('nav-av');
  if (navAv) {
    navAv.textContent = user.name.slice(0,2).toUpperCase();
    navAv.style.background = user.avatarColor || '#2196f3';
  }
  document.getElementById('dd-name').textContent = user.name;
  document.getElementById('dd-role').textContent = user.role.charAt(0) + user.role.slice(1).toLowerCase();

  // Fill form
  document.getElementById('sp-name').value  = user.name || '';
  document.getElementById('sp-email').value = user.email || '';
  document.getElementById('sp-phone').value = user.phone || '';
  document.getElementById('sp-grade').value = user.grade || '';
  document.getElementById('sp-school').value = user.school || '';
  document.getElementById('sp-dob').value   = user.dateOfBirth || '';
  document.getElementById('sp-display-name').textContent = user.name;
  document.getElementById('sp-display-email').textContent = user.email;
  document.getElementById('sp-photo').textContent = user.name.slice(0,2).toUpperCase();
  document.getElementById('sp-photo').style.background = user.avatarColor || '#2196f3';

  // Stats
  try {
    const enrollments = await api('GET', '/admin/my-enrollments');
    const completed = enrollments.filter(e => e.status === 'completed');
    document.getElementById('spp-enrolled').textContent  = enrollments.length;
    document.getElementById('spp-completed').textContent = completed.length;
    document.getElementById('spp-certs').textContent     = completed.length;
  } catch {}
}

async function saveStudentProfile() {
  const name     = document.getElementById('sp-name').value.trim();
  const phone    = document.getElementById('sp-phone').value.trim();
  const grade    = document.getElementById('sp-grade').value.trim();
  const school   = document.getElementById('sp-school').value.trim();
  const dob      = document.getElementById('sp-dob').value;
  const newPass  = document.getElementById('sp-newpass').value;
  const confPass = document.getElementById('sp-confpass').value;

  if (!name) return toast('Name is required', 'error');
  if (newPass && newPass !== confPass) return toast('Passwords do not match', 'error');
  if (newPass && newPass.length < 8) return toast('Password must be at least 8 characters', 'error');

  try {
    const body = { name, phone, grade, school, dateOfBirth: dob };
    if (newPass) body.newPassword = newPass;

    await api('PATCH', '/admin/profile', body);

    // Update localStorage
    const user = getUser();
    Object.assign(user, { name, phone, grade, school });
    localStorage.setItem('user', JSON.stringify(user));

    // Update nav
    document.getElementById('nav-username').textContent = name.split(' ')[0];
    document.getElementById('nav-av').textContent = name.slice(0,2).toUpperCase();
    document.getElementById('dd-name').textContent = name;
    document.getElementById('sp-display-name').textContent = name;
    document.getElementById('sp-photo').textContent = name.slice(0,2).toUpperCase();

    // Clear password fields
    document.getElementById('sp-newpass').value  = '';
    document.getElementById('sp-confpass').value = '';

    toast('Profile saved! ✅', 'success');
  } catch (err) {
    toast(err.message, 'error');
  }
}

function previewStudentPhoto(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    const photo = document.getElementById('sp-photo');
    photo.innerHTML = `<img src="${e.target.result}" style="width:100%;height:100%;object-fit:cover;">`;
  };
  reader.readAsDataURL(file);
}