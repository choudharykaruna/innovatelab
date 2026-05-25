document.addEventListener('DOMContentLoaded', () => {

  // Check if GSAP is loaded
  if (typeof gsap === 'undefined') return;

  gsap.registerPlugin(ScrollTrigger);

  // ── IMPORTANT: Set all elements visible by default ──
  // This prevents elements staying hidden if animation fails
  gsap.set([
    '.feature-card',
    '.how-step-new',
    '.course-card-new',
    '.mentor-card-new',
    '.testimonial-card-new',
    '.review-card-new',
    '.pricing-card-new',
    '.hiw-step',
    '.stat-card',
    '.card',
  ], { opacity: 1, y: 0, x: 0, scale: 1 });

  // ── NAVBAR ───────────────────────────────────────────
  gsap.from('nav', {
    y: -80,
    opacity: 0,
    duration: 0.8,
    ease: 'power3.out',
    clearProps: 'all',
  });

  // ── HERO ─────────────────────────────────────────────
  if (document.querySelector('.hero-content')) {
    const tl = gsap.timeline({ delay: 0.2 });
    tl.from('.hero-badge',  { y: 30, opacity: 0, duration: 0.6, ease: 'back.out(1.7)', clearProps: 'all' })
      .from('.hero-title',  { y: 60, opacity: 0, duration: 0.8, ease: 'power3.out',    clearProps: 'all' }, '-=0.2')
      .from('.hero-sub',    { y: 40, opacity: 0, duration: 0.7, ease: 'power2.out',    clearProps: 'all' }, '-=0.4')
      .from('.hero-btns',   { y: 30, opacity: 0, duration: 0.6, ease: 'power2.out',    clearProps: 'all' }, '-=0.3')
      .from('.hero-stats',  { y: 30, opacity: 0, duration: 0.6, ease: 'power2.out',    clearProps: 'all' }, '-=0.2');
  }

  // ── HELPER: safe scroll animation ────────────────────
  function scrollAnim(targets, vars) {
    const els = gsap.utils.toArray(targets);
    if (!els.length) return;
    gsap.from(els, {
      ...vars,
      clearProps: 'all', // IMPORTANT: resets properties after animation
      onComplete: function() {
        // Make sure elements are fully visible after animation
        els.forEach(el => {
          el.style.opacity  = '';
          el.style.transform = '';
          el.style.visibility = '';
        });
      }
    });
  }

  // ── SECTION EYEBROWS ─────────────────────────────────
  gsap.utils.toArray('.section-eyebrow').forEach(el => {
    scrollAnim(el, {
      scrollTrigger: { trigger: el, start: 'top 90%' },
      x: -30, opacity: 0, duration: 0.6, ease: 'power2.out',
    });
  });

  // ── SECTION TITLES ────────────────────────────────────
  gsap.utils.toArray('.section-h2').forEach(el => {
    scrollAnim(el, {
      scrollTrigger: { trigger: el, start: 'top 90%' },
      y: 40, opacity: 0, duration: 0.7, ease: 'power3.out',
    });
  });

  // ── FEATURE CARDS ─────────────────────────────────────
  scrollAnim('.feature-card', {
    scrollTrigger: { trigger: '.features-grid', start: 'top 85%' },
    y: 50, opacity: 0, duration: 0.5, stagger: 0.1, ease: 'power2.out',
  });

  // ── HOW IT WORKS STEPS ────────────────────────────────
  scrollAnim('.hiw-step', {
    scrollTrigger: { trigger: '.hiw-steps-row', start: 'top 80%' },
    x: -50, opacity: 0, duration: 0.6, stagger: 0.15, ease: 'power3.out',
  });

  // ── PRICING CARDS ─────────────────────────────────────
  scrollAnim('.pricing-card-new', {
    scrollTrigger: { trigger: '.pricing-grid', start: 'top 85%' },
    y: 50, opacity: 0, duration: 0.6, stagger: 0.15, ease: 'power3.out',
  });

  // ── TESTIMONIALS / REVIEWS ────────────────────────────
  scrollAnim('.review-card-new', {
    scrollTrigger: { trigger: '#reviews-carousel', start: 'top 85%' },
    y: 40, opacity: 0, duration: 0.5, stagger: 0.1, ease: 'power2.out',
  });

  // ── CTA ───────────────────────────────────────────────
  if (document.querySelector('.cta-section')) {
    scrollAnim('.cta-title', {
      scrollTrigger: { trigger: '.cta-section', start: 'top 85%' },
      y: 40, opacity: 0, duration: 0.7, ease: 'power3.out',
    });
  }

  // ── COURSES (dynamic - wait for load) ─────────────────
  const coursesGrid = document.getElementById('courses-grid');
  if (coursesGrid) {
    const obs = new MutationObserver(() => {
      const cards = coursesGrid.querySelectorAll('.course-card-new');
      if (cards.length) {
        obs.disconnect();
        // Make sure visible first
        cards.forEach(c => { c.style.opacity = '1'; });
        gsap.from(cards, {
          scrollTrigger: { trigger: coursesGrid, start: 'top 85%' },
          y: 50, opacity: 0, duration: 0.5, stagger: 0.08,
          ease: 'power2.out', clearProps: 'all',
        });
      }
    });
    obs.observe(coursesGrid, { childList: true, subtree: true });

    // Fallback: if courses already loaded
    setTimeout(() => {
      const cards = coursesGrid.querySelectorAll('.course-card-new');
      cards.forEach(c => { if (!c.style.opacity) c.style.opacity = '1'; });
    }, 3000);
  }

  // ── MENTORS (dynamic - wait for load) ─────────────────
  const mentorsGrid = document.getElementById('mentors-grid');
  if (mentorsGrid) {
    const obs2 = new MutationObserver(() => {
      const cards = mentorsGrid.querySelectorAll('.mentor-card-new');
      if (cards.length) {
        obs2.disconnect();
        cards.forEach(c => { c.style.opacity = '1'; });
        gsap.from(cards, {
          scrollTrigger: { trigger: mentorsGrid, start: 'top 85%' },
          scale: 0.9, opacity: 0, duration: 0.5, stagger: 0.1,
          ease: 'back.out(1.5)', clearProps: 'all',
        });
      }
    });
    obs2.observe(mentorsGrid, { childList: true, subtree: true });

    // Fallback
    setTimeout(() => {
      const cards = mentorsGrid.querySelectorAll('.mentor-card-new');
      cards.forEach(c => { if (!c.style.opacity) c.style.opacity = '1'; });
    }, 3000);
  }

  // ── DASHBOARD ANIMATIONS ─────────────────────────────
  if (document.querySelector('.stat-card')) {
    gsap.from('.stat-card', {
      y: 40, opacity: 0, duration: 0.5,
      stagger: 0.1, ease: 'power2.out',
      delay: 0.3, clearProps: 'all',
    });
  }

  if (document.querySelector('.card')) {
    gsap.from('.card', {
      y: 30, opacity: 0, duration: 0.5,
      stagger: 0.08, ease: 'power2.out',
      delay: 0.5, clearProps: 'all',
    });
  }

  // ── PAGE FADE IN ──────────────────────────────────────
  gsap.from('body', {
    opacity: 0, duration: 0.3,
    ease: 'power1.out', clearProps: 'all',
  });

});

// ── SAFETY NET ────────────────────────────────────────
// If page loads and elements are still invisible after 4s, force show them
window.addEventListener('load', () => {
  setTimeout(() => {
    const els = document.querySelectorAll(
      '.course-card-new, .mentor-card-new, .feature-card, .pricing-card-new, .hiw-step, .stat-card, .card'
    );
    els.forEach(el => {
      el.style.opacity   = '';
      el.style.transform = '';
      el.style.visibility = 'visible';
    });
  }, 4000);
});