let currentCourse     = null;
let currentEnrollment = null;
let activeLessonIndex = -1;
let activeModuleIndex = -1;
let selectedRating    = 0;

document.addEventListener('DOMContentLoaded', async () => {
  updateNavCourse();
  const params   = new URLSearchParams(window.location.search);
  const courseId = params.get('id');
  if (!courseId) return window.location.href = 'index.html';
  await loadCourse(courseId);
});

function updateNavCourse() {
  const user     = getUser();
  const navGuest = document.getElementById('nav-guest');
  const navUser  = document.getElementById('nav-user');
  if (!navGuest || !navUser) return;
  if (user) {
    navGuest.style.display = 'none';
    navUser.style.display  = 'flex';
    const el = document.getElementById('nav-username');
    if (el) el.textContent = 'Hi, ' + user.name.split(' ')[0];
  } else {
    navGuest.style.display = 'flex';
    navUser.style.display  = 'none';
  }
}

// ── LOAD COURSE ───────────────────────────────────────
async function loadCourse(courseId) {
  try {
    // Log dashboard open
api('POST', '/activity/log', { action: 'course_opened', meta: courseId }).catch(() => {});
    currentCourse = await apiFetch('GET', '/courses/' + courseId);

    const user = getUser();
     if (user?.role === 'STUDENT' || user?.role === 'student') {
      try {
        const enrollments = await apiFetch('GET', '/admin/my-enrollments');
        currentEnrollment = enrollments.find(e => {
          const id = e.courseId?._id || e.courseId?.id || e.courseId;
          return id === courseId || id?.toString() === courseId;
        }) || null;
      } catch { currentEnrollment = null; }
    }

    document.getElementById('page-loading').style.display = 'none';
    document.getElementById('course-wrap').style.display  = 'grid';
    document.title = currentCourse.title + ' — InnovateLab';

    renderTitleRow();
    renderSidebar();
    renderOverview();
    renderFaq();
    loadDiscussions();
    loadReviews();

    // Auto-play first lesson if enrolled
    if (currentEnrollment) {
      const allLessons = getAllLessons();
      if (allLessons.length > 0) {
        const resumeAt = currentEnrollment.lessonsCompleted || 0;
        const idx = resumeAt < allLessons.length ? resumeAt : 0;
        setTimeout(() => playLessonByIndex(idx), 400);
      }
    }

  } catch (err) {
    document.getElementById('page-loading').innerHTML = `
      <div style="text-align:center;">
        <div style="font-size:48px;margin-bottom:12px;">⚠️</div>
        <div style="font-size:18px;color:var(--ink);">Course not found</div>
        <a href="index.html" style="color:var(--accent);margin-top:12px;display:inline-block;">← Back to home</a>
      </div>`;
  }
}

// ── TITLE ROW ─────────────────────────────────────────
function renderTitleRow() {
  const c = currentCourse;
  const t = c.trainerId;
  document.getElementById('course-main-title').textContent = c.title;
  document.getElementById('trainer-name-row').textContent  = '👨‍🏫 ' + (t?.name || 'Trainer');
  document.getElementById('course-tag-row').textContent    = '📚 ' + c.tag;
}

// ── SIDEBAR ───────────────────────────────────────────
function renderSidebar() {
  const c = currentCourse;
  const sidebarEl = document.getElementById('modules-list');
  const subEl     = document.getElementById('sidebar-sub');

  const modules = c.courseModules?.length
    ? c.courseModules
    : [{ title: 'Course Lessons', lessons: c.lessons || [] }];

  const totalLessons = modules.reduce((a, m) => a + (m.lessons?.length || 0), 0);
  subEl.textContent = `Lecture (${totalLessons}) Total`;

  if (!currentEnrollment) {
    sidebarEl.innerHTML = `
      <div class="locked-overlay">
        <div class="locked-big">🔒</div>
        <div class="locked-title">${c.title}</div>
        <div class="locked-price">₹${c.price || 999}</div>
        <div class="locked-note">One-time · Lifetime access</div>
        <div class="locked-features">
          <div class="locked-feature">${totalLessons} video lessons</div>
          <div class="locked-feature">Lifetime access</div>
          <div class="locked-feature">Certificate on completion</div>
          <div class="locked-feature">Device lending access</div>
        </div>
        ${getUser()
          ? `<button class="btn btn-accent" style="width:100%;padding:14px;" onclick="startPayment()">Pay & Enroll — ₹${c.price || 999}</button>
             <div style="text-align:center;font-size:11px;color:var(--muted);margin-top:8px;">🔒 Secured by Razorpay</div>`
          : `<button class="btn btn-accent" style="width:100%;padding:14px;" onclick="openLoginModal()">Login to Enroll</button>`
        }
      </div>`;
    return;
  }

  const done = currentEnrollment?.lessonsCompleted || 0;

  // Build a flat index counter using a closure
  let globalIdx = 0;

  sidebarEl.innerHTML = modules.map((mod, mi) => {
    const lessonsHtml = (mod.lessons || []).map((l) => {
      const idx    = globalIdx;
      globalIdx++;
      const isDone = idx < done;
      const isAct  = idx === activeLessonIndex;

      return `
        <div class="module-lesson-item ${isAct ? 'active' : ''}"
             onclick="handleLessonClick(${idx})">
          <div class="lesson-check-circle ${isDone ? 'done' : isAct ? 'active' : ''}">
            ${isDone ? '✓' : ''}
          </div>
          <div class="lesson-item-title">${l.title}</div>
          <div class="lesson-item-dur">${l.duration || '10 min'}</div>
        </div>`;
    }).join('');

    const modLessons = mod.lessons?.length || 0;
    const isOpen     = mi === 0 || (mod.lessons || []).some((_, li) => {
      // Keep module open if active lesson is in it
      const startIdx = modules.slice(0, mi).reduce((a, m) => a + (m.lessons?.length || 0), 0);
      return activeLessonIndex >= startIdx && activeLessonIndex < startIdx + modLessons;
    });

    return `
      <div class="module-item ${isOpen ? 'open' : ''}" id="module-${mi}">
        <div class="module-header" onclick="toggleModule(${mi})">
          <div>
            <div class="module-title">Module ${mi + 1}</div>
            <div class="module-sub">${mod.title}</div>
          </div>
          <div class="module-meta">
            <span>📹 ${modLessons} Lecture</span>
            <span class="module-chevron">▼</span>
          </div>
        </div>
        <div class="module-lessons">${lessonsHtml}</div>
      </div>`;
  }).join('');
}

function toggleModule(index) {
  const el = document.getElementById('module-' + index);
  el.classList.toggle('open');
}

// ── GET ALL LESSONS FLAT ──────────────────────────────
function getAllLessons() {
  const c = currentCourse;
  if (c.courseModules?.length) {
    return c.courseModules.flatMap(m => m.lessons || []);
  }
  return c.lessons || [];
}
 
// ── PLAY LESSON ───────────────────────────────────────
function playLessonByIndex(index) {
  if (!currentEnrollment) return openLoginModal();
  const lessons = getAllLessons();
  if (!lessons[index]) {
    toast('Lesson not found', 'error');
    return;
  }

  // Set active index FIRST before anything else
  activeLessonIndex = index;
  const lesson = lessons[index];
  // Log activity
api('POST', '/activity/log', { action: 'lesson_played', meta: lesson.title }).catch(() => {});
  console.log('Playing lesson index:', index, '| Title:', lesson.title);

  // Update placeholder title
  const vpTitle = document.getElementById('vp-title');
  if (vpTitle) vpTitle.textContent = lesson.title;

  // Embed video
  const box = document.getElementById('video-box');
  if (lesson.vimeoUrl) {
    const vimeoId = extractVimeoId(lesson.vimeoUrl);
    if (vimeoId) {
      box.innerHTML = `
        <iframe 
          src="https://player.vimeo.com/video/${vimeoId}?autoplay=1&title=0&byline=0&portrait=0"
          allow="autoplay; fullscreen; picture-in-picture" 
          allowfullscreen>
        </iframe>`;
    } else {
      box.innerHTML = `
        <div class="video-placeholder">
          <div class="video-placeholder-icon">⚠️</div>
          <div class="video-placeholder-title">Invalid video URL</div>
        </div>`;
    }
  } else {
    box.innerHTML = `
      <div class="video-placeholder">
        <div class="video-placeholder-icon">🎬</div>
        <div class="video-placeholder-title">${lesson.title}</div>
        <div class="video-placeholder-sub">Video coming soon</div>
      </div>`;
  }

  // Update nav bar
  // Update nav bar
const navBar   = document.getElementById('lesson-nav-bar');
const navTitle = document.getElementById('lesson-nav-title');
const markBtn  = document.getElementById('mark-complete-btn');
if (navBar) {
  navBar.style.display = 'flex';
  navTitle.textContent = `Lesson ${index + 1} of ${lessons.length}`;
}
if (markBtn) {
  const done = currentEnrollment?.lessonsCompleted || 0;
  markBtn.style.display    = 'inline-block';
  markBtn.disabled         = index < done;
  markBtn.textContent      = index < done ? '✓ Completed' : '✓ Mark as Complete';
  markBtn.style.background = index < done ? '#22c55e' : '#f0fdf4';
  markBtn.style.color      = index < done ? 'white' : '#15803d';
  markBtn.style.borderColor= index < done ? '#22c55e' : '#22c55e';
}

  // Re-render sidebar AFTER activeLessonIndex is set
  renderSidebar();

  // Scroll to video
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
async function markComplete(lessonNum) {
  if (!currentEnrollment) return;
  try {
    const lessons = getAllLessons();
    const totalLessons = lessons.length || 1;
    const progressValue = Math.min(Math.round((lessonNum / totalLessons) * 100), 100);

   const updated = await apiFetch('PATCH',
  `/courses/${(currentCourse._id || currentCourse.id)}/progress`,
  { progress: progressValue, lessonsCompleted: lessonNum }
);
   currentEnrollment.lessonsCompleted = lessonNum;
    currentEnrollment.progress         = updated.progress;
    currentEnrollment.status           = updated.status;
    if (updated.status === 'completed') toast('🎉 Course completed! Certificate earned!', 'success');
  } catch (err) { console.error('Progress error:', err.message); }
}

// ── OVERVIEW TAB ──────────────────────────────────────
function renderOverview() {
  const c = currentCourse;
  document.getElementById('overview-desc').textContent = c.description || 'A comprehensive course covering all essential topics with hands-on projects.';

  const outcomes = c.syllabus?.length
    ? c.syllabus
    : (getAllLessons().map(l => l.title).slice(0, 8) || ['Core concepts', 'Hands-on projects']);

  document.getElementById('outcomes-grid').innerHTML = outcomes.map(o =>
    `<div class="outcome-item">${o}</div>`
  ).join('');
}

// ── FAQ TAB ───────────────────────────────────────────
function renderFaq() {
  const faqs = currentCourse.faqs?.length ? currentCourse.faqs : [
    { question: 'Who is this course for?', answer: 'This course is for anyone interested in learning the subject. No prior experience is required.' },
    { question: 'What will I learn?', answer: 'You will learn all the core concepts through hands-on projects and real-world examples.' },
    { question: 'Do I get a certificate?', answer: 'Yes! Upon completing the course, you will receive an InnovateLab certificate of completion.' },
    { question: 'How long do I have access?', answer: 'You get lifetime access to all course materials after enrollment.' },
  ];

  document.getElementById('faq-list').innerHTML = faqs.map((f, i) => `
    <div class="faq-item" id="faq-${i}">
      <div class="faq-question" onclick="toggleFaq(${i})">
        <span>${String(i+1).padStart(2,'0')}. ${f.question}</span>
        <div class="faq-toggle">+</div>
      </div>
      <div class="faq-answer">${f.answer}</div>
    </div>
  `).join('');

  // Open first by default
  toggleFaq(0);
}

function toggleFaq(index) {
  document.querySelectorAll('.faq-item').forEach((el, i) => {
    if (i === index) el.classList.toggle('open');
    else el.classList.remove('open');
  });
}

// ── DISCUSSION TAB ────────────────────────────────────
async function loadDiscussions() {
  try {
    const discussions = await apiFetch('GET', '/discussions/' + (currentCourse._id || currentCourse.id));
    const el = document.getElementById('discussion-list');

    if (!discussions.length) {
      el.innerHTML = `<div class="empty-state"><div class="empty-state-icon">💬</div><div class="empty-state-text">No discussions yet. Be the first to start!</div></div>`;
      return;
    }

    el.innerHTML = discussions.map(d => {
      const timeAgo = getTimeAgo(new Date(d.createdAt));
      return `
        <div class="discussion-item">
          <div class="disc-avatar" style="background:${d.userId?.avatarColor||'#5b4cf5'}">${d.userId?.avatar||'?'}</div>
          <div class="disc-content">
            <div class="disc-name">${d.userId?.name||'Student'}</div>
            <div class="disc-meta">${d.userId?.role||'Student'} · ${timeAgo}</div>
            <div class="disc-text">${d.message}</div>
          </div>
        </div>`;
    }).join('');
  } catch (err) {
    document.getElementById('discussion-list').innerHTML = `<div class="empty-state"><div class="empty-state-icon">💬</div><div class="empty-state-text">Could not load discussions</div></div>`;
  }
}

function openWriteModal() {
  if (!getUser()) return openLoginModal();
  openModal('write-modal');
}

async function submitDiscussion() {
  const message = document.getElementById('disc-message').value.trim();
  if (!message) return toast('Please write a message', 'error');
  try {
    await apiFetch('POST', '/discussions/' + (currentCourse._id || currentCourse.id), { message });
    document.getElementById('disc-message').value = '';
    closeModal('write-modal');
    toast('Message posted!', 'success');
    loadDiscussions();
  } catch (err) { toast(err.message, 'error'); }
}

// ── REVIEWS TAB ───────────────────────────────────────
async function loadReviews() {
  try {
    const data = await apiFetch('GET', '/reviews/' + (currentCourse._id || currentCourse.id));

    // Average
    document.getElementById('avg-rating').textContent = data.avg || '0';
    document.getElementById('avg-stars').textContent  = '★'.repeat(Math.round(data.avg)) + '☆'.repeat(5 - Math.round(data.avg));

    // Star bars
    document.getElementById('star-bars').innerHTML = data.breakdown.map(b => `
      <div class="star-row">
        <span class="star-row-stars">${'★'.repeat(b.star)}${'☆'.repeat(5-b.star)}</span>
        <div class="star-bar-track"><div class="star-bar-fill" style="width:${b.pct}%"></div></div>
        <span class="star-pct">${b.pct}%</span>
      </div>
    `).join('');

    // Reviews list
    const listEl = document.getElementById('reviews-list');
    if (!data.reviews.length) {
      listEl.innerHTML = `<div class="empty-state"><div class="empty-state-icon">⭐</div><div class="empty-state-text">No reviews yet</div></div>`;
    } else {
      listEl.innerHTML = data.reviews.map(r => `
        <div class="review-item">
          <div class="review-header">
            <div class="review-avatar" style="background:${r.userId?.avatarColor||'#5b4cf5'}">${r.userId?.avatar||'?'}</div>
            <div>
              <div class="review-name">${r.userId?.name||'Student'}</div>
              <div class="review-stars">${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</div>
            </div>
          </div>
          <div class="review-text">${r.comment}</div>
        </div>
      `).join('');
    }

    // Hide review form if not enrolled
    if (!currentEnrollment) {
      document.getElementById('review-form').style.display = 'none';
    }
  } catch (err) {
    console.error('Reviews error:', err);
  }
}

function setRating(rating) {
  selectedRating = rating;
  document.querySelectorAll('.star-btn').forEach((btn, i) => {
    btn.classList.toggle('active', i < rating);
  });
}

async function submitReview() {
  if (!selectedRating) return toast('Please select a rating', 'error');
  if (!getUser()) return openLoginModal();
  const comment = document.getElementById('review-text').value.trim();
  try {
    await apiFetch('POST', '/reviews/' + (currentCourse._id || currentCourse.id), { rating: selectedRating, comment });
    toast('Review submitted! ⭐', 'success');
    document.getElementById('review-text').value = '';
    selectedRating = 0;
    document.querySelectorAll('.star-btn').forEach(b => b.classList.remove('active'));
    loadReviews();
  } catch (err) { toast(err.message, 'error'); }
}

// ── TAB SWITCH ────────────────────────────────────────
function switchCourseTab(name, el) {
  document.querySelectorAll('.tab-pane').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.course-tab').forEach(t => t.classList.remove('active'));
  document.getElementById('tab-' + name).classList.add('active');
  el.classList.add('active');
  if (name === 'discussion') loadDiscussions();
  if (name === 'reviews')    loadReviews();
}

// ── PAYMENT ───────────────────────────────────────────
async function startPayment() {
  try {
    const order = await apiFetch('POST', '/payment/create-order', { courseId: (currentCourse._id || currentCourse.id) });
    const options = {
      key: order.keyId, amount: order.amount, currency: order.currency,
      name: 'InnovateLab', description: order.courseName, order_id: order.orderId,
      theme: { color: '#5b4cf5' },
      prefill: { name: getUser()?.name||'', email: getUser()?.email||'', contact: '9999999999' },
      handler: async function(response) {
        try {
          await apiFetch('POST', '/payment/verify', {
            razorpay_order_id:   response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature:  response.razorpay_signature,
            courseId:            (currentCourse._id || currentCourse.id),
          });
          toast('Payment successful! Course unlocked 🎉', 'success');
          await loadCourse((currentCourse._id || currentCourse.id));
        } catch (err) { toast('Verification failed: ' + err.message, 'error'); }
      },
      modal: { ondismiss: () => toast('Payment cancelled', 'error') }
    };
    new window.Razorpay(options).open();
  } catch (err) { toast(err.message, 'error'); }
}

// ── MODALS ────────────────────────────────────────────
function openLoginModal() { document.getElementById('login-modal').classList.add('open'); }
function openModal(id)    { document.getElementById(id).classList.add('open'); }
function closeModal(id)   { document.getElementById(id).classList.remove('open'); }

async function handleLogin() {
  const email    = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  const errorEl  = document.getElementById('login-error');
  errorEl.classList.remove('visible');
  try {
    const res  = await fetch('https://innovatelab.onrender.com/api/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    closeModal('login-modal');
    updateNavCourse();
    toast('Welcome back!', 'success');
    await loadCourse((currentCourse._id || currentCourse.id));
  } catch (err) {
    errorEl.textContent = err.message;
    errorEl.classList.add('visible');
  }
}

// ── UTILS ─────────────────────────────────────────────
function extractVimeoId(url) {
  if (!url) return null;
  const match = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  return match ? match[1] : null;
}

function getTimeAgo(date) {
  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60)  return mins + ' min ago';
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)   return hrs + 'h ago';
  return Math.floor(hrs / 24) + 'd ago';
}

function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = 'index.html';
}

function toast(msg, type = 'default') {
  const container = document.getElementById('toast-container');
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  t.textContent = msg;
  container.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

async function apiFetch(method, path, body) {
  const headers = { 'Content-Type': 'application/json' };
  const token   = localStorage.getItem('token');
  if (token) headers['Authorization'] = 'Bearer ' + token;
  const res  = await fetch('https://innovatelab.onrender.com/api' + path, {
    method, headers, body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Error');
  return data;
}
function prevLesson() {
  console.log('Prev clicked. Current index:', activeLessonIndex);
  if (activeLessonIndex > 0) {
    playLessonByIndex(activeLessonIndex - 1);
  } else {
    toast('This is the first lesson!', 'default');
  }
}

function nextLesson() {
  const lessons = getAllLessons();
  console.log('Next clicked. Current index:', activeLessonIndex, 'Total:', lessons.length);
  if (activeLessonIndex < lessons.length - 1) {
    playLessonByIndex(activeLessonIndex + 1);
  } else {
    toast('🎉 You have completed all lessons!', 'success');
  }
}
function handleLessonClick(idx) {
  console.log('Sidebar lesson clicked:', idx);
  playLessonByIndex(idx);
}


// ── MARK LESSON COMPLETE ──────────────────────────────
async function markLessonComplete() {
  const btn = document.getElementById('mark-complete-btn');
  if (!btn || !currentEnrollment) return;

  const lessons  = getAllLessons();
  const lessonNum = activeLessonIndex + 1;
  const done     = currentEnrollment.lessonsCompleted || 0;

  // Already marked
  if (activeLessonIndex < done) {
    toast('Lesson already completed ✓', 'default');
    return;
  }

  btn.textContent = 'Saving...';
  btn.disabled    = true;

  try {
    const totalLessons  = lessons.length || 1;
    const progressValue = Math.min(Math.round((lessonNum / totalLessons) * 100), 100);

    const updated = await apiFetch('PATCH',
      `/courses/${currentCourse._id || currentCourse.id}/progress`,
      { progress: progressValue, lessonsCompleted: lessonNum }
    );

    currentEnrollment.lessonsCompleted = lessonNum;
    currentEnrollment.progress         = updated.progress;
    currentEnrollment.status           = updated.status;

    // Update button to done state
    btn.textContent         = '✓ Completed';
    btn.style.background    = '#22c55e';
    btn.style.color         = 'white';
    btn.style.borderColor   = '#22c55e';
    btn.disabled            = true;

    toast('Lesson marked complete! ✅', 'success');

    if (updated.status === 'completed') {
      toast('🎉 Course completed! Certificate earned!', 'success');
    }

    // Re-render sidebar to show checkmark
    renderSidebar();

    // Auto go to next lesson after 1.5s
    setTimeout(() => {
      if (activeLessonIndex < lessons.length - 1) {
        nextLesson();
      }
    }, 1500);

  } catch (err) {
    toast(err.message, 'error');
    btn.textContent = '✓ Mark as Complete';
    btn.disabled    = false;
  }
}