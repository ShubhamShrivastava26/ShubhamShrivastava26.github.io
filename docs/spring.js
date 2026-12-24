// Motion Lab's spring: a damped oscillator with unit mass, solved exactly.
(() => {
  const box = document.querySelector('[data-spring]');
  const [damping, stiffness] = box.querySelectorAll('input');
  const [dampingOut, stiffnessOut] = box.querySelectorAll('label output');
  const line = box.querySelector('polyline');
  const rider = box.querySelector('.graph b');
  const say = box.querySelector('[role=status]');
  const code = box.querySelector('code');
  const button = box.querySelector('button');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const names = {
    damping: { 0.2: 'HighBouncy', 0.5: 'MediumBouncy', 0.75: 'LowBouncy', 1: 'NoBouncy' },
    stiffness: { 10000: 'High', 1500: 'Medium', 400: 'MediumLow', 200: 'Low', 50: 'VeryLow' },
  };
  let z = 0.6;
  let k = 380;
  let running = 0;

  function away(t) {
    const w = Math.sqrt(k);
    if (Math.abs(z - 1) < 1e-6) return Math.exp(-w * t) * (-1 - w * t);
    if (z < 1) {
      const d = w * Math.sqrt(1 - z * z);
      return Math.exp(-z * w * t) * (-Math.cos(d * t) - ((z * w) / d) * Math.sin(d * t));
    }
    const root = Math.sqrt(z * z - 1);
    const r1 = -w * (z - root);
    const r2 = -w * (z + root);
    const c1 = r2 / (r1 - r2);
    return c1 * Math.exp(r1 * t) + (-1 - c1) * Math.exp(r2 * t);
  }
  function settle() {
    let last = 0;
    for (let ms = 0; ms <= 10000; ms++) if (Math.abs(away(ms / 1000)) >= 0.001) last = ms;
    return Math.min(last + 1, 10000);
  }
  const high = (t) => 560 - (1 + away(t)) * 410;
  let time = 522;

  function update() {
    z = +damping.value;
    const raw = 50 * Math.exp(Math.log(200) * +stiffness.value);
    const step = 10 ** (Math.floor(Math.log10(raw)) - 1);
    k = Math.min(10000, Math.max(50, Math.round(raw / step) * step));
    time = settle();
    const over = z < 1 ? Math.exp((-Math.PI * z) / Math.sqrt(1 - z * z)) : 0;
    line.setAttribute('points', [...Array(201)].map((_, i) => `${i * 5},${high((i / 200) * (time / 1000) * 1.1).toFixed(1)}`).join(' '));
    dampingOut.textContent = z;
    stiffnessOut.textContent = k.toLocaleString('en');
    stiffness.setAttribute('aria-valuetext', k);
    code.textContent = `spring(\n    dampingRatio = ${names.damping[z] ? `Spring.DampingRatio${names.damping[z]}` : `${z}f`},\n    stiffness = ${names.stiffness[k] ? `Spring.Stiffness${names.stiffness[k]}` : `${k}f`},\n)`;
    return `Settles in ${time.toLocaleString('en')} ms, ${over ? `${Math.round(over * 100)}% overshoot` : 'no overshoot'}`;
  }
  function play() {
    say.textContent = update();
    const mine = ++running;
    if (calm.matches) return;
    const start = performance.now();
    (function tick(now) {
      if (mine !== running) return;
      const t = Math.max(0, now - start) / 1000;
      const done = t * 1000 >= time;
      rider.style.top = `${(done ? 150 : high(t)) / 6}%`;
      if (!done) requestAnimationFrame(tick);
    })(start);
  }
  for (const input of [damping, stiffness]) {
    input.addEventListener('input', () => { update(); });
    input.addEventListener('change', play);
  }
  button.hidden = false;
  button.addEventListener('click', play);
  update();
})();
