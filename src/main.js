// Fuentes (se sirven desde el propio sitio, sin depender de Google Fonts)
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/800.css';
import '@fontsource/inter/800-italic.css';
import '@fontsource/playfair-display/400.css';

import './style.css';

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// Si la persona pidió "reducir movimiento" en su compu o celular, no animamos.
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(pointer: fine)').matches;

/* ------------------------------------------------------------
   1. Mail de contacto
   Se arma acá (y no escrito entero en el HTML) para que los
   robots que juntan mails para spam no lo encuentren tan fácil.
   ------------------------------------------------------------ */
function setupMail() {
  const link = $('[data-mail]');
  if (!link) return;
  const [user, domain] = link.dataset.mail.split('|');
  const mail = `${user}@${domain}`;
  link.href = `mailto:${mail}`;
  $('.contact__mail-text', link).textContent = mail;

  const copy = $('.contact__copy');
  if (copy && navigator.clipboard) {
    copy.hidden = false;
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(mail);
        copy.textContent = '¡Copiado!';
      } catch {
        copy.textContent = mail;
      }
      setTimeout(() => (copy.textContent = 'Copiar mail'), 2200);
    });
  }
}

/* ------------------------------------------------------------
   2. Visor de fotos: al tocar una foto se ve en grande
   ------------------------------------------------------------ */
function setupLightbox() {
  const photos = $$('[data-photo]');
  if (!photos.length) return;

  const dialog = document.createElement('dialog');
  dialog.className = 'lightbox';
  dialog.innerHTML = `
    <button class="lightbox__close" type="button" aria-label="Cerrar">×</button>
    <button class="lightbox__nav lightbox__nav--prev" type="button" aria-label="Foto anterior">‹</button>
    <figure class="lightbox__figure">
      <img class="lightbox__img" alt="" />
      <figcaption class="lightbox__caption"></figcaption>
    </figure>
    <button class="lightbox__nav lightbox__nav--next" type="button" aria-label="Foto siguiente">›</button>`;
  document.body.append(dialog);

  const img = $('.lightbox__img', dialog);
  const cap = $('.lightbox__caption', dialog);
  let index = 0;

  const show = (i) => {
    index = (i + photos.length) % photos.length;
    const source = $('img', photos[index]);
    img.src = source.currentSrc || source.src;
    img.alt = source.alt;
    cap.textContent = source.alt;
    if (!reduceMotion) gsap.fromTo(img, { scale: 0.94, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.35, ease: 'power2.out' });
  };

  photos.forEach((btn, i) =>
    btn.addEventListener('click', () => {
      show(i);
      dialog.showModal();
    })
  );
  $('.lightbox__close', dialog).addEventListener('click', () => dialog.close());
  $('.lightbox__nav--prev', dialog).addEventListener('click', () => show(index - 1));
  $('.lightbox__nav--next', dialog).addEventListener('click', () => show(index + 1));
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close(); // clic en el fondo oscuro
  });
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(index - 1);
    if (e.key === 'ArrowRight') show(index + 1);
  });
}

/* ------------------------------------------------------------
   3. Menú: resalta la sección en la que estás
   ------------------------------------------------------------ */
function setupActiveNav() {
  const links = $$('.nav__links a');
  const byId = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((a) => a.classList.remove('is-active'));
        byId.get(entry.target.id)?.classList.add('is-active');
      });
    },
    { rootMargin: '-45% 0px -50% 0px' }
  );
  $$('main section[id]').forEach((s) => observer.observe(s));
}

/* ------------------------------------------------------------
   4. Separa un título en letras para animarlas una por una.
   El lector de pantalla sigue leyendo la palabra completa.
   ------------------------------------------------------------ */
function splitChars(el) {
  const text = el.textContent;
  el.setAttribute('aria-label', text);
  el.textContent = '';
  return [...text].map((ch) => {
    const outer = document.createElement('span');
    outer.className = 'char';
    outer.setAttribute('aria-hidden', 'true');
    const inner = document.createElement('span');
    inner.className = 'char__in';
    inner.textContent = ch === ' ' ? ' ' : ch;
    outer.append(inner);
    el.append(outer);
    return inner;
  });
}

/* ------------------------------------------------------------
   5. Portada: el tablero se arma casilla por casilla
   ------------------------------------------------------------ */
function heroIntro() {
  const first = splitChars($('.hero__first'));
  const last = splitChars($('.hero__last'));
  const squares = $$('.board__sq');
  const decos = $$('.deco');

  gsap.set(['.hero__eyebrow', '.hero__name', '.hero__index', '.board', '.board__play', ...decos], { visibility: 'visible' });

  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  tl.from('.hero__eyebrow', { y: 20, opacity: 0, duration: 0.6 })
    .from(first, { yPercent: 115, rotate: 8, duration: 0.8, stagger: 0.04 }, '-=0.3')
    .from(last, { yPercent: 115, rotate: 8, duration: 0.8, stagger: 0.04 }, '-=0.6')
    .from('.board', { scale: 0.7, rotate: -24, opacity: 0, duration: 1.1, ease: 'expo.out' }, 0.2)
    .from(squares, {
      scale: 0,
      opacity: 0,
      duration: 0.45,
      ease: 'back.out(2)',
      stagger: { grid: [8, 8], from: 'start', amount: 0.9 },
    }, 0.45)
    .from('.hero__index li', { y: 16, opacity: 0, duration: 0.5, stagger: 0.07 }, '-=0.9')
    .from(decos, {
      scale: 0,
      opacity: 0,
      duration: 0.7,
      ease: 'back.out(2.2)',
      stagger: { each: 0.07, from: 'random' },
    }, '-=0.8')
    .from('.hero__down', { opacity: 0, y: -10, duration: 0.6 }, '-=0.3')
    .from('.board__play', { scale: 0, rotate: -90, duration: 0.6, ease: 'back.out(2.5)' }, '-=0.4')
    .add(() => floatDecos(decos));

  // la flechita de "Bajá" se mueve suave todo el tiempo
  gsap.to('.hero__down svg', { y: 6, duration: 0.9, repeat: -1, yoyo: true, ease: 'sine.inOut' });

  // al bajar, el tablero gira y se aleja un poco
  gsap.to('.hero__art', {
    yPercent: -12,
    rotate: 8,
    ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
  });

  // con el mouse, las decoraciones se mueven en profundidad
  if (finePointer) {
    const movers = decos.map((d) => ({
      depth: parseFloat(d.dataset.depth || 1),
      x: gsap.quickTo(d, 'x', { duration: 0.8, ease: 'power3' }),
      y: gsap.quickTo(d, 'y', { duration: 0.8, ease: 'power3' }),
    }));
    $('.hero').addEventListener('pointermove', (e) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      movers.forEach((m) => {
        m.x(nx * 30 * m.depth);
        m.y(ny * 30 * m.depth);
      });
    });
  }
}

function floatDecos(decos) {
  decos.forEach((d) => {
    gsap.to(d, {
      yPercent: gsap.utils.random(-7, 7),
      rotation: gsap.utils.random(-5, 5),
      duration: gsap.utils.random(2.4, 4),
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut',
    });
  });
}

/* ------------------------------------------------------------
   6. Animaciones al bajar por la página
   ------------------------------------------------------------ */
function scrollAnimations() {
  // barra naranja de progreso arriba de todo
  gsap.to('.nav__progress', {
    scaleX: 1,
    ease: 'none',
    scrollTrigger: { start: 0, end: 'max', scrub: 0.3 },
  });

  // el cielo de Van Gogh se mueve lento de fondo
  gsap.to('.sky', {
    yPercent: -3,
    scale: 1.08,
    ease: 'none',
    scrollTrigger: { start: 0, end: 'max', scrub: 1 },
  });

  // títulos, párrafos y cifras aparecen de abajo
  gsap.set('[data-reveal]', { opacity: 0, y: 40 });
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 88%',
    once: true,
    onEnter: (els) =>
      gsap.to(els, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.12, clearProps: 'transform' }),
  });

  // números gigantes de fondo con efecto de profundidad
  $$('.numeral, .bg-symbol').forEach((el) => {
    gsap.fromTo(el, { yPercent: 18 }, {
      yPercent: -18,
      ease: 'none',
      scrollTrigger: { trigger: el.closest('section'), start: 'top bottom', end: 'bottom top', scrub: true },
    });
  });

  // fotos: aparecen como si las apoyaran sobre la mesa
  $$('main section').forEach((section) => {
    const photos = $$('.photo, .prize__photo', section);
    if (!photos.length) return;
    gsap.set(photos, { opacity: 0, y: 70, scale: 0.9 });
    ScrollTrigger.create({
      trigger: section,
      start: 'top 70%',
      once: true,
      onEnter: () =>
        gsap.to(photos, {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.9,
          ease: 'back.out(1.4)',
          stagger: 0.1,
          clearProps: 'transform',
        }),
    });
  });

  // cifras que cuentan desde 0
  $$('[data-count]').forEach((el) => {
    const target = Number(el.dataset.count);
    const prefix = el.dataset.prefix || '';
    const counter = { value: 0 };
    el.textContent = prefix + '0';
    ScrollTrigger.create({
      trigger: el,
      start: 'top 90%',
      once: true,
      onEnter: () =>
        gsap.to(counter, {
          value: target,
          duration: target > 50 ? 1.8 : 1.1,
          ease: 'power2.out',
          onUpdate: () => (el.textContent = prefix + Math.round(counter.value)),
        }),
    });
  });

  // Sobre mí: matemática + dibujo = arquitectura
  gsap
    .timeline({ scrollTrigger: { trigger: '.formula', start: 'top 75%', once: true } })
    .from('.formula__circle', { scale: 0, opacity: 0, duration: 0.8, ease: 'back.out(1.8)', stagger: 0.18 })
    .from('.formula__plus', { scale: 0, rotate: -180, duration: 0.6, ease: 'back.out(2)' }, '-=0.3')
    .from('.formula__arrow', { scaleY: 0, transformOrigin: 'top center', duration: 0.5, ease: 'power2.out' })
    .from('.formula__result', { scale: 0.5, opacity: 0, duration: 0.8, ease: 'elastic.out(1, 0.55)' })
    .add(() => {
      gsap.to('.formula__pi', { rotation: 8, duration: 1.6, repeat: -1, yoyo: true, ease: 'sine.inOut' });
      gsap.to('.formula__pencil', { rotation: -10, x: 4, duration: 0.5, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    });

  // Matemática: la π de fondo gira despacio
  gsap.to('.bg-symbol--pi', {
    rotate: 25,
    ease: 'none',
    scrollTrigger: { trigger: '.math', start: 'top bottom', end: 'bottom top', scrub: true },
  });

  // Inglés: el certificado entra girando en 3D
  gsap.from('.cert', {
    rotationY: -50,
    rotationX: 12,
    y: 80,
    opacity: 0,
    duration: 1.2,
    ease: 'power3.out',
    scrollTrigger: { trigger: '.cert-wrap', start: 'top 80%', once: true },
  });
  if (finePointer) {
    const cert = $('.cert');
    const rx = gsap.quickTo(cert, 'rotationX', { duration: 0.5, ease: 'power3' });
    const ry = gsap.quickTo(cert, 'rotationY', { duration: 0.5, ease: 'power3' });
    cert.addEventListener('pointermove', (e) => {
      const r = cert.getBoundingClientRect();
      ry(((e.clientX - r.left) / r.width - 0.5) * 16);
      rx(-((e.clientY - r.top) / r.height - 0.5) * 16);
    });
    cert.addEventListener('pointerleave', () => {
      rx(0);
      ry(0);
    });
  }

  // Contacto: las letras saltan una por una
  const contactChars = splitChars($('.contact__title'));
  gsap.from(contactChars, {
    yPercent: 120,
    rotate: 10,
    duration: 0.9,
    ease: 'power4.out',
    stagger: 0.05,
    scrollTrigger: { trigger: '.contact', start: 'top 70%', once: true },
  });
}

/* ------------------------------------------------------------
   7. Franjas de tablero con una torre que avanza al bajar
   Cada franja se divide en casillas iguales (cuadradas).
   La torre salta una casilla a la derecha a medida que bajás.
   ------------------------------------------------------------ */
function setupCheckers() {
  const strips = $$('.checker').map((el) => {
    el.classList.add('is-ready');
    const rook = document.createElement('img');
    rook.className = 'checker__rook';
    rook.src = '/piezas/wr.svg';
    rook.alt = '';
    el.append(rook);
    return { el, rook, n: 0, size: 0, square: -1 };
  });

  const build = () => {
    strips.forEach((s) => {
      const width = s.el.clientWidth;
      const n = Math.max(8, Math.round(width / 44)); // casillas de ~44px
      s.size = width / n;
      s.el.style.setProperty('--sq', `${s.size}px`);
      if (n !== s.n) {
        s.el.querySelectorAll('.checker__sq').forEach((c) => c.remove());
        const frag = document.createDocumentFragment();
        for (let i = 0; i < n; i++) {
          const c = document.createElement('span');
          c.className = 'checker__sq';
          frag.append(c);
        }
        s.el.prepend(frag);
        s.n = n;
      }
      s.square = -1; // forzar reubicación
    });
    move(true);
  };

  const move = (instant = false) => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    strips.forEach((s) => {
      const square = Math.min(s.n - 1, Math.floor(progress * s.n));
      if (square === s.square) return;
      s.square = square;
      const x = square * s.size;
      if (instant || reduceMotion) {
        gsap.set(s.rook, { x, y: 0 });
      } else {
        // pequeño salto, como cuando movés una pieza
        gsap.to(s.rook, { x, duration: 0.35, ease: 'power2.inOut', overwrite: 'auto' });
        gsap.fromTo(s.rook, { y: 0 }, { y: -s.size * 0.3, duration: 0.17, ease: 'power1.out', yoyo: true, repeat: 1 });
      }
    });
  };

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      move();
      ticking = false;
    });
  }, { passive: true });
  window.addEventListener('resize', build);
  build();
}

/* ------------------------------------------------------------
   8. Easter egg: tocar el caballito del tablero abre una partida
   El código del ajedrez se descarga recién cuando alguien lo usa.
   Al salir, la posición queda dibujada en el tablero de la portada,
   y se guarda en el navegador para retomarla (incluso otro día).
   ------------------------------------------------------------ */
const SAVE_KEY = 'nf-partida';

function loadSavedGame() {
  try {
    return JSON.parse(localStorage.getItem(SAVE_KEY)) || null;
  } catch {
    return null;
  }
}

function saveGame(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    /* sin almacenamiento disponible: la partida dura mientras la página esté abierta */
  }
}

function drawHeroPieces(board, pieces, animate) {
  let layer = $('.board__pieces', board);
  if (!layer) {
    layer = document.createElement('div');
    layer.className = 'board__pieces';
    board.append(layer);
  }
  layer.innerHTML = '';
  const imgs = pieces.map(({ sq, piece }) => {
    const img = document.createElement('img');
    img.className = 'board__piece';
    img.src = `/piezas/${piece}.svg`;
    img.alt = '';
    img.style.left = `${'abcdefgh'.indexOf(sq[0]) * 12.5}%`;
    img.style.top = `${(8 - Number(sq[1])) * 12.5}%`;
    layer.append(img);
    return img;
  });
  if (animate && !reduceMotion && imgs.length) {
    gsap.from(imgs, { scale: 0, opacity: 0, duration: 0.4, ease: 'back.out(2)', stagger: { each: 0.015, from: 'random' } });
  }
}

function setupChessEasterEgg() {
  const button = $('.board__play');
  const board = $('.hero .board');
  if (!button || !board) return;

  const saved = loadSavedGame();
  if (saved?.pieces?.length) drawHeroPieces(board, saved.pieces, false);

  let gamePromise = null;
  const start = async () => {
    gamePromise ??= import('./chess-game.js').then((m) =>
      m.createChessGame({
        reduceMotion,
        savedPgn: saved?.pgn,
        onChange: saveGame,
        onClose: (pieces) => drawHeroPieces(board, pieces, true),
      })
    );
    const game = await gamePromise;
    game.open(board);
  };
  button.addEventListener('click', start);
  board.addEventListener('click', start);
}

/* ------------------------------------------------------------
   Arranque
   ------------------------------------------------------------ */
setupChessEasterEgg();
setupCheckers();
setupMail();
setupLightbox();
setupActiveNav();

if (!reduceMotion) {
  heroIntro();
  scrollAnimations();
  // recalcular posiciones cuando terminan de cargar fotos y fuentes
  window.addEventListener('load', () => ScrollTrigger.refresh());
}
