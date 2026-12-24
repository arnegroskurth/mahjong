'use strict';

/** A short fireworks show on a full-screen canvas that doesn't block input. */
const Fireworks = (() => {
  const COLORS = ['#ffd76a', '#ff6b6b', '#6bd3ff', '#9dff8a', '#ff9ef5', '#ffb347', '#ffffff'];
  const GRAVITY = 1000;  // px/s² for rockets (rise in ~1 s)
  const SPARK_GRAVITY = 110;

  let canvas = null, g = null, raf = 0, last = 0;
  let rockets = [], sparks = [];
  let launchUntil = 0, nextLaunch = 0;

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  function ensureCanvas() {
    if (canvas) return;
    canvas = document.createElement('canvas');
    canvas.id = 'fireworks';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    g = canvas.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
  }

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function launch() {
    const w = innerWidth, h = innerHeight;
    const targetY = h * rand(0.12, 0.45);
    rockets.push({
      x: w * rand(0.15, 0.85),
      y: h + 5,
      vx: rand(-40, 40),
      vy: -Math.sqrt(2 * GRAVITY * (h + 5 - targetY)),
      color: pick(COLORS),
    });
  }

  function explode(r) {
    const scale = Math.min(innerWidth, innerHeight) / 700;
    const count = Math.round(rand(55, 85));
    const second = Math.random() < 0.4 ? pick(COLORS) : r.color;
    const ring = Math.random() < 0.3; // some bursts form a clean ring
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + rand(-0.05, 0.05);
      const speed = (ring ? rand(190, 210) : rand(50, 220)) * Math.max(0.6, scale);
      const life = rand(1.1, 1.8);
      sparks.push({
        x: r.x, y: r.y,
        vx: Math.cos(angle) * speed + r.vx * 0.3,
        vy: Math.sin(angle) * speed,
        life, maxLife: life,
        color: i % 2 ? second : r.color,
        size: rand(1.4, 2.4),
      });
    }
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (now < launchUntil && now >= nextLaunch) {
      launch();
      if (Math.random() < 0.3) launch();
      nextLaunch = now + rand(250, 650);
    }

    // Fade the previous frame to leave short trails over the (transparent) canvas.
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = 'rgba(0, 0, 0, 0.25)';
    g.fillRect(0, 0, innerWidth, innerHeight);
    g.globalCompositeOperation = 'lighter';

    rockets = rockets.filter(r => {
      r.vy += GRAVITY * dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      if (r.vy >= -30) { explode(r); return false; }
      g.fillStyle = r.color;
      g.beginPath();
      g.arc(r.x, r.y, 2.2, 0, Math.PI * 2);
      g.fill();
      return true;
    });

    const drag = Math.exp(-1.6 * dt);
    sparks = sparks.filter(s => {
      s.life -= dt;
      if (s.life <= 0) return false;
      s.vx *= drag;
      s.vy = s.vy * drag + SPARK_GRAVITY * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      const fade = s.life / s.maxLife;
      g.globalAlpha = fade * (Math.random() < 0.08 ? 0.4 : 1); // slight twinkle
      g.fillStyle = s.color;
      g.beginPath();
      g.arc(s.x, s.y, s.size * (0.5 + fade * 0.5), 0, Math.PI * 2);
      g.fill();
      return true;
    });
    g.globalAlpha = 1;

    if (now < launchUntil || rockets.length || sparks.length) {
      raf = requestAnimationFrame(frame);
    } else {
      stop();
    }
  }

  /** Runs the show for `duration` ms (plus the time the last sparks need to fade). */
  function start(duration = 6000) {
    if (reducedMotion()) return;
    ensureCanvas();
    const now = performance.now();
    launchUntil = now + duration;
    if (!raf) {
      last = now;
      launch();                       // first rocket right away, the next shortly after
      nextLaunch = now + rand(150, 300);
      raf = requestAnimationFrame(frame);
    }
  }

  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
    rockets = [];
    sparks = [];
    launchUntil = 0;
    if (g) {
      g.globalCompositeOperation = 'source-over';
      g.clearRect(0, 0, innerWidth, innerHeight);
    }
  }

  return { start, stop };
})();
