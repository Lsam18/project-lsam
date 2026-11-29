document.addEventListener('DOMContentLoaded', () => {
  requestAnimationFrame(() => document.body.classList.add('loaded'));

  const reveal = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('visible');
      reveal.unobserve(entry.target);
    });
  }, { threshold: .12 });
  document.querySelectorAll('.reveal').forEach((el) => reveal.observe(el));

  const counts = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting || target.dataset.done) return;
      target.dataset.done = 'true';
      const end = Number(target.dataset.count);
      const start = performance.now();
      const tick = (now) => {
        const progress = Math.min((now - start) / 1200, 1);
        target.textContent = Math.round(end * (1 - Math.pow(1 - progress, 3)));
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: .7 });
  document.querySelectorAll('[data-count]').forEach((el) => counts.observe(el));

  const glow = document.querySelector('.cursor-glow');
  const progress = document.querySelector('.scroll-progress');
  const topbar = document.querySelector('.topbar');
  const heroArt = document.querySelector('.hero-art');
  const heroName = document.querySelector('.hero-name');
  const oracleModes = ['oracle', 'sentinel', 'phantom'];
  const oracleDesigns = {
    oracle: { src: 'assets/images/cyber-oracle.png', alt: 'Oracle cybernetic security figure' },
    sentinel: { src: 'assets/images/cyber-sentinel.png', alt: 'Armored Sentinel cybernetic security figure' },
    phantom: { src: 'assets/images/cyber-phantom.png', alt: 'Translucent Phantom cybernetic security figure' }
  };
  let oracleModeIndex = 0;
  let oracleTimer;
  let pointerX = 0;
  let pointerY = 0;
  let framePending = false;

  const paintMotion = () => {
    const maxScroll = document.documentElement.scrollHeight - innerHeight;
    if (progress) progress.style.width = `${maxScroll > 0 ? (scrollY / maxScroll) * 100 : 0}%`;
    topbar?.classList.toggle('scrolled', scrollY > 24);
    if (heroArt && scrollY < innerHeight && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      heroArt.style.translate = `${pointerX * 13}px ${scrollY * .08 + pointerY * 9}px`;
      if (heroName) heroName.style.marginLeft = `${pointerX * -8}px`;
    }
    framePending = false;
  };
  const requestPaint = () => {
    if (!framePending) requestAnimationFrame(paintMotion);
    framePending = true;
  };

  if (glow) window.addEventListener('pointermove', (e) => {
    glow.style.left = `${e.clientX}px`;
    glow.style.top = `${e.clientY}px`;
    pointerX = e.clientX / innerWidth - .5;
    pointerY = e.clientY / innerHeight - .5;
    requestPaint();
  }, { passive: true });
  window.addEventListener('scroll', requestPaint, { passive: true });
  requestPaint();

  const setOracleMode = (mode) => {
    if (!heroArt || !oracleModes.includes(mode)) return;
    oracleModeIndex = oracleModes.indexOf(mode);
    oracleModes.forEach((item) => heroArt.classList.toggle(`mode-${item}`, item === mode));
    const image = heroArt.querySelector('img');
    const design = oracleDesigns[mode];
    if (image && design && !image.src.endsWith(design.src)) {
      heroArt.classList.add('design-changing');
      window.setTimeout(() => {
        const finishSwap = () => heroArt.classList.remove('design-changing');
        image.addEventListener('load', finishSwap, { once: true });
        image.src = design.src;
        image.alt = design.alt;
        if (image.complete) finishSwap(); else window.setTimeout(finishSwap, 900);
      }, 180);
    }
    document.querySelectorAll('[data-oracle-control]').forEach((button) => button.classList.toggle('active', button.dataset.oracleControl === mode));
    const label = heroArt.querySelector('.oracle-mode');
    if (label) label.textContent = `DESIGN / ${mode.toUpperCase()}`;
    heroArt.dataset.oracleMode = mode.toUpperCase();
  };
  const startOracleSequence = () => {
    clearTimeout(oracleTimer);
    oracleTimer = window.setTimeout(() => {
      oracleModeIndex = (oracleModeIndex + 1) % oracleModes.length;
      setOracleMode(oracleModes[oracleModeIndex]);
      startOracleSequence();
    }, 4200);
  };
  document.querySelectorAll('[data-oracle-control]').forEach((button) => button.addEventListener('click', () => {
    setOracleMode(button.dataset.oracleControl);
    startOracleSequence();
  }));
  Object.values(oracleDesigns).forEach(({ src }) => { const image = new Image(); image.src = src; });
  if (heroArt) startOracleSequence();

  document.addEventListener('pointermove', (e) => {
    const card = e.target.closest?.('.project-card');
    if (!card || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = card.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - .5;
    const y = (e.clientY - rect.top) / rect.height - .5;
    card.style.transform = `perspective(900px) rotateX(${y * -3}deg) rotateY(${x * 4}deg) translateY(${card.matches(':nth-child(3n+2)') && innerWidth > 800 ? '3rem' : '0'})`;
  }, { passive: true });
  document.addEventListener('pointerout', (e) => {
    const card = e.target.closest?.('.project-card');
    if (card && !card.contains(e.relatedTarget)) card.style.transform = '';
  }, { passive: true });

  const menu = document.querySelector('.menu');
  const nav = document.querySelector('.topbar nav');
  const setMenuState = (open) => {
    nav?.classList.toggle('open', open);
    menu?.classList.toggle('open', open);
    menu?.setAttribute('aria-expanded', String(open));
    menu?.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  menu?.setAttribute('aria-expanded', 'false');
  menu?.addEventListener('click', () => setMenuState(!nav?.classList.contains('open')));
  nav?.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenuState(false)));

  const navLinks = [...(nav?.querySelectorAll('a[href^="#"]') || [])];
  const sectionObserver = new IntersectionObserver((entries) => {
    const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (!visible) return;
    navLinks.forEach((link) => {
      const active = link.getAttribute('href') === `#${visible.target.id}`;
      link.classList.toggle('active', active);
      if (active) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current');
    });
  }, { rootMargin: '-28% 0px -60%', threshold: [0, .15, .5] });
  document.querySelectorAll('main section[id]').forEach((section) => sectionObserver.observe(section));

});
