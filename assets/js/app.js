/* Pizza House — page behaviour.
   The menu list lives at the top: add an item, or fill in `price`, and the page follows. */

const MENU = [
  {
    name: 'بيتزا سجق',
    desc: 'سجق وفلفل أخضر وزيتون على العجينة.',
    tag: 'من المطبخ',
    img: 'assets/img/menu/sausage.jpg',
    price: ''
  },
  {
    name: 'بيتزا فراخ',
    desc: 'قطع فراخ وزيتون أخضر وجبنة سايحة.',
    img: 'assets/img/menu/chicken.jpg',
    price: ''
  },
  {
    name: 'بيتزا سلامي',
    desc: 'سلامي على صوص الطماطم والموتزاريلا.',
    img: '',
    price: ''
  },
  {
    name: 'بيتزا الحبة الكاملة',
    desc: 'بزيت الزيتون وموتزاريلا طبيعي.',
    img: '',
    price: ''
  },
  {
    name: 'أطراف محشية جبنة',
    desc: 'أطراف البيتزا محشية جبنة.',
    tag: 'إضافة',
    img: '',
    price: ''
  },
  {
    name: 'حواوشي',
    desc: 'حواوشي على أصوله، بيتحشي وقت الطلب.',
    img: '',
    price: ''
  }
];

const GALLERY = [
  { img: 'assets/img/gallery/01.jpg', cap: 'بيتزا فراخ من الفرن' },
  { img: 'assets/img/gallery/02.jpg', cap: 'بيتزا سجق، طالعة على طول' }
];

const PHONE = '+201116367385';
const WA = 'https://wa.me/201116367385';
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------- menu ---------------- */

function cardHTML(item, i) {
  const hasImg = Boolean(item.img);
  const price = item.price ? `<span class="card__price">${item.price}</span>` : '';
  const tag = item.tag ? `<span class="card__tag">${item.tag}</span>` : '';
  const front = hasImg
    ? `<img src="${item.img}" alt="${item.name}" loading="lazy" decoding="async">
       <div class="card__front-veil"></div>
       <div class="card__name">${item.name}<small>اضغط تشوف المكونات</small></div>`
    : `<div class="card__label">
         <span class="card__label-kicker">من المنيو</span>
         <h3 class="card__label-name">${item.name}</h3>
         <span class="card__label-rule" aria-hidden="true"></span>
         <p class="card__label-desc">${item.desc}</p>
       </div>`;

  return `
    <article class="card ${hasImg ? '' : 'card--noimg'}" tabindex="0" aria-label="${item.name}">
      <div class="card__inner">
        <div class="card__face card__face--front">
          ${tag}
          ${front}
        </div>
        <div class="card__face card__face--back">
          <div class="card__back-head">
            <h3>${item.name}</h3>
            ${price}
          </div>
          <p class="card__desc">${item.desc}</p>
          <a class="card__order" href="tel:${PHONE}">اطلب ده</a>
        </div>
      </div>
    </article>`;
}

function renderMenu() {
  const host = document.getElementById('menuCards');
  if (!host) return;
  host.innerHTML = MENU.map(cardHTML).join('');
  const cards = [...host.querySelectorAll('.card')];
  cards.forEach((card, i) => {
    card.style.transitionDelay = `${Math.min(i * 70, 420)}ms`;
    requestAnimationFrame(() => card.classList.add('is-in'));
    card.addEventListener('click', (e) => {
      if (e.target.closest('.card__order')) return;
      card.classList.toggle('is-flipped');
    });
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); card.classList.toggle('is-flipped'); }
    });
  });
}

/* ---------------- gallery ---------------- */

function renderGallery() {
  const host = document.getElementById('gallery');
  if (!host) return;
  host.innerHTML = GALLERY.map((g, i) => `
    <figure class="tile" data-depth="${(i % 3) + 1}">
      <img src="${g.img}" alt="${g.cap}" loading="lazy" decoding="async">
      <figcaption class="tile__cap">${g.cap}</figcaption>
    </figure>`).join('');
}

/* ---------------- reveal ---------------- */

function initReveal() {
  const items = [...document.querySelectorAll('[data-reveal]')];
  if (reduceMotion || !('IntersectionObserver' in window)) {
    items.forEach(el => el.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      const sibs = [...el.parentElement.querySelectorAll('[data-reveal]')];
      const idx = Math.max(0, sibs.indexOf(el));
      el.style.transitionDelay = `${Math.min(idx * 90, 400)}ms`;
      el.classList.add('is-in');
      io.unobserve(el);
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
  items.forEach(el => io.observe(el));
}

/* ---------------- nav, progress, call bar ---------------- */

function initChrome() {
  const nav = document.getElementById('nav');
  const bar = document.getElementById('progressBar');
  const callbar = document.querySelector('.callbar');
  const hero = document.getElementById('hero');
  let ticking = false;

  const onScroll = () => {
    const y = window.scrollY;
    if (nav) nav.classList.toggle('is-stuck', y > 24);
    if (bar) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = `${max > 0 ? Math.min(100, (y / max) * 100) : 0}%`;
    }
    if (callbar && hero) callbar.classList.toggle('is-shown', y > hero.offsetHeight * 0.7);
    if (window.PizzaStage) window.PizzaStage.onScroll(y, hero ? hero.offsetHeight : window.innerHeight);
    ticking = false;
  };

  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();
}

/* ---------------- tilt ---------------- */

function initTilt() {
  if (reduceMotion || window.matchMedia('(hover:none)').matches) return;
  document.querySelectorAll('[data-tilt]').forEach((el) => {
    let raf = 0;
    const move = (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width - 0.5;
      const py = (e.clientY - r.top) / r.height - 0.5;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        el.style.transform = `rotateY(${px * 16}deg) rotateX(${-py * 16}deg)`;
      });
    };
    const reset = () => { cancelAnimationFrame(raf); el.style.transform = ''; };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', reset);
  });
}

/* ---------------- lightbox ---------------- */

function initLightbox() {
  const box = document.getElementById('lightbox');
  if (!box) return;
  const img = box.querySelector('img');
  const close = () => { box.hidden = true; document.body.style.overflow = ''; };
  document.getElementById('gallery')?.addEventListener('click', (e) => {
    const tile = e.target.closest('.tile');
    const src = tile?.querySelector('img')?.src;
    if (!src) return;
    img.src = src;
    img.alt = tile.querySelector('figcaption')?.textContent || '';
    box.hidden = false;
    document.body.style.overflow = 'hidden';
  });
  box.addEventListener('click', (e) => { if (e.target === box || e.target.closest('.lightbox__close')) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.hidden) close(); });
}

/* ---------------- init ---------------- */

function ready() {
  renderMenu();
  renderGallery();
  initReveal();
  initChrome();
  initTilt();
  initLightbox();

  const y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();

  // lift the boot screen as soon as the page is painted
  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('is-ready')));

  // 3D stage loads after first paint so it never blocks the page
  // The 3D scene costs ~670KB of JS and a WebGL context. It starts on the first
  // real sign of intent (a scroll, a tap, or a pointer on the stage) so the first
  // paint, the LCP and the PageSpeed run stay clean. The stage shows a real pizza
  // photo until then, and the hero copy tells the visitor to scroll.
  if (!reduceMotion) {
    const stageEl = document.getElementById('stage');
    let fired = false;
    const start = () => {
      if (fired) return;
      fired = true;
      import('./pizza3d.js').catch(() => {});
    };
    const onScroll = () => { if (window.scrollY > 30) start(); };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('wheel', start, { passive: true, once: true });
    if (stageEl) {
      stageEl.addEventListener('pointerenter', start, { once: true });
      stageEl.addEventListener('touchstart', start, { passive: true, once: true });
    }
    document.addEventListener('keydown', start, { once: true });
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready);
else ready();
