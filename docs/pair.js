// Contrast between two colours, by the WCAG 2 formula, with Palette Lab's sample palettes.
(() => {
  const form = document.querySelector('[data-pair]');
  const card = form.querySelector('output');
  const [big, small] = card.children;
  const light = (hex) => {
    const [r, g, b] = [0, 2, 4].map((i) => {
      const v = parseInt(hex.slice(i, i + 2), 16) / 255;
      return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  form.addEventListener('change', (event) => {
    const colours = form.elements.set.value.split(' ');
    if (event.target.name === 'set') {
      for (const name of ['text', 'back']) {
        form.elements[name].forEach((input, i) => {
          input.parentElement.style.background = `#${colours[i]}`;
          input.setAttribute('aria-label', `#${colours[i]}`);
        });
      }
    }
    const text = colours[form.elements.text.value];
    const back = colours[form.elements.back.value];
    const [a, b] = [light(text), light(back)].sort((x, y) => y - x);
    const ratio = (a + 0.05) / (b + 0.05);
    // The verdict has its own black strip, so it stays readable when the pair is not.
    card.style.color = `#${text}`;
    card.style.background = `#${back}`;
    big.textContent = (Math.floor(ratio * 100) / 100).toFixed(2);
    small.textContent = ratio >= 7 ? 'AAA. Good for any text.' : ratio >= 4.5 ? 'AA. Good for body text.' : ratio >= 3 ? 'AA Large. Big text only.' : 'Fail. Try another pair.';
  });
})();
