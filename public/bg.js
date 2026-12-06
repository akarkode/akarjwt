(() => {
  const canvas = document.getElementById("bg-nodes");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const palettes = {
    light: {
      node: "rgba(29, 78, 216, 0.22)",
      stroke: "rgba(47, 143, 232, 0.32)",
      line: [29, 78, 216, 0.15],
      pointer: [47, 143, 232, 0.22]
    },
    dark: {
      node: "rgba(107, 156, 232, 0.22)",
      stroke: "rgba(148, 163, 184, 0.26)",
      line: [148, 163, 184, 0.13],
      pointer: [107, 156, 232, 0.2]
    }
  };

  let w = 0;
  let h = 0;
  let dpr = 1;
  let nodes = [];
  let raf = 0;
  let lastTs = 0;
  let theme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  const pointer = { x: 0, y: 0, active: false };

  const rand = (min, max) => min + Math.random() * (max - min);

  const initNodes = () => {
    const count = Math.min(34, Math.max(16, Math.floor((w * h) / 48000)));
    nodes = [];
    for (let i = 0; i < count; i++) {
      const r = rand(2.2, 3.8);
      nodes.push({
        x: rand(r, Math.max(r + 1, w - r)),
        y: rand(r, Math.max(r + 1, h - r)),
        vx: rand(-0.26, 0.26),
        vy: rand(-0.26, 0.26),
        r
      });
    }
  };

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!nodes.length) {
      initNodes();
    } else {
      for (const n of nodes) {
        n.x = Math.min(Math.max(n.r, n.x), Math.max(n.r, w - n.r));
        n.y = Math.min(Math.max(n.r, n.y), Math.max(n.r, h - n.r));
      }
    }
  };

  const step = dt => {
    const linkDist = 148;
    const linkDist2 = linkDist * linkDist;
    const pointerDist = 175;
    const pointerDist2 = pointerDist * pointerDist;
    const maxSpeed = 0.52;

    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];

      if (pointer.active) {
        const dx = pointer.x - a.x;
        const dy = pointer.y - a.y;
        const d2 = dx * dx + dy * dy;
        if (d2 > 36 && d2 < pointerDist2) {
          const d = Math.sqrt(d2);
          const pull = (1 - d / pointerDist) * 0.011 * dt;
          a.vx += (dx / d) * pull;
          a.vy += (dy / d) * pull;
        }
      }

      const speed = Math.hypot(a.vx, a.vy);
      if (speed > maxSpeed) {
        a.vx = (a.vx / speed) * maxSpeed;
        a.vy = (a.vy / speed) * maxSpeed;
      }

      a.x += a.vx * dt;
      a.y += a.vy * dt;

      if (a.x - a.r < 0) {
        a.x = a.r;
        a.vx = Math.abs(a.vx);
      } else if (a.x + a.r > w) {
        a.x = w - a.r;
        a.vx = -Math.abs(a.vx);
      }
      if (a.y - a.r < 0) {
        a.y = a.r;
        a.vy = Math.abs(a.vy);
      } else if (a.y + a.r > h) {
        a.y = h - a.r;
        a.vy = -Math.abs(a.vy);
      }
    }

    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d2 = dx * dx + dy * dy;
        const minDist = a.r + b.r + 2;
        if (d2 > 0 && d2 < minDist * minDist) {
          const d = Math.sqrt(d2);
          const nx = dx / d;
          const ny = dy / d;
          const overlap = (minDist - d) * 0.5;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;
          const dvx = a.vx - b.vx;
          const dvy = a.vy - b.vy;
          const dot = dvx * nx + dvy * ny;
          if (dot > 0) {
            a.vx -= dot * nx;
            a.vy -= dot * ny;
            b.vx += dot * nx;
            b.vy += dot * ny;
          }
        }
      }
    }

    ctx.clearRect(0, 0, w, h);
    const pal = palettes[theme] || palettes.light;
    const [lr, lg, lb, la] = pal.line;
    const [pr, pg, pb, pa] = pal.pointer;
    ctx.lineWidth = 1;

    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < linkDist2) {
          const alpha = (1 - Math.sqrt(d2) / linkDist) * la;
          ctx.strokeStyle = `rgba(${lr}, ${lg}, ${lb}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }

      if (pointer.active) {
        const dx = pointer.x - a.x;
        const dy = pointer.y - a.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < pointerDist2) {
          const alpha = (1 - Math.sqrt(d2) / pointerDist) * pa;
          ctx.strokeStyle = `rgba(${pr}, ${pg}, ${pb}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.stroke();
        }
      }
    }

    ctx.fillStyle = pal.node;
    ctx.strokeStyle = pal.stroke;
    ctx.lineWidth = 1;
    for (const n of nodes) {
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  };

  const loop = ts => {
    const dt = lastTs ? Math.min(2.5, (ts - lastTs) / 16.667) : 1;
    lastTs = ts;
    step(dt);
    raf = requestAnimationFrame(loop);
  };

  const start = () => {
    if (raf || reduced.matches || document.hidden) return;
    lastTs = 0;
    raf = requestAnimationFrame(loop);
  };

  const stop = () => {
    if (!raf) return;
    cancelAnimationFrame(raf);
    raf = 0;
  };

  new MutationObserver(() => {
    theme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    if (reduced.matches) step(0);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("pointermove", e => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.active = true;
  }, { passive: true });
  window.addEventListener("pointerleave", () => {
    pointer.active = false;
  }, { passive: true });
  window.addEventListener("blur", () => {
    pointer.active = false;
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else start();
  });
  reduced.addEventListener("change", () => {
    if (reduced.matches) {
      stop();
      step(0);
    } else {
      start();
    }
  });

  resize();
  if (reduced.matches) {
    step(0);
  } else {
    start();
  }
})();
