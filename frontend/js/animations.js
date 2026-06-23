// ── LENIS SMOOTH SCROLL ───────────────────────────────
if (typeof Lenis !== 'undefined') {
  const lenis = new Lenis({
    duration: 1.2,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  });
  function raf(time) { lenis.raf(time); requestAnimationFrame(raf); }
  requestAnimationFrame(raf);
  lenis.on('scroll', () => { if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.update(); });
}

document.addEventListener('DOMContentLoaded', () => {
  function initAnimations() {
    if (typeof gsap === 'undefined') { setTimeout(initAnimations, 100); return; }
    gsap.registerPlugin(ScrollTrigger);

  // ── PAGE LOAD ─────────────────────────────────────
  gsap.from('nav',  { y: -80, opacity: 0, duration: 0.8, ease: 'power3.out', clearProps: 'all' });

  // ── HERO ─────────────────────────────────────────
  if (document.querySelector('.hero-content')) {
    gsap.timeline({ delay: 0.2 })
      .from('.hero-badge',  { y: 40, opacity: 0, duration: 0.7, ease: 'back.out(1.7)', clearProps: 'all' })
      .from('.hero-title',  { y: 80, opacity: 0, duration: 0.9, ease: 'power4.out',    clearProps: 'all' }, '-=0.3')
      .from('.hero-sub',    { y: 40, opacity: 0, duration: 0.7, ease: 'power3.out',    clearProps: 'all' }, '-=0.4')
      .from('.hero-btns',   { y: 30, opacity: 0, duration: 0.6, ease: 'power2.out',    clearProps: 'all' }, '-=0.3')
      .from('.hero-stats',  { y: 30, opacity: 0, duration: 0.6, ease: 'power2.out',    clearProps: 'all' }, '-=0.2');
  }

  // ── HELPER ───────────────────────────────────────
  function reveal(trigger, targets, vars) {
    const els = gsap.utils.toArray(targets);
    if (!els.length) return;
    gsap.from(els, {
      scrollTrigger: {
        trigger: trigger,
        start: 'top 82%',
        toggleActions: 'play none none reverse',
      },
      ...vars,
      clearProps: 'all',
      onComplete() {
        els.forEach(el => {
          el.style.opacity = '';
          el.style.transform = '';
        });
      }
    });
  }

  // ── MARQUEE ───────────────────────────────────────
  reveal('.marquee-section', '.marquee-section', {
    opacity: 0, y: 30, duration: 0.8, ease: 'power2.out'
  });

  // ── FEATURES ─────────────────────────────────────
  reveal('.features-grid', '.section-eyebrow', {
    x: -30, opacity: 0, duration: 0.6, ease: 'power2.out'
  });
  reveal('.features-grid', '.section-h2', {
    y: 40, opacity: 0, duration: 0.7, ease: 'power3.out', delay: 0.1
  });
  reveal('.features-grid', '.feature-card', {
    y: 60, opacity: 0, duration: 0.6, stagger: 0.1, ease: 'power3.out'
  });

  // ── HOW IT WORKS ──────────────────────────────────
  reveal('#how-it-works', '#how-it-works .section-h2', {
    y: 40, opacity: 0, duration: 0.7, ease: 'power3.out'
  });

  // ── COURSES ───────────────────────────────────────
  reveal('#courses', '#courses .section-h2', {
    y: 40, opacity: 0, duration: 0.7, ease: 'power3.out'
  });

  const coursesGrid = document.getElementById('courses-grid');
  if (coursesGrid) {
    new MutationObserver((_, obs) => {
      const cards = coursesGrid.querySelectorAll('.course-card-new');
      if (!cards.length) return;
      obs.disconnect();
      cards.forEach(c => c.style.opacity = '1');
      gsap.from(cards, {
        scrollTrigger: { trigger: coursesGrid, start: 'top 85%' },
        y: 60, opacity: 0, duration: 0.5, stagger: 0.08,
        ease: 'power2.out', clearProps: 'all',
      });
    }).observe(coursesGrid, { childList: true });

    setTimeout(() => {
      coursesGrid.querySelectorAll('.course-card-new').forEach(c => {
        c.style.opacity = '';
        c.style.transform = '';
      });
    }, 4000);
  }

  // ── MENTORS ───────────────────────────────────────
  reveal('#mentors', '#mentors .section-h2', {
    y: 40, opacity: 0, duration: 0.7, ease: 'power3.out'
  });

  const mentorsScene = document.getElementById('mentor-3d-scene');
  if (mentorsScene) {
    new MutationObserver((_, obs) => {
      const cards = mentorsScene.querySelectorAll('.mentor-3d-card');
      if (!cards.length) return;
      obs.disconnect();
      gsap.from(cards, {
        scrollTrigger: { trigger: mentorsScene, start: 'top 85%' },
        x: 100, opacity: 0, duration: 0.6, stagger: 0.1,
        ease: 'back.out(1.4)', clearProps: 'all',
      });
    }).observe(mentorsScene, { childList: true });

    setTimeout(() => {
      const cards = mentorsScene.querySelectorAll('.mentor-3d-card');
      cards.forEach(c => { c.style.opacity = '1'; c.style.transform = ''; });
    }, 3000);
  }

  // ── REVIEWS ───────────────────────────────────────
  reveal('#reviews-carousel', '.review-card-new', {
    y: 50, opacity: 0, duration: 0.5, stagger: 0.08, ease: 'power2.out'
  });

  // ── PRICING ───────────────────────────────────────
  reveal('.pricing-grid', '.pricing-card-new', {
    y: 60, opacity: 0, duration: 0.6, stagger: 0.15, ease: 'power3.out'
  });

  const featured = document.querySelector('.pricing-card-new.featured');
  if (featured) {
    gsap.from(featured, {
      scrollTrigger: { trigger: '.pricing-grid', start: 'top 82%' },
      scale: 0.9, duration: 0.8, ease: 'back.out(2)', clearProps: 'all'
    });
  }

  // ── CTA ───────────────────────────────────────────
  if (document.querySelector('.cta-section')) {
    gsap.timeline({
      scrollTrigger: { trigger: '.cta-section', start: 'top 80%' }
    })
    .from('.cta-title', { y: 50, opacity: 0, duration: 0.8, ease: 'power3.out', clearProps: 'all' })
    .from('.cta-sub',   { y: 30, opacity: 0, duration: 0.7, ease: 'power2.out', clearProps: 'all' }, '-=0.4');
  }

  // ── IOT CONTACT ───────────────────────────────────
  if (document.getElementById('pcb-board')) {
    gsap.from('#pcb-board', {
      scrollTrigger: { trigger: '#iot-contact', start: 'top 70%' },
      y: 80, opacity: 0, duration: 1, ease: 'power3.out', clearProps: 'all'
    });
  }

  // ── FOOTER ───────────────────────────────────────
  if (document.querySelector('.footer-new')) {
    gsap.from('.footer-grid > div', {
      scrollTrigger: { trigger: '.footer-new', start: 'top 90%' },
      y: 40, opacity: 0, duration: 0.6, stagger: 0.1,
      ease: 'power2.out', clearProps: 'all'
    });
  }

  // ── DASHBOARD ─────────────────────────────────────
  if (document.querySelector('.stat-card')) {
    gsap.from('.stat-card', {
      y: 40, opacity: 0, duration: 0.5,
      stagger: 0.1, ease: 'power2.out',
      delay: 0.3, clearProps: 'all'
    });
  }
  if (document.querySelector('.card')) {
    gsap.from('.card', {
      y: 30, opacity: 0, duration: 0.5,
      stagger: 0.08, ease: 'power2.out',
      delay: 0.5, clearProps: 'all'
    });
  }

  // ── SAFETY NET ────────────────────────────────────
  setTimeout(() => {
    document.querySelectorAll(
      '.course-card-new,.mentor-3d-card,.feature-card,.pricing-card-new,.hiw-step,.stat-card,.card,.review-card-new'
    ).forEach(el => {
      el.style.opacity    = '';
      el.style.transform  = '';
      el.style.visibility = 'visible';
    });
  }, 5000);

  // ── NUMBER COUNTER ────────────────────────────────
  function animateCounter(el, target, suffix) {
    let current = 0;
    const step = target / (1800 / 16);
    const iv = setInterval(() => {
      current = Math.min(current + step, target);
      el.textContent = Math.round(current) + suffix;
      if (current >= target) clearInterval(iv);
    }, 16);
  }

  const statStudents = document.getElementById('stat-students');
  const statCourses  = document.getElementById('stat-courses');
  if (statStudents || statCourses) {
    ScrollTrigger.create({
      trigger: statStudents || statCourses,
      start: 'top 90%',
      once: true,
      onEnter: () => {
        if (statStudents) {
          const val = parseInt(statStudents.textContent) || 500;
          animateCounter(statStudents, val, '+');
        }
        if (statCourses) {
          const val = parseInt(statCourses.textContent) || 18;
          animateCounter(statCourses, val, '+');
        }
      }
    });
  }

  document.querySelectorAll('.hero-stat-num').forEach(el => {
    ScrollTrigger.create({
      trigger: el,
      start: 'top 95%',
      once: true,
      onEnter: () => {
        const raw    = el.textContent.trim();
        const num    = parseInt(raw.replace(/\D/g, ''));
        const suffix = raw.replace(/[0-9]/g, '');
        if (num) animateCounter(el, num, suffix);
      }
    });
  });

  }
  setTimeout(initAnimations, 100);
});