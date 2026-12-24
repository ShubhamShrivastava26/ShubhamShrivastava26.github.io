// A small version of Fetchbox's flat tree: a list of lines, each with its depth and the
// line where its branch ends. Folding a branch skips to that end.
(() => {
  const tree = document.querySelector('[data-tree]');
  const say = document.querySelector('.tree-path');
  const data = JSON.parse(tree.textContent);
  const lines = [];
  (function add(value, name, path, depth) {
    const branch = value !== null && typeof value === 'object';
    const line = { depth, path, branch, open: true, end: 0, text: name ? `${name}: ${branch ? '{ }' : JSON.stringify(value)}` : '{ }' };
    lines.push(line);
    if (branch) for (const [key, inner] of Object.entries(value)) add(inner, key, path ? `${path}.${key}` : key, depth + 1);
    line.end = lines.length;
  })(data, '', '', 0);

  const cell = (text) => Object.assign(document.createElement('span'), { textContent: text });
  const head = document.createElement('div');
  head.className = 'tree-row tree-head';
  head.append(Object.assign(cell('Line'), { style: 'text-align:left' }), cell('Depth'), cell('Ends'));
  for (const [i, line] of lines.entries()) {
    line.row = document.createElement('div');
    line.row.className = 'tree-row';
    line.button = Object.assign(document.createElement('button'), { type: 'button', textContent: line.text });
    line.button.style.setProperty('--d', line.depth);
    if (line.branch) line.button.setAttribute('aria-expanded', 'true');
    line.button.addEventListener('click', () => {
      for (const other of lines) other.button.removeAttribute('aria-current');
      line.button.setAttribute('aria-current', 'true');
      if (line.branch) {
        line.open = !line.open;
        line.button.setAttribute('aria-expanded', line.open);
        show();
      }
      const where = line.path || 'The whole reply';
      say.textContent = !line.branch ? where : line.open ? `${where}, open` : `${where}, folded. Skipped to line ${line.end}.`;
    });
    line.row.append(line.button, cell(line.depth), cell(line.end));
  }
  function show() {
    let i = 0;
    for (const line of lines) line.row.hidden = true;
    while (i < lines.length) {
      lines[i].row.hidden = false;
      i = lines[i].branch && !lines[i].open ? lines[i].end : i + 1;
    }
  }
  tree.replaceChildren(head, ...lines.map((line) => line.row));
  show();
})();
