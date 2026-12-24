// Plays the steps StructuredKit reported for two saved replies. No model is involved.
// replay.json holds the text of both replies and what the package showed after each piece.
(() => {
  const demo = document.querySelector('.demo');
  const button = demo.querySelector('button');
  const status = demo.querySelector('.demo-status');
  const code = demo.querySelector('code');
  const why = demo.querySelector('.why');
  const rejected = why.innerHTML;
  const keys = ['t', 'm', 'l', 's', 'n'];
  const field = (key) => demo.querySelector(`[data-f=${key}]`);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let run = 0;
  let saved;

  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const say = (text) => { if (status.textContent !== text) status.textContent = text; };

  function reason(html, quiet) {
    why.innerHTML = html;
    why.classList.toggle('quiet', quiet);
  }

  function show(key, value) {
    const box = field(key);
    const empty = value === undefined || value === null || value.length === 0 || (key === 's' && value.length === 1 && !value[0]);
    box.classList.toggle('wait', empty);
    const dd = box.querySelector('dd');
    if (empty) {
      dd.innerHTML = '<i>waiting</i>';
    } else if (key === 's') {
      dd.replaceChildren(...value.map((step) => Object.assign(document.createElement('span'), { textContent: step })));
    } else {
      dd.textContent = key === 'm' ? `${value} min` : value;
    }
  }

  function clear() {
    for (const key of keys) {
      show(key);
      field(key).classList.remove('ok');
    }
    code.textContent = '';
  }

  function markQuote(text) {
    const at = text.indexOf('6" rounds') + 1;
    code.replaceChildren(text.slice(0, at), Object.assign(document.createElement('mark'), { textContent: '"' }), text.slice(at + 1));
  }

  // Hold the space of the longer reply, so the page below never moves.
  function reserve() {
    const pre = code.parentElement;
    pre.style.minHeight = '';
    code.textContent = saved.texts.reduce((a, b) => (a.length > b.length ? a : b));
    pre.style.minHeight = `${pre.offsetHeight}px`;
    const card = demo.querySelector('.card');
    card.style.minHeight = '';
    card.style.minHeight = `${card.offsetHeight}px`;
  }

  async function play() {
    const mine = ++run;
    const live = () => mine === run;
    button.textContent = 'Stop';
    saved ??= await fetch(demo.dataset.src).then((reply) => reply.json());
    let reply = 0;
    reserve();
    clear();
    say('Filling in');
    reason('<p><strong>Reply 1</strong></p><p>Each field waits as a blank block until there is something true to show.</p>', true);
    for (const frame of saved.frames) {
      if (!live()) return;
      if (frame.retry) {
        markQuote(saved.texts[0]);
        say('Rejected. The package asks again.');
        reason(rejected, false);
        await wait(4200);
        if (!live()) return;
        reply = 1;
        clear();
        say('Trying again');
        reason('<p><strong>Reply 2</strong></p><p>The model was told what was wrong with the first one.</p>', true);
        await wait(calm.matches ? 1200 : 400);
        continue;
      }
      if (frame.done) {
        say(`Done after ${frame.done} tries`);
        reason('<p><strong>Accepted</strong></p><p>This time the model wrote \\" for the inch mark. It also numbered the steps, which nobody asked for. Valid is not the same as correct.</p>', true);
        break;
      }
      for (const key of keys) if (key in frame) show(key, frame[key]);
      if (frame.ok) keys.forEach((key, i) => field(key).classList.toggle('ok', frame.ok[i] === '1'));
      code.textContent = saved.texts[reply].slice(0, frame.x);
      if (!calm.matches) await wait(60);
    }
    if (live()) button.textContent = 'Play again';
  }

  function stop() {
    run++;
    say('Stopped');
    button.textContent = 'Play from the start';
  }

  button.hidden = false;
  button.addEventListener('click', () => {
    if (button.textContent === 'Stop') return stop();
    play().catch(() => {
      stop();
      say('The replay could not be loaded.');
    });
  });
})();
