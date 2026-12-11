// Alphabet jump rail for the board.
//
// A slim A-Z (+ #) strip on the right edge. Tap a letter, or slide a finger /
// the mouse along the strip, to jump to the first title starting with that
// letter. Letters with no titles on screen are dimmed. The letter for
// whatever is currently at the top of the viewport is highlighted.
//
// Everything is derived from the cards already on the page, so it follows
// whatever search / filter / sort is active. It only shows up once there are
// enough titles on screen for an index to be worth having.
//
// initAlphaRail() can be called again after the results are swapped by live
// search; it removes the previous scroll/resize listeners first.
(function () {
  function init() {
  if (window.__alphaRailTeardown) { window.__alphaRailTeardown(); window.__alphaRailTeardown = null; }
  document.body.classList.remove('has-alpha-rail');

  var rail = document.getElementById('alpha-rail');
  var grid = document.querySelector('.dashboard__grid');
  if (!rail || !grid) return;

  var MIN_CARDS = 8;
  var cards = Array.prototype.slice.call(grid.querySelectorAll('.stub'));
  if (cards.length < MIN_CARDS) return;

  var LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').concat('#');
  var navbar = document.querySelector('.navbar');
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // First letter of a title. Accents are folded (Édith -> E); digits, symbols
  // and non-Latin scripts all go under "#".
  function initialOf(title) {
    var t = (title || '').trim();
    if (!t) return '#';
    var c = t.charAt(0).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
    return /^[A-Z]$/.test(c) ? c : '#';
  }

  var firstByLetter = {};
  var cardLetters = cards.map(function (card) {
    var titleEl = card.querySelector('.stub__title');
    var letter = initialOf(titleEl ? titleEl.textContent : '');
    if (!firstByLetter[letter]) firstByLetter[letter] = card;
    return letter;
  });

  // ---- build the strip ----
  var buttons = {};
  LETTERS.forEach(function (letter) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'alpha-rail__letter';
    b.textContent = letter;
    b.dataset.letter = letter;
    var what = letter === '#' ? 'a number or symbol' : letter;
    if (firstByLetter[letter]) {
      b.setAttribute('aria-label', 'Jump to titles starting with ' + what);
    } else {
      b.disabled = true;
      b.setAttribute('aria-label', 'No titles starting with ' + what);
    }
    rail.appendChild(b);
    buttons[letter] = b;
  });
  rail.classList.add('is-ready');
  document.body.classList.add('has-alpha-rail');

  // ---- jumping ----
  var flashed = null;
  var flashTimer = null;

  function flash(card) {
    if (flashed) flashed.classList.remove('stub--flash');
    clearTimeout(flashTimer);
    void card.offsetWidth; // restart the animation if it's the same card
    card.classList.add('stub--flash');
    flashed = card;
    flashTimer = setTimeout(function () {
      card.classList.remove('stub--flash');
      if (flashed === card) flashed = null;
    }, 1500);
  }

  // After a jump, keep the *tapped* letter highlighted. Cards sit in a
  // multi-column grid, so the first card in the landing row often starts with
  // an earlier letter than the one you tapped (tap P, row starts at K).
  // The pin holds until the page has landed and you then scroll away.
  var pin = null;

  function jumpTo(letter, instant) {
    var card = firstByLetter[letter];
    if (!card) return;
    var offset = (navbar ? navbar.offsetHeight : 0) + 16; // clear the sticky navbar
    var maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    var top = card.getBoundingClientRect().top + window.pageYOffset - offset;
    var target = Math.min(Math.max(0, top), Math.max(0, maxScroll));
    var animate = !(instant || reduceMotion);
    pin = { letter: letter, y: target, until: performance.now() + (animate ? 1200 : 150) };
    window.scrollTo({ top: target, behavior: animate ? 'smooth' : 'auto' });
    setCurrent(letter);
    if (!instant) flash(card);
  }

  function letterFromPoint(x, y) {
    var el = document.elementFromPoint(x, y);
    var btn = el && el.closest ? el.closest('.alpha-rail__letter') : null;
    return btn && rail.contains(btn) ? btn.dataset.letter : null;
  }

  // Pointer events cover mouse, touch and pen: press to jump, keep holding
  // and slide to scrub through the alphabet (instant jumps while sliding,
  // then the landing card is highlighted when you let go).
  var dragging = false;
  var moved = false;
  var lastLetter = null;

  function handlePoint(e, instant) {
    var letter = letterFromPoint(e.clientX, e.clientY);
    if (!letter || letter === lastLetter) return;
    lastLetter = letter;
    jumpTo(letter, instant);
  }

  rail.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragging = true;
    moved = false;
    lastLetter = null;
    try { rail.setPointerCapture(e.pointerId); } catch (err) { /* not critical */ }
    handlePoint(e, false);
    e.preventDefault();
  });

  rail.addEventListener('pointermove', function (e) {
    if (!dragging) return;
    var before = lastLetter;
    handlePoint(e, true);
    if (lastLetter !== before) moved = true;
  });

  function endDrag() {
    if (!dragging) return;
    dragging = false;
    if (moved && lastLetter && firstByLetter[lastLetter]) flash(firstByLetter[lastLetter]);
    lastLetter = null;
  }
  rail.addEventListener('pointerup', endDrag);
  rail.addEventListener('pointercancel', endDrag);

  // Keyboard: Enter / Space on a focused letter fires a click with detail 0.
  rail.addEventListener('click', function (e) {
    if (e.detail !== 0) return; // real pointer clicks are handled above
    var btn = e.target.closest && e.target.closest('.alpha-rail__letter');
    if (btn && !btn.disabled) jumpTo(btn.dataset.letter, false);
  });

  // ---- highlight the letter currently at the top of the screen ----
  var current = null;
  var ticking = false;

  function setCurrent(letter) {
    if (letter === current) return;
    if (current && buttons[current]) buttons[current].classList.remove('is-current');
    if (buttons[letter]) buttons[letter].classList.add('is-current');
    current = letter;
  }

  function updateCurrent() {
    ticking = false;
    if (pin) {
      var settled = Math.abs(window.pageYOffset - pin.y) <= 3;
      if (settled || performance.now() < pin.until) {
        setCurrent(pin.letter);
        return;
      }
      pin = null; // the user scrolled away from where the jump landed
    }
    var line = (navbar ? navbar.offsetHeight : 0) + 24;
    // Cards are in DOM order top -> bottom, so a binary search finds the first
    // one still below the line without measuring every card on each scroll.
    var lo = 0;
    var hi = cards.length - 1;
    var found = cards.length - 1;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      if (cards[mid].getBoundingClientRect().bottom > line) {
        found = mid;
        hi = mid - 1;
      } else {
        lo = mid + 1;
      }
    }
    setCurrent(cardLetters[found]);
  }

  function requestUpdate() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateCurrent);
    }
  }

  window.addEventListener('scroll', requestUpdate, { passive: true });
  window.addEventListener('resize', requestUpdate);
  window.__alphaRailTeardown = function () {
    window.removeEventListener('scroll', requestUpdate);
    window.removeEventListener('resize', requestUpdate);
  };
  updateCurrent();
  }

  window.initAlphaRail = init;
  init();
})();
