// Everything on the site that moves with the page. It only sets --p, a number from 0 to 1,
// and a few classes. The styles decide what that looks like. With reduced motion none of
// it runs, and the styles show each thing in its finished state.
(() => {
  const root = document.documentElement;
  const all = (query, from = document) => [...from.querySelectorAll(query)];
  const clamp = (n) => Math.min(1, Math.max(0, n));

  for (const button of all('[data-copy]')) {
    button.hidden = false;
    const label = button.textContent;
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
        button.textContent = 'Copied';
      } catch {
        button.textContent = 'Could not copy';
      }
      setTimeout(() => { button.textContent = label; }, 1800);
    });
  }

  const hero = document.querySelector('.hero');
  const work = document.querySelector('.work');
  const panels = work ? all('.panel', work) : [];
  let hold = 0; // How far the page scrolls while a finished panel stands still.
  // The opening and the panels can be hidden under the next one. Bring them back when their link gets the focus.
  hero?.addEventListener('focusin', (event) => {
    if (event.target.matches(':focus-visible')) scrollTo({ top: 0, behavior: 'instant' });
  });
  work?.addEventListener('focusin', (event) => {
    if (!event.target.matches(':focus-visible')) return;
    let top = work.getBoundingClientRect().top + scrollY;
    for (const panel of panels) {
      if (panel.contains(event.target)) return scrollTo({ top, behavior: 'instant' });
      top += panel.offsetHeight + hold;
    }
  });

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.classList.add('moves');

  // The contact heading rises word by word.
  for (const heading of all('[data-rise]')) {
    let n = 0;
    for (const node of [...heading.childNodes]) {
      if (node.nodeType !== 3) continue;
      const parts = document.createDocumentFragment();
      for (const word of node.textContent.split(/( )/)) {
        if (!word.trim()) { parts.append(word); continue; }
        const outer = Object.assign(document.createElement('span'), { className: 'w' });
        const inner = Object.assign(document.createElement('span'), { textContent: word });
        inner.style.setProperty('--n', n++);
        outer.append(inner);
        parts.append(outer);
      }
      node.replaceWith(parts);
    }
  }
  const seen = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in');
      seen.unobserve(entry.target);
    }
  }, { rootMargin: '0px 0px -12% 0px' });
  all('[data-rise],[data-in],.part,.text > *').forEach((element) => seen.observe(element));

  // Scroll. Measure everything first, then write.
  const scrubs = all('[data-scrub]');
  const skills = all('.can li');
  const bar = document.querySelector('.bar');
  const rider = document.querySelector('.rider');
  const curve = document.querySelector('.curve polyline')?.points;
  // On its own page the block rides the spring once, as the page opens.
  if (rider && !work) {
    const start = performance.now();
    (function ride(now) {
      const point = curve[Math.round(clamp((now - start - 250) / 1500) * 0.86 * (curve.length - 1))];
      rider.style.setProperty('--x', point.x / 1000);
      rider.style.setProperty('--y', point.y / 640);
      if (now - start < 1800) requestAnimationFrame(ride);
    })(start);
  }
  let last = scrollY;
  let queued = false;
  let before = 0;

  function measure() {
    hold = panels.length ? parseFloat(getComputedStyle(panels[0]).marginBottom) : 0;
    const under = document.querySelector('.bar').offsetHeight;
    if (hero) root.style.setProperty('--pin', `${Math.min(under, innerHeight - hero.offsetHeight)}px`);
  }

  // Drawings follow the scroll with a slight lag, so a mouse wheel doesn't make them jump.
  const shown = new Map();
  function ease(element, name, target, step) {
    const key = shown.get(element) ?? {};
    const from = key[name] ?? target;
    const next = Math.abs(target - from) < 0.0008 ? target : from + (target - from) * step;
    key[name] = next;
    shown.set(element, key);
    return next;
  }

  function frame(now = performance.now()) {
    queued = false;
    const step = 1 - Math.exp(-Math.min(50, now - before || 16) / 90);
    before = now;
    const high = innerHeight;
    const y = scrollY;
    const writes = [];
    let moving = false;
    const follow = (element, name, target) => {
      const value = ease(element, name, target, step);
      if (value !== target) moving = true;
      writes.push([element, name, value]);
      return value;
    };
    for (const element of scrubs) {
      const { top, height } = element.getBoundingClientRect();
      if (top > high * 1.2 || top + height < -high * 0.2) continue;
      const kind = element.dataset.scrub;
      const p = kind === 'grow' ? (high - top) / (high * 0.6)
        : kind === 'drift' ? (high * 0.8 - top) / (high * 0.7 + height * 0.4)
        : (high - top) / (high + height);
      follow(element, '--p', clamp(p));
    }
    if (panels.length) {
      let top = work.getBoundingClientRect().top;
      for (const panel of panels) {
        const height = panel.offsetHeight;
        // Finished exactly when the panel arrives. Then it holds.
        if (top < high * 1.2 && top > -(height + hold) * 1.1) {
          const p = follow(panel, '--p', clamp(1 - top / (high * 0.85)));
          follow(panel, '--out', clamp((-top - hold) / height));
          if (rider && panel.contains(rider)) {
            const point = curve[Math.round(p * 0.86 * (curve.length - 1))];
            writes.push([rider, '--x', point.x / 1000], [rider, '--y', point.y / 640]);
          }
        }
        top += height + hold;
      }
    }
    let lit = null;
    let nearest = Infinity;
    for (const line of skills) {
      const box = line.getBoundingClientRect();
      const away = Math.abs(box.top + box.height / 2 - high * 0.5);
      if (away < nearest) [nearest, lit] = [away, line];
    }
    writes.push([root, '--read', clamp(y / Math.max(1, root.scrollHeight - high))]);

    for (const [element, name, value] of writes) element.style.setProperty(name, value.toFixed(4));
    for (const line of skills) line.classList.toggle('lit', line === lit);
    if (Math.abs(y - last) > 6) {
      bar.classList.toggle('away', y > last && y > 200);
      last = y;
    }
    dispatchEvent(new Event('moved'));
    if (moving) queue();
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', () => { measure(); queue(); });
  bar.addEventListener('focusin', () => bar.classList.remove('away'));
  measure();
  frame();

  if (!matchMedia('(hover: hover)').matches) return;

  // Palette columns open up under the pointer.
  for (const panel of all('.panel')) {
    const columns = all('.cols b', panel);
    if (!columns.length) continue;
    panel.addEventListener('pointermove', (event) => {
      const x = event.clientX / innerWidth;
      columns.forEach((column, i) => { column.style.flexGrow = 1 + 1.2 * clamp(1 - Math.abs(x * 5 - i - 0.5) / 1.5); });
    });
    panel.addEventListener('pointerleave', () => columns.forEach((column) => { column.style.flexGrow = ''; }));
  }
})();
