// Mesh Studio's "Sunrise" starter, with the app's own points, colours and drift maths.
// A canvas stands in for SwiftUI's MeshGradient, so the blend is close, not identical.
(() => {
  const colours = ['#FF5F6D', '#FF8C69', '#FFC371', '#F857A6', '#FF7E79', '#FFD194', '#7B2FF7', '#C850C0', '#FFB88C']
    .map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
  const gap = 0.02;

  // A smooth curve through three values, at t from 0 to 2.
  function through(a, b, c, t) {
    const first = t < 1;
    const [p0, p1, p2, p3] = first ? [2 * a - b, a, b, c] : [a, b, c, 2 * c - b];
    const u = first ? t : t - 1;
    return p1 + 0.5 * u * (p2 - p0 + u * (2 * p0 - 5 * p1 + 4 * p2 - p3 + u * (3 * (p1 - p2) + p3 - p0)));
  }

  function wave(index, time) {
    const phase = index * 2.399963;
    return [
      Math.sin(time * 1.3 + phase) * 0.6 + Math.sin(time * 0.7 + phase * 1.7) * 0.4,
      Math.cos(time * 1.1 + phase * 1.3) * 0.6 + Math.cos(time * 0.5 + phase * 0.9) * 0.4,
    ];
  }

  for (const mesh of document.querySelectorAll('[data-mesh]')) {
    const canvas = mesh.querySelector('canvas');
    const pen = canvas.getContext('2d');
    const base = [...Array(9)].map((_, i) => [(i % 3) / 2, Math.floor(i / 3) / 2]);
    base[4] = [0.62, 0.42];
    const free = base.map((_, i) => [i % 3 === 1, Math.floor(i / 3) === 1]);
    const real = mesh.dataset.mesh === 'edit';
    const dots = base.map((_, i) => {
      if (!free[i][0] && !free[i][1]) return null;
      const dot = document.createElement(real ? 'button' : 'i');
      if (real) dot.type = 'button';
      mesh.append(dot);
      return dot;
    });
    let time = 0;

    function draw() {
      const points = base.map(([x, y], i) => {
        const [dx, dy] = real ? [0, 0] : wave(i, time);
        const radius = 0.5 * 0.35 * 0.9;
        return [x + (free[i][0] ? dx * radius : 0), y + (free[i][1] ? dy * radius : 0)];
      });
      const { width, height } = canvas;
      const steps = 44;
      const at = (pick, u, v) => {
        const row = [0, 3, 6].map((r) => through(pick(r), pick(r + 1), pick(r + 2), u));
        return through(row[0], row[1], row[2], v);
      };
      const spot = [];
      for (let j = 0; j <= steps; j++) {
        for (let i = 0; i <= steps; i++) {
          const u = (i / steps) * 2;
          const v = (j / steps) * 2;
          spot.push([at((k) => points[k][0], u, v) * width, at((k) => points[k][1], u, v) * height]);
        }
      }
      for (let j = 0; j < steps; j++) {
        for (let i = 0; i < steps; i++) {
          const u = ((i + 0.5) / steps) * 2;
          const v = ((j + 0.5) / steps) * 2;
          pen.fillStyle = `rgb(${[0, 1, 2].map((c) => Math.max(0, Math.min(255, Math.round(at((k) => colours[k][c], u, v))))).join()})`;
          const n = j * (steps + 1) + i;
          const corners = [spot[n], spot[n + 1], spot[n + steps + 2], spot[n + steps + 1]];
          const xs = corners.map((p) => p[0]);
          const ys = corners.map((p) => p[1]);
          const left = Math.min(...xs);
          const top = Math.min(...ys);
          pen.fillRect(left - 0.6, top - 0.6, Math.max(...xs) - left + 1.2, Math.max(...ys) - top + 1.2);
        }
      }
      dots.forEach((dot, i) => {
        if (!dot) return;
        dot.style.left = `${points[i][0] * 100}%`;
        dot.style.top = `${points[i][1] * 100}%`;
        if (real) dot.setAttribute('aria-label', `Point in row ${Math.floor(i / 3) + 1}, column ${(i % 3) + 1}, ${Math.round(points[i][0] * 100)}% across, ${Math.round(points[i][1] * 100)}% down`);
      });
    }

    // The app's rule: edge points stay on their edge, and no point may pass its neighbour.
    function move(i, x, y) {
      const between = (value, low, high) => Math.min(high - gap, Math.max(low + gap, value));
      if (free[i][0]) base[i][0] = between(x, base[i - 1][0], base[i + 1][0]);
      if (free[i][1]) base[i][1] = between(y, base[i - 3][1], base[i + 3][1]);
      draw();
    }

    if (real) {
      dots.forEach((dot, i) => {
        if (!dot) return;
        dot.addEventListener('pointerdown', (event) => dot.setPointerCapture(event.pointerId));
        dot.addEventListener('pointermove', (event) => {
          if (!dot.hasPointerCapture(event.pointerId)) return;
          const box = mesh.getBoundingClientRect();
          move(i, (event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height);
        });
        dot.addEventListener('keydown', (event) => {
          const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
          if (!step) return;
          event.preventDefault();
          move(i, base[i][0] + step[0] * 0.03, base[i][1] + step[1] * 0.03);
        });
      });
    } else {
      // It drifts as the page scrolls and as the pointer moves over it, never by itself.
      const panel = mesh.closest('.panel');
      const drift = () => {
        const box = panel.getBoundingClientRect();
        if (box.top > innerHeight || box.bottom < 0) return;
        const style = panel.style;
        const next = 1 + 3.2 * (+style.getPropertyValue('--p') + +style.getPropertyValue('--out')) + 1.6 * +style.getPropertyValue('--mx') + 1.2 * +style.getPropertyValue('--my');
        if (Math.abs(next - time) < 0.004) return;
        time = next;
        draw();
      };
      addEventListener('moved', drift);
      panel.addEventListener('pointermove', () => requestAnimationFrame(drift));
      time = 1;
    }
    draw();
  }
})();
