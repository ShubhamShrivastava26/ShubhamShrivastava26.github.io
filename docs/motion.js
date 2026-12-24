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

  const work = document.querySelector('.work');
  const panels = work ? all('.panel', work) : [];
  // A panel can be hidden under the next one. Bring it back when its link gets the focus.
  work?.addEventListener('focusin', (event) => {
    if (!event.target.matches(':focus-visible')) return;
    let top = work.getBoundingClientRect().top + scrollY;
    for (const panel of panels) {
      if (panel.contains(event.target)) return scrollTo({ top, behavior: 'instant' });
      top += panel.offsetHeight;
    }
  });

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.classList.add('moves');

  // Headings rise word by word.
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

  function frame() {
    queued = false;
    const high = innerHeight;
    const y = scrollY;
    const writes = [];
    for (const element of scrubs) {
      const { top, height } = element.getBoundingClientRect();
      if (top > high * 1.2 || top + height < -high * 0.2) continue;
      const kind = element.dataset.scrub;
      const p = kind === 'leave' ? -top / height
        : kind === 'grow' ? (high - top) / (high * 0.6)
        : kind === 'drift' ? (high * 0.8 - top) / (high * 0.7 + height * 0.4)
        : (high - top) / (high + height);
      writes.push([element, '--p', clamp(p)]);
    }
    if (panels.length) {
      let top = work.getBoundingClientRect().top;
      for (const panel of panels) {
        const height = panel.offsetHeight;
        if (top < high && top > -height * 1.1) {
          const p = clamp((high * 0.75 - top) / (high * 0.95));
          writes.push([panel, '--p', p], [panel, '--out', clamp(-top / height)]);
          if (rider && panel.contains(rider)) {
            const point = curve[Math.round(p * (curve.length - 1))];
            writes.push([rider, '--x', point.x / 1000], [rider, '--y', point.y / 640]);
          }
        }
        top += height;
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
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  bar.addEventListener('focusin', () => bar.classList.remove('away'));
  frame();

  if (!matchMedia('(hover: hover)').matches) return;

  // The headline is one variable font. Letters near the pointer lose weight.
  const title = document.querySelector('.hero h1');
  title?.addEventListener('pointerenter', () => {
    title.setAttribute('aria-label', title.textContent.trim().replace(/\s+/g, ' '));
    for (const line of all('.line > span', title)) {
      line.setAttribute('aria-hidden', 'true');
      line.replaceChildren(...[...line.textContent].map((letter) =>
        Object.assign(document.createElement('span'), { textContent: letter, className: 'l' })));
    }
    const letters = all('.l', title);
    let at = null;
    const weigh = () => {
      const boxes = letters.map((letter) => letter.getBoundingClientRect());
      const reach = innerWidth * 0.13;
      letters.forEach((letter, i) => {
        const away = at ? Math.hypot(boxes[i].left + boxes[i].width / 2 - at.x, (boxes[i].top + boxes[i].height / 2 - at.y) * 1.2) : reach;
        letter.style.fontWeight = Math.round(750 - 350 * (1 - clamp(away / reach)));
      });
    };
    title.addEventListener('pointermove', (event) => { at = { x: event.clientX, y: event.clientY }; requestAnimationFrame(weigh); });
    title.addEventListener('pointerleave', () => { at = null; requestAnimationFrame(weigh); });
  }, { once: true });

  // Panels know where the pointer is.
  for (const panel of panels) {
    const columns = all('.cols b', panel);
    panel.addEventListener('pointermove', (event) => {
      const x = event.clientX / innerWidth;
      panel.style.setProperty('--mx', x.toFixed(3));
      panel.style.setProperty('--my', (event.clientY / innerHeight).toFixed(3));
      columns.forEach((column, i) => { column.style.flexGrow = 1 + 2.4 * clamp(1 - Math.abs(x * 5 - i - 0.5) / 1.5); });
    });
    panel.addEventListener('pointerleave', () => columns.forEach((column) => { column.style.flexGrow = ''; }));
  }
})();
