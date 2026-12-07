/* ==========================================================
   Pranjal Neupane — Portfolio interactions
   ========================================================== */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const isMobile = () => window.innerWidth <= 860;

  /* ---------- footer year ---------- */
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  /* ---------- mobile menu ---------- */
  const toggle = $('#navToggle');
  const links = $('#navLinks');
  const setMenu = (open) => {
    links.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.style.overflow = open ? 'hidden' : '';
  };
  toggle.addEventListener('click', () => setMenu(!links.classList.contains('open')));
  $$('a', links).forEach((a) => a.addEventListener('click', () => setMenu(false)));

  /* ---------- fit hero name to the screen width ---------- */
  const heroName = $('#heroName');
  function fitName() {
    heroName.style.fontSize = '';
    if (isMobile()) return; // CSS handles the stacked mobile layout
    const target = window.innerWidth * 0.94;
    const base = 100;
    heroName.style.fontSize = base + 'px';
    const ws = heroName.querySelectorAll('.word');
    const w = ws[0].offsetWidth + ws[1].offsetWidth + parseFloat(getComputedStyle(heroName).columnGap || 0);
    heroName.style.fontSize = Math.min((base * target) / w, window.innerHeight * 0.3) + 'px';
  }
  fitName();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitName);

  /* ---------- statement: split into words ---------- */
  const stText = $('#statementText');
  const highlight = new Set(['real', 'people.', 'secure,', 'tested', 'useful,']);
  stText.innerHTML = stText.textContent.trim().split(/\s+/).map((w) =>
    `<span class="w${highlight.has(w.toLowerCase()) ? ' hl' : ''}">${w}</span>`).join(' ');
  const words = $$('.w', stText);

  /* ---------- scroll reveal ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
  $$('[data-reveal]').forEach((el, i) => {
    el.style.transitionDelay = (i % 4) * 0.08 + 's';
    io.observe(el);
  });

  /* ---------- counters ---------- */
  const cio = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      const end = parseFloat(el.dataset.count);
      const dec = parseInt(el.dataset.decimals || '0', 10);
      if (reduceMotion) { el.textContent = end.toFixed(dec); cio.unobserve(el); return; }
      const t0 = performance.now(), dur = 1600;
      const tick = (t) => {
        const p = clamp((t - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 4);
        el.textContent = (end * eased).toFixed(dec);
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      cio.unobserve(el);
    });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach((el) => cio.observe(el));

  /* ---------- nav state + active link ---------- */
  const nav = $('#nav');
  const sections = ['work', 'experience', 'skills', 'about', 'contact'].map((id) => document.getElementById(id));
  const navAnchors = $$('.nav-links a');

  /* ---------- scroll-driven effects ---------- */
  const hero = $('.hero');
  const statement = $('#statement');
  const cards = $$('.card');

  function onScroll() {
    const y = window.scrollY;
    const vh = window.innerHeight;
    nav.classList.toggle('scrolled', y > 30);

    // hero: name splits apart as you scroll away
    if (!isMobile()) {
      const hp = clamp(y / (hero.offsetHeight * 0.9));
      heroName.style.setProperty('--split', (hp * 14).toFixed(2));
      heroName.style.opacity = (1 - hp * 0.9).toFixed(3);
    } else {
      heroName.style.removeProperty('--split');
      heroName.style.opacity = '';
    }

    // statement: reveal words with scroll progress
    if (!reduceMotion) {
      if (isMobile()) {
        const r = stText.getBoundingClientRect();
        const p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.3));
        const n = Math.round(p * words.length);
        words.forEach((w, i) => w.classList.toggle('on', i < n));
      } else {
        const r = statement.getBoundingClientRect();
        const p = clamp(-r.top / (statement.offsetHeight - vh));
        statement.style.setProperty('--p', p.toFixed(3));
        const n = Math.round(clamp(p * 1.25) * words.length);
        words.forEach((w, i) => w.classList.toggle('on', i < n));
      }
    }

    // stacked cards: push earlier cards back in 3D
    if (window.innerWidth > 1100) {
      cards.forEach((card, i) => {
        const next = cards[i + 1];
        if (!next) { card.style.setProperty('--shrink', 0); return; }
        const nr = next.getBoundingClientRect();
        const cr = card.getBoundingClientRect();
        const p = clamp(1 - (nr.top - cr.top) / cr.height);
        card.style.setProperty('--shrink', p.toFixed(3));
      });
    }

    // active nav link
    let current = null;
    sections.forEach((s) => { if (s && s.getBoundingClientRect().top < vh * 0.4) current = s.id; });
    navAnchors.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + current));
  }

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(() => { onScroll(); ticking = false; }); ticking = true; }
  }, { passive: true });
  // cards taller than the screen shouldn't stick, or their bottom would be hidden
  function checkCards() {
    cards.forEach((c, i) => {
      c.classList.remove('no-stick');
      const top = 96 + i * 22;
      c.classList.toggle('no-stick', c.offsetHeight > window.innerHeight - top - 16);
    });
  }
  checkCards();
  window.addEventListener('resize', () => { fitName(); checkCards(); onScroll(); });
  onScroll();

  if (reduceMotion) words.forEach((w) => w.classList.add('on'));

  /* ---------- hero 3D parallax (mouse) ---------- */
  const stage = $('#heroStage');
  const layers = $$('[data-depth]', stage);
  const mouse = { x: 0, y: 0, cx: 0, cy: 0 };
  if (finePointer && !reduceMotion) {
    window.addEventListener('pointermove', (e) => {
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
    });
  }

  /* ---------- custom cursor ---------- */
  const cursor = $('.cursor');
  const cur = { x: -100, y: -100, tx: -100, ty: -100 };
  if (finePointer) {
    window.addEventListener('pointermove', (e) => {
      if (cur.x < -50) { cur.x = e.clientX; cur.y = e.clientY; cursor.classList.add('ready'); }
      cur.tx = e.clientX; cur.ty = e.clientY;
    });
    document.addEventListener('pointerover', (e) => {
      cursor.classList.toggle('is-hover', !!e.target.closest('a, button, [data-tilt]'));
    });
  }

  /* ---------- tilt cards ---------- */
  if (finePointer && !reduceMotion) {
    $$('[data-tilt]').forEach((el) => {
      const strength = el.classList.contains('card-visual') ? 14 : 9;
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        el.style.transition = 'transform .12s linear';
        el.style.transform = `perspective(900px) rotateY(${px * strength}deg) rotateX(${-py * strength}deg)`;
      });
      el.addEventListener('pointerleave', () => {
        el.style.transition = '';
        el.style.transform = '';
      });
    });
  }

  /* ---------- guitar strings: pluck on hover ---------- */
  const guitar = $('#guitar');
  if (guitar) {
    const strings = $$('.string', guitar);
    const state = strings.map((s, i) => ({ el: s, y: 20 + i * 20, amp: 0, phase: 0 }));
    let lastY = null;
    guitar.addEventListener('pointermove', (e) => {
      const svg = $('svg', guitar).getBoundingClientRect();
      const y = ((e.clientY - svg.top) / svg.height) * 140;
      if (lastY !== null) {
        state.forEach((s) => {
          if ((lastY - s.y) * (y - s.y) <= 0) s.amp = 9;  // crossed this string
        });
      }
      lastY = y;
    });
    guitar.addEventListener('pointerleave', () => { lastY = null; });
    guitar.addEventListener('click', () => state.forEach((s, i) => setTimeout(() => (s.amp = 9), i * 40)));
    state.forEach((s) => (s.update = () => {
      if (s.amp < 0.05) { s.el.setAttribute('d', `M0 ${s.y} Q150 ${s.y} 300 ${s.y}`); return; }
      s.phase += 1.2;
      s.amp *= 0.94;
      const off = Math.sin(s.phase) * s.amp;
      s.el.setAttribute('d', `M0 ${s.y} Q150 ${s.y + off * 2} 300 ${s.y}`);
    }));
    guitar._state = state;
  }

  /* ---------- 3D skills sphere ---------- */
  const sphere = $('#sphere');
  const skills = [
    ['Java', 'hot'], ['Spring Boot', 'acc'], ['React', 'hot'], ['TypeScript'], ['Python'],
    ['PostgreSQL', 'hot'], ['Docker', 'acc'], ['JavaScript'], ['C++'], ['SQL'],
    ['Spring Security'], ['JPA'], ['REST APIs', 'acc'], ['JUnit'], ['Playwright', 'hot'],
    ['Git'], ['GitHub Actions'], ['Linux'], ['AWS EC2'], ['Render'], ['Maven'],
    ['Postman'], ['OpenAI API', 'acc'], ['HTML5'], ['CSS3'],
  ];
  const nodes = skills.map(([label, cls], i, arr) => {
    const el = document.createElement('span');
    el.textContent = label;
    if (cls) el.className = cls;
    sphere.appendChild(el);
    // Fibonacci sphere distribution
    const k = arr.length;
    const phi = Math.acos(1 - (2 * (i + 0.5)) / k);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    return { el, x: Math.cos(theta) * Math.sin(phi), y: Math.sin(theta) * Math.sin(phi), z: Math.cos(phi) };
  });
  const rot = { x: 0.003, y: 0.005, tx: 0.003, ty: 0.005 };
  let sphereVisible = false;
  new IntersectionObserver(([e]) => { sphereVisible = e.isIntersecting; }).observe(sphere);
  sphere.parentElement.addEventListener('pointermove', (e) => {
    const r = sphere.getBoundingClientRect();
    rot.ty = ((e.clientX - r.left) / r.width - 0.5) * 0.04;
    rot.tx = -((e.clientY - r.top) / r.height - 0.5) * 0.04;
  });
  sphere.parentElement.addEventListener('pointerleave', () => { rot.tx = 0.003; rot.ty = 0.005; });

  function renderSphere(step) {
    const R = sphere.offsetWidth * 0.4;
    const cx = Math.cos(rot.x * step), sx = Math.sin(rot.x * step);
    const cy = Math.cos(rot.y * step), sy = Math.sin(rot.y * step);
    nodes.forEach((n) => {
      // rotate around X then Y
      let y = n.y * cx - n.z * sx;
      let z = n.y * sx + n.z * cx;
      let x = n.x * cy + z * sy;
      z = -n.x * sy + z * cy;
      n.x = x; n.y = y; n.z = z;
      const scale = 0.62 + (z + 1) * 0.28;
      n.el.style.transform = `translate(-50%, -50%) translate3d(${x * R}px, ${y * R}px, 0) scale(${scale.toFixed(3)})`;
      n.el.style.opacity = (0.3 + (z + 1) * 0.35).toFixed(3);
      n.el.style.zIndex = Math.round((z + 1) * 100);
    });
  }
  renderSphere(0);

  /* ---------- main animation loop ---------- */
  function loop() {
    // hero parallax
    if (!reduceMotion && !isMobile()) {
      mouse.cx = lerp(mouse.cx, mouse.x, 0.06);
      mouse.cy = lerp(mouse.cy, mouse.y, 0.06);
      const heroVisible = window.scrollY < hero.offsetHeight;
      if (heroVisible) {
        const sy = window.scrollY;
        layers.forEach((el) => {
          const d = parseFloat(el.dataset.depth);
          const tx = -mouse.cx * d * 26;
          const ty = -mouse.cy * d * 16 + sy * d * 0.35;
          const sc = 1 + mouse.cy * d * 0.012;
          el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${sc.toFixed(4)})`;
        });
      }
    } else if (isMobile()) {
      layers.forEach((el) => { el.style.transform = ''; });
    }

    // cursor
    if (finePointer) {
      cur.x = lerp(cur.x, cur.tx, 0.2);
      cur.y = lerp(cur.y, cur.ty, 0.2);
      cursor.style.transform = `translate3d(${cur.x}px, ${cur.y}px, 0)`;
    }

    // sphere
    if (sphereVisible) {
      rot.x = lerp(rot.x, rot.tx, 0.05);
      rot.y = lerp(rot.y, rot.ty, 0.05);
      renderSphere(reduceMotion ? 0.3 : 1);
    }

    // guitar strings
    if (guitar) guitar._state.forEach((s) => s.update());

    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
