const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

const intro = document.getElementById('app-intro');
const progressBar = document.querySelector('.page-progress__bar');
const hoverSurfaceElements = document.querySelectorAll('.magnetic, .tilt-card, .btn, .contact__item, .topbar__nav a, .inline-link');
const countElements = document.querySelectorAll('[data-count]');
const navLinks = document.querySelectorAll('a[href^="#"]');

document.addEventListener('DOMContentLoaded', () => {
  initProgressBar();
  initSmoothAnchorLinks();
  initHoverSurfaces();
  initCounters();
  initCursor();
  initMobileMenu();
  initMotionLayer();
  initIntroFallback();
});

function initProgressBar() {
  if (!progressBar) {
    return;
  }

  const update = () => {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const progress = maxScroll > 0 ? (window.scrollY / maxScroll) * 100 : 0;
    progressBar.style.width = `${Math.min(progress, 100)}%`;
  };

  update();
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
}

function initSmoothAnchorLinks() {
  navLinks.forEach((link) => {
    link.addEventListener('click', (event) => {
      const href = link.getAttribute('href');

      if (!href || href === '#') {
        return;
      }

      const target = document.querySelector(href);

      if (!target) {
        return;
      }

      event.preventDefault();

      const headerOffset = -((document.querySelector('.topbar')?.getBoundingClientRect().height ?? 90) + 24);

      if (window.lenisInstance) {
        window.lenisInstance.scrollTo(target, { offset: headerOffset });
        return;
      }

      target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
    });
  });
}

function initHoverSurfaces() {
  if (prefersReducedMotion || !hasFinePointer) {
    return;
  }

  hoverSurfaceElements.forEach((element) => {
    element.addEventListener('pointermove', (event) => {
      const rect = element.getBoundingClientRect();
      element.style.setProperty('--mx', `${event.clientX - rect.left}px`);
      element.style.setProperty('--my', `${event.clientY - rect.top}px`);
    });
  });
}

function initCounters() {
  const animateCount = (element) => {
    const target = Number(element.dataset.count);

    if (!Number.isFinite(target)) {
      return;
    }

    if (prefersReducedMotion) {
      element.textContent = String(target);
      return;
    }

    const duration = 1200;
    const start = performance.now();

    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      element.textContent = String(Math.round(target * eased));

      if (progress < 1) {
        requestAnimationFrame(step);
      }
    };

    requestAnimationFrame(step);
  };

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries, currentObserver) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) {
            return;
          }

          animateCount(entry.target);
          currentObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.6 }
    );

    countElements.forEach((element) => observer.observe(element));
    return;
  }

  countElements.forEach((element) => animateCount(element));
}

function initCursor() {
  if (prefersReducedMotion || !hasFinePointer) {
    return;
  }

  const cursorDot = document.querySelector('.cursor--dot');
  const cursorRing = document.querySelector('.cursor--ring');

  if (!cursorDot || !cursorRing) {
    return;
  }

  document.body.classList.add('has-cursor');

  const pointer = {
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
    ringX: window.innerWidth / 2,
    ringY: window.innerHeight / 2,
  };
  let cursorScale = 1;

  const setHoverState = (active) => {
    cursorScale = active ? 1.14 : 1;
    document.body.classList.toggle('has-hover-intent', active);
  };

  window.addEventListener('pointermove', (event) => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  });

  document.querySelectorAll('a, button, [role="button"], .project-card, .contact__item').forEach((element) => {
    element.addEventListener('pointerenter', () => setHoverState(true));
    element.addEventListener('pointerleave', () => setHoverState(false));
  });

  const render = () => {
    pointer.ringX += (pointer.x - pointer.ringX) * 0.16;
    pointer.ringY += (pointer.y - pointer.ringY) * 0.16;

    cursorDot.style.transform = `translate3d(${pointer.x}px, ${pointer.y}px, 0)`;
    cursorRing.style.transform = `translate3d(${pointer.ringX}px, ${pointer.ringY}px, 0) scale(${cursorScale})`;

    requestAnimationFrame(render);
  };

  requestAnimationFrame(render);
}

function initMobileMenu() {
  const toggle = document.querySelector('.topbar__toggle');
  const nav = document.querySelector('.topbar__nav');

  if (!toggle || !nav) {
    return;
  }

  toggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(isOpen));
  });

  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });
}

function initMotionLayer() {
  const gsapRef = window.gsap;
  const ScrollTriggerRef = window.ScrollTrigger;

  if (prefersReducedMotion || !gsapRef) {
    dismissIntro();
    return;
  }

  if (ScrollTriggerRef) {
    gsapRef.registerPlugin(ScrollTriggerRef);
  }

  if (window.Lenis) {
    const lenis = new window.Lenis({
      duration: 1.1,
      smoothWheel: true,
      syncTouch: false,
    });

    window.lenisInstance = lenis;

    const raf = (time) => {
      lenis.raf(time);
      requestAnimationFrame(raf);
    };

    requestAnimationFrame(raf);

    lenis.on('scroll', () => {
      if (ScrollTriggerRef) {
        ScrollTriggerRef.update();
      }
    });
  }

  const titleLines = document.querySelectorAll('[data-title] .hero__title-line');
  if (titleLines.length > 0) {
    gsapRef.set(titleLines, { yPercent: 112, opacity: 0 });
    gsapRef.to(titleLines, {
      yPercent: 0,
      opacity: 1,
      duration: 1.05,
      ease: 'power4.out',
      stagger: 0.12,
      delay: 0.15,
    });
  }

  gsapRef.utils.toArray('[data-reveal]').forEach((element, index) => {
    gsapRef.fromTo(
      element,
      { y: 48, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.9,
        ease: 'power3.out',
        delay: index < 3 ? 0.15 * index : 0,
        scrollTrigger: ScrollTriggerRef
          ? {
              trigger: element,
              start: 'top 85%',
              once: true,
            }
          : undefined,
      }
    );
  });

  gsapRef.utils.toArray('[data-parallax]').forEach((element) => {
    gsapRef.to(element, {
      yPercent: -6,
      ease: 'none',
      scrollTrigger: ScrollTriggerRef
        ? {
            trigger: element,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.8,
          }
        : undefined,
    });
  });

  const headingBlocks = gsapRef.utils.toArray('.section-heading');
  headingBlocks.forEach((block) => {
    gsapRef.from(block, {
      scale: 0.98,
      opacity: 0,
      duration: 0.8,
      ease: 'power2.out',
      scrollTrigger: ScrollTriggerRef
        ? {
            trigger: block,
            start: 'top 82%',
            once: true,
          }
        : undefined,
    });
  });

  dismissIntro(gsapRef);
}

function initIntroFallback() {
  window.addEventListener('load', () => {
    window.setTimeout(() => {
      dismissIntro(window.gsap);
    }, prefersReducedMotion ? 0 : 600);
  });
}

function dismissIntro(gsapRef) {
  if (!intro || intro.dataset.dismissed === 'true') {
    return;
  }

  intro.dataset.dismissed = 'true';

  if (gsapRef && !prefersReducedMotion) {
    gsapRef.to(intro, {
      opacity: 0,
      duration: 0.65,
      ease: 'power2.out',
      onComplete: () => {
        intro.style.display = 'none';
      },
    });
    return;
  }

  intro.style.display = 'none';
}