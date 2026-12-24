// A drawing of a recording in chunks. Nothing is recorded.
(() => {
  const reel = document.querySelector('[data-reel]');
  const button = document.querySelector('.play .controls button');
  const say = document.querySelector('.reel-say');
  const files = document.querySelector('.files');
  const total = 12;
  const bars = 6;
  const chunks = [...Array(total)].map((_, c) => {
    const chunk = document.createElement('b');
    for (let i = 0; i < bars; i++) {
      const n = c * bars + i;
      const bar = document.createElement('i');
      bar.style.setProperty('--h', (0.2 + 0.8 * Math.abs(Math.sin(n * 0.37) * Math.cos(n * 0.13)) * (0.65 + 0.35 * Math.sin(n * 2.1) ** 2)).toFixed(2));
      chunk.append(bar);
    }
    return chunk;
  });
  reel.replaceChildren(...chunks);

  let at = 0;
  let timer;
  let state = 'ready';
  const saved = () => Math.floor(at / bars);
  const length = (n) => { const s = n * 15; return s < 60 ? `${s} seconds` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`; };
  const count = (n) => (n === 1 ? '1 chunk' : `${n} chunks`);

  function list() {
    const name = (n) => `chunk-${String(n).padStart(6, '0')}`;
    const lines = [...Array(saved())].map((_, i) => Object.assign(document.createElement('div'), { textContent: `${name(i + 1)}.m4a` }));
    if (state === 'recording' || state === 'crashed') lines.push(Object.assign(document.createElement('div'), { textContent: `${name(saved() + 1)}.partial.m4a` }));
    if (state === 'crashed') { const last = lines.pop(); const bad = Object.assign(document.createElement('span'), { className: 'bad', textContent: last.textContent }); last.replaceChildren(bad); lines.push(last); }
    files.replaceChildren(...lines);
  }
  function set(next, label, text) {
    state = next;
    button.textContent = label;
    say.textContent = text;
    list();
  }
  function record() {
    at = 0;
    for (const chunk of chunks) chunk.className = '';
    for (const bar of reel.querySelectorAll('i')) bar.className = '';
    set('recording', 'Pull the plug', 'Recording. Every finished block is already safe.');
    timer = setInterval(() => {
      chunks[Math.floor(at / bars)].children[at % bars].className = 'on';
      at++;
      if (at === total * bars) {
        clearInterval(timer);
        return set('done', 'Record again', `Stopped safely. All ${total} chunks are saved.`);
      }
      if (at % bars === 0) list();
    }, 120);
  }
  function crash() {
    clearInterval(timer);
    chunks[saved()].classList.add('lost');
    set('crashed', 'Open the app again', saved() ? `Crashed. ${count(saved())} safe, and one half written.` : 'Crashed before the first chunk was finished.');
  }
  function recover() {
    chunks[saved()].classList.add('gone');
    set('back', 'Record again', saved() ? `Recovered ${length(saved())} of audio in ${count(saved())}.` : 'Nothing was finished, so there is nothing to recover.');
  }
  button.hidden = false;
  button.addEventListener('click', () => ({ recording: crash, crashed: recover }[state] ?? record)());
})();
