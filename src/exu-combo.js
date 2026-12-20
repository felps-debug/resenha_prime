// O traço é local à tela: os atributos já compartilhados pela call dizem quem usa a moldura.
export function comboPairs(people) {
  const sorted = [...people].sort((a, b) => a.id.localeCompare(b.id));
  return sorted.slice(1).map((person, i) => [sorted[i], person]);
}

export function comboPath(a, b) {
  const ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  const bx = b.left + b.width / 2, by = b.top + b.height / 2;
  const dx = bx - ax, dy = by - ay, length = Math.hypot(dx, dy);
  if (length < (a.width + b.width) / 2 + 4) return '';
  const ux = dx / length, uy = dy / length;
  const x1 = ax + ux * a.width * 0.55, y1 = ay + uy * a.height * 0.55;
  const x2 = bx - ux * b.width * 0.55, y2 = by - uy * b.height * 0.55;
  const bend = Math.min(16, length * 0.04);
  return `M${x1} ${y1} Q${(2 * x1 + x2) / 3 - uy * bend} ${(2 * y1 + y2) / 3 + ux * bend} ${(x1 + 2 * x2) / 3} ${(y1 + 2 * y2) / 3} T${x2} ${y2}`;
}

export function attachExuCombo(stage) {
  const avatars = [...stage.querySelectorAll('[data-exu-avatar]')]
    .map(el => ({ id: el.dataset.exuAvatar, el }));
  const pairs = comboPairs(avatars);
  if (!pairs.length) return;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.classList.add('exu-combo');
  svg.setAttribute('aria-hidden', 'true');
  const lines = pairs.map(() => {
    const group = document.createElementNS(ns, 'g');
    for (const name of ['glow', 'line', 'spark']) {
      const path = document.createElementNS(ns, 'path');
      path.setAttribute('class', `exu-combo-${name}`);
      group.append(path);
    }
    svg.append(group);
    return group;
  });
  stage.append(svg);
  const update = () => {
    if (!svg.isConnected) return;
    const visible = stage.getBoundingClientRect();
    pairs.forEach(([a, b], i) => {
      const one = a.el.getBoundingClientRect(), two = b.el.getBoundingClientRect();
      const inside = r => r.width && r.height && r.right > visible.left && r.left < visible.right && r.bottom > visible.top && r.top < visible.bottom;
      const d = inside(one) && inside(two) ? comboPath(one, two) : '';
      for (const path of lines[i].children) path.setAttribute('d', d);
    });
    setTimeout(update, 180);
  };
  requestAnimationFrame(update);
}
