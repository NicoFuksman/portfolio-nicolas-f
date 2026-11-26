// ============================================================
// Easter egg: una partida de ajedrez para dos jugadores
// (blancas y negras en la misma pantalla).
// Las reglas (movimientos legales, jaque, enroque, tablas…)
// las resuelve la librería chess.js.
// ============================================================
import { Chess } from 'chess.js';
import { gsap } from 'gsap';

const FILES = 'abcdefgh';
const NAMES = { p: 'peón', n: 'caballo', b: 'alfil', r: 'torre', q: 'dama', k: 'rey' };
const COLOR = { w: 'blanco', b: 'negro' };
const pieceSrc = (p) => `/piezas/${p.color}${p.type}.svg`;

export function createChessGame({ reduceMotion, savedPgn, onChange, onClose }) {
  const game = new Chess();
  // si había una partida guardada, la retomamos donde quedó
  if (savedPgn) {
    try {
      game.loadPgn(savedPgn);
    } catch {
      game.reset();
    }
  }
  let flipped = false;
  let selected = null;
  let busy = false;

  /* ---------- estructura ---------- */
  const dialog = document.createElement('dialog');
  dialog.className = 'game';
  dialog.setAttribute('aria-label', 'Partida de ajedrez');
  dialog.innerHTML = `
    <div class="game__panel">
      <header class="game__head">
        <div>
          <p class="game__eyebrow">Easter egg</p>
          <p class="game__status" aria-live="polite"></p>
        </div>
        <button class="game__close" type="button" aria-label="Cerrar la partida">×</button>
      </header>
      <div class="game__board-wrap">
        <div class="game__board">
          <div class="game__squares"></div>
          <div class="game__pieces" aria-hidden="true"></div>
          <div class="game__promo" hidden></div>
          <div class="game__end" hidden>
            <p class="game__end-text"></p>
            <button class="game__btn game__btn--main" type="button" data-act="reset">Jugar de nuevo</button>
          </div>
        </div>
      </div>
      <footer class="game__actions">
        <button class="game__btn" type="button" data-act="undo">↶ Deshacer</button>
        <button class="game__btn" type="button" data-act="flip">⇅ Girar tablero</button>
        <button class="game__btn" type="button" data-act="reset">↻ Reiniciar</button>
      </footer>
    </div>`;
  document.body.append(dialog);

  const $ = (s) => dialog.querySelector(s);
  const boardEl = $('.game__board');
  const squaresEl = $('.game__squares');
  const piecesEl = $('.game__pieces');
  const statusEl = $('.game__status');
  const promoEl = $('.game__promo');
  const endEl = $('.game__end');

  // 64 casillas (botones, para poder jugar también con teclado)
  const squareEls = {};
  for (let i = 0; i < 64; i++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'game__sq';
    squaresEl.append(btn);
  }

  /* ---------- posiciones ---------- */
  const cell = (sq) => {
    const f = FILES.indexOf(sq[0]);
    const r = Number(sq[1]);
    return flipped ? { col: 7 - f, row: r - 1 } : { col: f, row: 8 - r };
  };
  const squareAt = (col, row) => (flipped ? FILES[7 - col] + (row + 1) : FILES[col] + (8 - row));
  const place = (el, sq) => {
    const { col, row } = cell(sq);
    el.style.left = `${col * 12.5}%`;
    el.style.top = `${row * 12.5}%`;
  };

  /* ---------- dibujar ---------- */
  function renderSquares() {
    const last = game.history({ verbose: true }).at(-1);
    const inCheckKing = game.inCheck()
      ? game.board().flat().find((p) => p && p.type === 'k' && p.color === game.turn())?.square
      : null;
    const targets = selected ? game.moves({ square: selected, verbose: true }) : [];

    [...squaresEl.children].forEach((btn, i) => {
      const col = i % 8;
      const row = Math.floor(i / 8);
      const sq = squareAt(col, row);
      const piece = game.get(sq);
      squareEls[sq] = btn;
      btn.dataset.sq = sq;
      btn.className = 'game__sq' + ((col + row) % 2 ? ' is-dark' : '');
      if (last && (sq === last.from || sq === last.to)) btn.classList.add('is-last');
      if (sq === selected) btn.classList.add('is-selected');
      if (sq === inCheckKing) btn.classList.add('is-check');
      const t = targets.find((m) => m.to === sq);
      if (t) btn.classList.add(t.captured ? 'is-capture' : 'is-target');
      btn.setAttribute('aria-label', sq + (piece ? `, ${NAMES[piece.type]} ${COLOR[piece.color]}` : ''));
      // coordenadas en el borde del tablero
      btn.innerHTML =
        (col === 0 ? `<span class="game__rank" aria-hidden="true">${sq[1]}</span>` : '') +
        (row === 7 ? `<span class="game__file" aria-hidden="true">${sq[0]}</span>` : '');
    });
  }

  function renderPieces() {
    piecesEl.innerHTML = '';
    game.board().flat().forEach((p) => {
      if (!p) return;
      const img = document.createElement('img');
      img.className = 'game__piece';
      img.src = pieceSrc(p);
      img.alt = '';
      img.dataset.sq = p.square;
      place(img, p.square);
      piecesEl.append(img);
    });
  }

  function renderStatus() {
    const side = game.turn() === 'w' ? 'blancas' : 'negras';
    let text = `Juegan las ${side}`;
    let end = '';
    if (game.isCheckmate()) end = `¡Jaque mate! Ganan las ${game.turn() === 'w' ? 'negras' : 'blancas'}.`;
    else if (game.isStalemate()) end = 'Tablas por rey ahogado.';
    else if (game.isThreefoldRepetition()) end = 'Tablas por triple repetición.';
    else if (game.isInsufficientMaterial()) end = 'Tablas por material insuficiente.';
    else if (game.isDraw()) end = 'Tablas.';
    else if (game.inCheck()) text = `¡Jaque! Juegan las ${side}`;
    statusEl.textContent = end || text;
    endEl.hidden = !end;
    $('.game__end-text').textContent = end;
    $('[data-act="undo"]').disabled = game.history().length === 0;
  }

  // posición actual en formato simple: [{ sq: 'e4', piece: 'wp' }, …]
  const snapshot = () =>
    game.board().flat().filter(Boolean).map((p) => ({ sq: p.square, piece: p.color + p.type }));

  function render() {
    renderSquares();
    renderPieces();
    renderStatus();
    onChange?.({ pgn: game.pgn(), pieces: snapshot() });
  }

  /* ---------- jugar ---------- */
  const pieceEl = (sq) => piecesEl.querySelector(`[data-sq="${sq}"]`);

  function play(move) {
    busy = true;
    selected = null;
    const result = game.move(move);
    const moving = pieceEl(result.from);
    // pieza capturada (en "captura al paso" está en otra casilla)
    const capSq = result.flags.includes('e') ? result.to[0] + result.from[1] : result.to;
    const captured = result.captured ? pieceEl(capSq) : null;
    // en el enroque también se mueve la torre
    let rook = null;
    let rookTo = null;
    if (result.flags.includes('k') || result.flags.includes('q')) {
      const rank = result.from[1];
      const kingSide = result.flags.includes('k');
      rook = pieceEl((kingSide ? 'h' : 'a') + rank);
      rookTo = (kingSide ? 'f' : 'd') + rank;
    }

    const done = () => {
      busy = false;
      render();
    };
    if (reduceMotion) return done();

    moving.style.zIndex = 3;
    const tl = gsap.timeline({ onComplete: done });
    const to = cell(result.to);
    tl.to(moving, { left: `${to.col * 12.5}%`, top: `${to.row * 12.5}%`, duration: 0.28, ease: 'power2.inOut' }, 0);
    if (captured) tl.to(captured, { scale: 0.3, opacity: 0, duration: 0.25, ease: 'power2.in' }, 0.1);
    if (rook) {
      const rt = cell(rookTo);
      tl.to(rook, { left: `${rt.col * 12.5}%`, top: `${rt.row * 12.5}%`, duration: 0.28, ease: 'power2.inOut' }, 0.05);
    }
    tl.fromTo(moving, { scale: 1 }, { scale: 1.12, duration: 0.14, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 0);
  }

  function askPromotion(from, to) {
    const color = game.turn();
    const { col, row } = cell(to);
    promoEl.innerHTML = '';
    promoEl.style.left = `${col * 12.5}%`;
    promoEl.style.top = row < 4 ? `${row * 12.5}%` : `${(row - 3) * 12.5}%`;
    promoEl.style.flexDirection = row < 4 ? 'column' : 'column-reverse';
    ['q', 'r', 'b', 'n'].forEach((type) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'game__promo-btn';
      b.setAttribute('aria-label', `Coronar ${NAMES[type]}`);
      b.innerHTML = `<img src="${pieceSrc({ color, type })}" alt="" />`;
      b.addEventListener('click', () => {
        promoEl.hidden = true;
        play({ from, to, promotion: type });
      });
      promoEl.append(b);
    });
    promoEl.hidden = false;
    promoEl.querySelector('button').focus();
  }

  squaresEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.game__sq');
    if (!btn || busy || !promoEl.hidden || game.isGameOver()) return;
    const sq = btn.dataset.sq;
    const piece = game.get(sq);

    if (selected) {
      const move = game.moves({ square: selected, verbose: true }).find((m) => m.to === sq);
      if (move) {
        if (move.promotion) return askPromotion(selected, sq);
        return play({ from: selected, to: sq });
      }
    }
    // seleccionar (o deseleccionar) una pieza propia
    selected = piece && piece.color === game.turn() && sq !== selected ? sq : null;
    renderSquares();
    if (selected && !reduceMotion) {
      gsap.fromTo(pieceEl(sq), { y: 0 }, { y: -6, duration: 0.12, yoyo: true, repeat: 1 });
    }
  });

  dialog.addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (!act || busy) return;
    selected = null;
    promoEl.hidden = true;
    if (act === 'undo') {
      game.undo();
      render();
    }
    if (act === 'flip') {
      flipped = !flipped;
      if (reduceMotion) return render();
      gsap.to(boardEl, {
        rotate: 180, duration: 0.45, ease: 'power2.in',
        onComplete: () => {
          render();
          gsap.set(boardEl, { rotate: 0 });
        },
      });
    }
    if (act === 'reset') {
      game.reset();
      render();
      dropPieces();
    }
  });

  $('.game__close').addEventListener('click', () => close());
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });

  /* ---------- abrir y cerrar ---------- */
  function dropPieces() {
    if (reduceMotion) return;
    const pieces = [...piecesEl.children];
    gsap.from(pieces, {
      y: (i, el) => (game.get(el.dataset.sq).color === 'w' ? 1 : -1) * 120,
      opacity: 0,
      scale: 0.6,
      duration: 0.5,
      ease: 'back.out(1.8)',
      stagger: { each: 0.025, from: 'center' },
    });
  }

  function open(fromEl) {
    render();
    dialog.showModal();
    document.documentElement.classList.add('is-playing');
    if (reduceMotion) return;
    // el tablero "sale" del tablero de la portada y se endereza
    const a = fromEl.getBoundingClientRect();
    const b = boardEl.getBoundingClientRect();
    gsap.fromTo(boardEl,
      {
        x: a.left + a.width / 2 - (b.left + b.width / 2),
        y: a.top + a.height / 2 - (b.top + b.height / 2),
        scale: a.width / b.width,
        rotate: -6,
      },
      { x: 0, y: 0, scale: 1, rotate: 0, duration: 0.8, ease: 'expo.out', clearProps: 'transform' }
    );
    gsap.from(['.game__head', '.game__actions'].map((s) => $(s)), { opacity: 0, y: 12, duration: 0.5, delay: 0.35 });
    piecesEl.style.visibility = 'hidden';
    gsap.delayedCall(0.45, () => {
      piecesEl.style.visibility = '';
      dropPieces();
    });
  }

  function close() {
    const finish = () => {
      dialog.close();
      document.documentElement.classList.remove('is-playing');
      onClose?.(snapshot());
    };
    if (reduceMotion) return finish();
    gsap.to(dialog, { opacity: 0, duration: 0.25, onComplete: () => { finish(); gsap.set(dialog, { opacity: 1 }); } });
  }

  return { open };
}
