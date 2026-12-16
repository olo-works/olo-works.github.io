// ── Custom cursor ──────────────────────────────────────────────────────────
// Total rewrite, period-first rather than a cleanup of the old design.
// The old dot+halo pair is gone — a second element orbiting the cursor is
// itself a modern (2010s+) web convention; no era-authentic UI paired a
// cursor with a trailing ring. Real cursors from that period were a single
// flat sprite with a fixed hotspot at the tip, not centered on the pointer.
//
// This is a single solid triangle, built with the classic CSS border-arrow
// trick (a genuinely old technique — borders meeting at angles to fake a
// shape, long since replaced by clip-path in modern practice). No easing,
// no transitions anywhere — state changes cut instantly, the way menu
// cursors of that era actually behaved.
const cur  = document.getElementById('cursor');
const ring = document.getElementById('cursor-ring');

const isTouchDevice = window.matchMedia('(hover: none) and (pointer: coarse)').matches;

if (cur && !isTouchDevice) {

  // The old markup includes a #cursor-ring element from the shared page
  // template — not used by this design, so it's just hidden rather than
  // requiring every page's HTML to be edited.
  if (ring) ring.style.display = 'none';

  const cursorStyle = document.createElement('style');
  cursorStyle.textContent = `
    #cursor {
      pointer-events: none;
      position: fixed;
      z-index: 9999;
      width: 0;
      height: 0;
      top: 0;
      left: 0;
    }
  `;
  document.head.appendChild(cursorStyle);

  const HOVER_SELECTOR = 'a, button, [role="button"], .tool-logo, .map-city-pin, .discipline-col, .interest-card, .lang-item, .img-item, .carousel-slide, .lightbox-trigger, .lb-img, .module-bleed img, .module-process-step img, .module-detail-grid img, .module-diptych-item img, .module-family-item img, #lang-bar-btn';

  // Flat right-pointing triangle via border trick. Tip sits at the actual
  // pointer position (translate(0,-50%) — hotspot at the point, not center).
  function setDefaultShape() {
    cur.style.borderTop    = '8px solid transparent';
    cur.style.borderBottom = '8px solid transparent';
    cur.style.borderLeft   = '14px solid var(--teal)';
    cur.style.borderRight  = '0';
    cur.style.transform    = 'translate(0,-50%)';
    cur.style.background   = 'transparent';
  }

  // Hover state: larger, filled solid — an instant cut, not a grown/eased
  // version of the same shape. Reads as "this row is selected."
  function setHoverShape() {
    cur.style.borderTop    = '12px solid transparent';
    cur.style.borderBottom = '12px solid transparent';
    cur.style.borderLeft   = '21px solid var(--teal)';
    cur.style.borderRight  = '0';
    cur.style.transform    = 'translate(0,-50%)';
    cur.style.background   = 'transparent';
  }

  let hovering = false;
  setDefaultShape();

  // 1:1 tracking, no interpolation/lag of any kind. The last position is
  // kept across pages, so the cursor doesn't jump to the corner on load.
  let lastPos = null;
  function placeCursor(x, y) {
    lastPos = [x, y];
    cur.style.left = x + 'px';
    cur.style.top  = y + 'px';
    cur.style.display = '';
  }
  const savedPos = JSON.parse(sessionStorage.getItem('cursorPos') || 'null');
  if (savedPos) placeCursor(savedPos[0], savedPos[1]);
  else cur.style.display = 'none';

  document.addEventListener('mousemove', e => placeCursor(e.clientX, e.clientY));
  // Outside the page the system cursor takes over, so ours steps aside.
  document.documentElement.addEventListener('mouseleave', () => {
    lastPos = null;
    cur.style.display = 'none';
  });
  window.addEventListener('pagehide', () => {
    sessionStorage.setItem('cursorPos', JSON.stringify(lastPos));
  });

  // Dragging a link or image natively would bring the system cursor back.
  document.addEventListener('dragstart', e => e.preventDefault());

  // Press feedback is an instant size drop, not an eased scale.
  document.addEventListener('mousedown', () => {
    if (hovering) {
      cur.style.borderTop    = '9px solid transparent';
      cur.style.borderBottom = '9px solid transparent';
      cur.style.borderLeft   = '17px solid var(--teal)';
    } else {
      cur.style.borderTop    = '7px solid transparent';
      cur.style.borderBottom = '7px solid transparent';
      cur.style.borderLeft   = '12px solid var(--teal)';
    }
  });
  document.addEventListener('mouseup', () => {
    hovering ? setHoverShape() : setDefaultShape();
  });

  document.addEventListener('mouseover', e => {
    if (e.target.closest(HOVER_SELECTOR)) {
      hovering = true;
      setHoverShape();
    }
  });
  document.addEventListener('mouseout', e => {
    if (e.target.closest(HOVER_SELECTOR)) {
      hovering = false;
      setDefaultShape();
    }
  });

} else if (ring) {
  ring.style.display = 'none';
}

// ── Rail ───────────────────────────────────────────────────────────────────
const rail = document.getElementById('rail');
if (rail) {
  if (sessionStorage.getItem('railOpen') === 'true') {
    rail.classList.add('rail-open');
  }
  rail.addEventListener('mouseenter', () => {
    sessionStorage.setItem('railOpen', 'true');
    rail.classList.add('rail-open');
  });
  rail.addEventListener('mouseleave', () => {
    setTimeout(() => {
      if (!rail.matches(':hover')) {
        sessionStorage.setItem('railOpen', 'false');
        rail.classList.remove('rail-open');
      }
    }, 300);
  });
}

// ── Mobile nav ────────────────────────────────────────────────────────────
document.querySelectorAll('.mob-item').forEach(item => {
  item.addEventListener('click', function(e) {
    const href    = this.getAttribute('href');
    const current = document.querySelector('.mob-item.active');
    if (current === this) return;
    e.preventDefault();
    if (current) current.classList.remove('active');
    this.classList.add('active');
    document.documentElement.classList.add('page-leaving');
    setTimeout(() => { window.location.href = href; }, 400);
  });
});

// ── Page transitions ──────────────────────────────────────────────────────
// Fade the content out (see .page-leaving in style.css), then navigate. The
// next page fades itself in with CSS alone.
const LEAVE_MS = 220;

document.addEventListener('click', e => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const link = e.target.closest('a[href]');
  if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
  const url = new URL(link.href, location.href);
  if (url.origin !== location.origin) return; // external links, mailto:
  if (url.hash && url.pathname === location.pathname && url.search === location.search) return;
  e.preventDefault();
  document.documentElement.classList.add('page-leaving');
  setTimeout(() => { location.href = url.href; }, LEAVE_MS);
});

// Back/forward can restore a page exactly as it was left: faded out.
window.addEventListener('pageshow', () => {
  document.documentElement.classList.remove('page-leaving');
});

// ── Background color between pages ────────────────────────────────────────
// Every page can have its own palette: blend from the previous page's colors
// to this page's instead of switching abruptly.
(function blendPageColors() {
  const root = document.documentElement;
  const VARS = ['--teal', '--bg', '--white', '--line'];
  const DURATION = 1200;
  const EASE = [.45, .05, .55, .95]; // cubic-bezier

  // Same result as CSS cubic-bezier(): find the curve point at time x by
  // bisection, return its progress.
  function ease(x) {
    const at = (a, b, s) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3;
    let lo = 0, hi = 1;
    for (let i = 0; i < 20; i++) {
      const mid = (lo + hi) / 2;
      if (at(EASE[0], EASE[2], mid) < x) lo = mid; else hi = mid;
    }
    return at(EASE[1], EASE[3], (lo + hi) / 2);
  }

  function parse(color) {
    const c = color.trim();
    if (c[0] === '#') {
      const h = c.length === 4 ? c.slice(1).replace(/./g, '$&$&') : c.slice(1);
      return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)).concat(1);
    }
    const n = (c.match(/[\d.]+/g) || []).map(Number);
    return [n[0], n[1], n[2], n[3] === undefined ? 1 : n[3]];
  }

  const styles = getComputedStyle(root);
  const to = VARS.map(v => parse(styles.getPropertyValue(v)));

  function play() {
    const from = JSON.parse(sessionStorage.getItem('pageColors') || 'null');
    sessionStorage.setItem('pageColors', JSON.stringify(to));
    if (!from || JSON.stringify(from) === JSON.stringify(to)) return;

    const paint = t => VARS.forEach((v, i) => {
      const c = to[i].map((end, k) => from[i][k] + (end - from[i][k]) * t);
      root.style.setProperty(v, `rgba(${c.slice(0, 3).map(Math.round).join(',')},${c[3]})`);
    });
    const start = performance.now();
    paint(0);
    requestAnimationFrame(function tick(now) {
      const t = Math.min(Math.max((now - start) / DURATION, 0), 1);
      if (t < 1) { paint(ease(t)); requestAnimationFrame(tick); }
      else VARS.forEach(v => root.style.removeProperty(v));
    });
  }

  play();
  window.addEventListener('pageshow', e => { if (e.persisted) play(); });
})();
