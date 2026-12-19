import { init, act, update, render } from './frame-universes.js';
export { init, act, update };
// Camadas transparentes do perfil-reativo. O avatar continua sendo o elemento nativo.
const sprites = { 0: ['web', 426, 346], 1: ['cloud', 530, 246], 2: ['kitty', 92, 384] };
sprites[24] = sprites[0];
sprites[25] = ['metal', 0, 0];
const images = new Map();
export function prepare(k) {
  if (!sprites[k]) return;
  if (!images.has(k)) {
    const img = new Image();
    img.src = '/frames/' + sprites[k][0] + (k === 25 ? '.jpg' : '.png');
    images.set(k, img);
  }
  return images
    .get(k)
    .decode()
    .catch(() => {});
}
const { cos: C, sin: S, PI } = Math,
  T = 2 * PI,
  rand = (i) => Math.abs(S(i * 17.74) * 7631) % 1;
function flourish(fx, c, k, a, t, v, l, point, pose, rep, circle, line, light, glint, flower, path) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  if (v > 0.008) {
    const rad = c.createRadialGradient(0, 0, 56, 0, 0, 79 + v * 17);
    rad.addColorStop(0, a + 'cd');
    rad.addColorStop(0.38, a + '44');
    rad.addColorStop(1, a + '00');
    c.globalAlpha = v * 0.58;
    circle(0, 0, 98, rad);
    c.globalAlpha = 0.85 * v;
    circle(0, 0, 57.6, '#ffffff', 1.2 + v * 1.6);
    rep(32, (i, u) => {
      let q = u + 0.015 * S(t * 6 + i),
        r = 60 + v * (6 + 20 * rand(i + 45)) * (0.7 + 0.3 * C(t * 5 + i));
      pose(C(q) * r, S(q) * r, q, 1, () =>
        circle(0, 0, 0.8 + v * 3 * rand(i), i % 3 ? a : '#ffffff', 0, 0.65),
      );
    });
  }
  c.globalAlpha = 1;
  if (l >= 1) {
    rep(12, (i, u) => {
      let q = u + t * 0.33,
        r = 78 + 7 * S(3 * q + t) + v * 9;
      const x = r * C(q),
        y = r * S(q);
      if (k === 2 && i % 3 === 0) flower(x, y, 0.26 + v * 0.17, q);
      else if (k === 0) {
        let [x, y] = point(i, 1);
        glint(x, y, 1.1 + v * 1.4);
      } else glint(x, y, 1.3 + 1.4 * C(i + t * 2) ** 2 + v * 1.6, a);
    });
  }
  if (l >= 2) {
    rep(3, (i, u) => {
      let q = t * 0.68 + u;
      for (let j = 0; j < 22; j++) {
        let d = q - 0.021 * j,
          r = 85 + 4 * S(d * 4) + 5 * v;
        c.globalAlpha = (1 - j / 22) ** 2 * 0.72;
        circle(r * C(d), r * S(d), 1.8 + v, a);
      }
      c.globalAlpha = 0.94;
      glint((85 + 4 * S(q * 4) + 5 * v) * C(q), (85 + 4 * S(q * 4) + 5 * v) * S(q), 2.4 + v * 1.2);
    });
  }
  if (l >= 3) {
    rep(36, (i, u) => {
      let q = u - 0.12 * t;
      pose(0, 0, q, 1, () => {
        c.globalAlpha = 0.42 + 0.29 * C(t * 2 + i);
        if (i % 3)
          line(
            [
              [91, 0],
              [94 + 3 * v, 0],
            ],
            a,
            1.4,
          );
        else path('M88 0L94 -2.7L101 0L94 2.7Z', a, 1.1);
      });
    });
    c.globalAlpha = 1;
  }
  if (l === 4) {
    rep(6, (i, u) =>
      pose(0, 0, u + 0.22 * t, 1, () => {
        c.beginPath();
        c.arc(0, 0, 98 + 3 * v, 0.08, 0.9);
        c.strokeStyle = a + 'bd';
        c.lineWidth = 1.3;
        c.stroke();
        pose(98 + 3 * v, 0, 0, 1, () => {
          if (k === 1 || k === 2) return flower(0, 0, 0.51, t);
          if (k === 6 || k === 11) return path('M-5 7Q-12 -2 4 -16Q0 -4 6 1Q9 8 -5 7', a);
          if (k === 8 || k === 0) return path('M-6 0L0 -12L6 0L0 12Z', a, 1.6);
          light(0, 0, 10, a + 'aa');
          path('M-8 0L0 -5L8 0L0 5Z', a);
          path('M-8 0L0 -5L4 0Z', '#fff');
        });
      }),
    );
  }
  let dt = fx.phase - fx.changed;
  if (dt < 0.75 && dt >= 0) {
    c.globalAlpha = 0.6 * (1 - dt) ** 2;
    circle(0, 0, 57 + 48 * (1 - (1 - dt) ** 3), a, 3);
    rep(19, (i, u) => glint(C(u) * (55 + dt * 51), S(u) * (55 + dt * 51), 5 * (1 - dt)));
  }
  c.restore();
}
export function draw(el, k, fx, thumb = false) {
  const c = el.getContext('2d'),
    d = el.width / 224,
    t = thumb ? 0.55 : (fx.phase * T) / 6,
    v = thumb ? 0 : fx.energy,
    l = thumb ? 0 : fx.level;
  c.setTransform(d, 0, 0, d, 112 * d, 112 * d);
  c.clearRect(-112, -112, 224, 224);
  function pose(x, y, a, s, fn) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.scale(s, s);
    fn();
    c.restore();
  }
  function rep(n, fn) {
    for (let i = 0; i < n; i++) fn(i, (i * T) / n);
  }
  function paint(color, w) {
    if (w) {
      c.strokeStyle = color;
      c.lineWidth = w;
      c.stroke();
    } else {
      c.fillStyle = color;
      c.fill();
    }
  }
  function circle(x, y, r, col, w = 0, h = r) {
    c.beginPath();
    c.ellipse(x, y, r, h, 0, 0, T);
    paint(col, w);
  }
  function path(p, col, w = 0) {
    const v = new Path2D(p);
    if (w) {
      c.lineWidth = w;
      c.strokeStyle = col;
      c.stroke(v);
    } else {
      c.fillStyle = col;
      c.fill(v);
    }
  }
  function line(pts, col, w) {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    paint(col, w);
  }
  function light(x, y, r, col) {
    let g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(1, col.slice(0, 7) + '00');
    circle(x, y, r, g);
  }
  function glint(x, y, s, col = '#ffffff') {
    if (s <= 0) return;
    pose(x, y, 0, s, () => {
      light(0, 0, 3, col + '99');
      path('M-1 0Q0 0 0 -1.7Q0 0 1 0Q0 0 0 1.7Q0 0 -1 0', col);
    });
  }
  function cut(id, x, y, p) {
    c.save();
    c.translate(-x, -y);
    c.clip(new Path2D(p));
    const img = images.get(k);
    if (img?.naturalWidth) c.drawImage(img, ...sprites[k].slice(1));
    c.restore();
  }
  function medal(y, color) {
    pose(0, y, 0, 1, () => {
      path('M-18 -5L-9 0L0 -11L9 0L18 -5L10 6L0 15L-10 6Z', '#171321');
      path('M-17 -4L-7 2L0 12L7 2L17 -4L10 6L0 15L-10 6Z', '#ffda91');
      path('M0 -8L7 1L0 10L-7 1Z', color);
      path('M0 -8L0 5L-7 1Z', '#ffffff88');
      glint(-2, 0, 2 + S(4 * t));
    });
  }
  function flower(x, y, s, a) {
    pose(x, y, a, s, () => {
      rep(5, (_, u) =>
        pose(0, 0, u, 1, () => {
          path('M0 0C-13 -9 -7 -19 0 -15C7 -19 13 -9 0 0', '#ff99c2');
          path('M0 0Q-7 -10 0 -14Q7 -10 0 0', '#ffe2ef');
        }),
      );
      circle(0, 0, 3, '#ffae38');
    });
  }
  if (k === 15) return;
  if (k >= 16) {
    const s = fx.live,
      pictures = [null, null, null, images.get(25)];
    if (!s || s.id !== k - 16) return;
    const f = thumb ? { level: 3, energy: 0.42, pointer: { near: false, a: 0 } } : fx;
    if (thumb) {
      s.t = 1;
      s.echo = 0.4;
      s.dist = 2;
      s.tension = 0.38;
    }
    c.lineCap = 'round';
    c.lineJoin = 'round';
    for (let front of [false, true]) {
      if (front && s.id > 1) break;
      c.save();
      c.beginPath();
      c.rect(-112, -112, 224, 224);
      c.moveTo(front ? 32 : 56.1, 0);
      c.arc(0, 0, front ? 32 : 56.1, 0, T);
      c.clip('evenodd');
      render(s, f, { c, pose, rep, circle, path, line, light, glint, cut, pictures }, front);
      c.restore();
    }
    return;
  }

  c.save();
  c.beginPath();
  c.rect(-112, -112, 224, 224);
  c.arc(0, 0, 56.1, 0, T);
  c.clip('evenodd');
  let a = [
    '#e5323e',
    '#a6eaff',
    '#ff89bc',
    '#97dbfa',
    '#8dbcd3',
    '#6ee7ff',
    '#ff6c22',
    '#f73e4b',
    '#9d95cb',
    '#30e4ad',
    '#ffc95b',
    '#ff533b',
    '#61aaff',
    '#fff2b4',
    '#c088ff',
  ][k];
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.shadowColor = a;
  c.shadowBlur = d * 6;
  circle(0, 0, 58, a, 1.6);
  c.shadowBlur = 0;
  let point;
  if (k === 0) {
    point = (i, s) => {
      let u = (i * T) / 15 + 0.09 * S(t * 2 + (i * T) / 15),
        r = (76 + v * 9 + l + 5 * C(((i * T) / 15) * 5) + 2 * S(t * 3 + (i * T) / 15)) * s;
      return [C(u) * r, S(u) * r];
    };
    rep(15, (i) => {
      line([[0, 0], point(i, 1.07)], '#c8e3ff', 0.88);
      for (let j of l >= 2 ? [0.76, 0.88, 1] : [0.84, 1]) {
        let [x, y] = point(i, j),
          [X, Y] = point(i + 1, j);
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo((x + X) * 0.423, (y + Y) * 0.423, X, Y);
        paint('#e9faff', 1.12);
      }
      let [x, y] = point(i, 1);
      glint(x, y, 3.6 * Math.max(0, C(t * 2 - (i * T) / 15)) ** 18);
    });
    let x = -68 + 2 * C(t * 2),
      y = 40 - v * 10 + 3 * S(2 * t);
    line(
      [
        [x + 22, y + 18],
        [-97, -14 + 5 * S(t)],
        [-72, -56],
      ],
      '#fffc',
      1.3,
    );
    pose(x, y, 0.08 * S(2 * t), 0.77, () => {
      c.scale(-1, 1);
      cut(
        1,
        469,
        396,
        'M499 353 Q478 343 475 363L472 376L454 370L447 370L442 382L430 389L431 394L444 392L454 386L458 382L473 395L457 408L445 415L436 414L435 423L444 426L461 419L481 402L492 405L475 407L466 436L470 442L499 422Z',
      );
      c.translate(-469, -396);
      path('M499 351L499 423', '#eeffff', 1.5);
      path('M499 358Q509 371 518 363M499 381Q509 390 520 379M499 405Q509 410 516 398', '#bcd6ec', 1);
      path('M499 422L520 379L500 351', '#edf8ff', 1);
    });
    pose(0, 64, 0.09 * S(t * 3), 1, () => {
      for (let j of [-1, 1]) {
        c.save();
        c.scale(j, 1);
        rep(4, (i) =>
          line(
            [
              [1, 0],
              [9, i * 4 - 8],
              [15, i * 8 - 13],
              [12, i * 9 - 12],
            ],
            '#ff2d44',
            1.8,
          ),
        );
        c.restore();
      }
      circle(0, 0, 4, '#ff2341', 0, 9);
    });
  }
  if (k === 1) {
    let cols = ['#ff9dbd', '#ffd583', '#feffb5', '#a7ffdc', '#9fe3ff', '#c6abff'];
    cols.forEach((color, i) => {
      c.beginPath();
      c.arc(0, 0, 60 + (3 + 0.95 * v) * i, PI - 0.36, T + 0.36);
      paint(color, 3.8);
    });
    rep(2, (i) => {
      let x = i ? 62 : -62;
      rep(8, (j) => {
        let z = j * 2.4;
        circle(x + 13 * C(z), 24 + 8 * S(z) + 3 * S(t * 2 + i), 10, '#e6ddff');
        circle(x + 13 * C(z), 21 + 8 * S(z) + 3 * S(t * 2 + i), 9, '#fff');
      });
    });
    pose(0, -74 - 11 * v + 3 * S(t * 2), 0.07 * C(t * 2), 0.55, () =>
      cut(
        2,
        613,
        292,
        'M533 265Q537 241 567 252L592 265Q612 255 636 269Q683 241 691 266Q695 288 653 285Q656 298 643 303Q658 318 632 316L627 334L615 329L589 329L580 334L578 314Q558 311 573 300L570 284Q534 286 533 265Z',
      ),
    );
  }
  if (k === 2) {
    rep(2, (i) => {
      c.save();
      c.scale(i ? 1 : -1, 1);
      path('M12 -56Q46 -93 55 -78Q64 -65 52 -28L41 -45Z', '#fff');
      path('M32 -56Q50 -80 51 -68L49 -42Z', '#ffbdd7');
      rep(3, (j) =>
        line(
          [
            [55, j * 8 - 5],
            [77, j * 11 - 11],
          ],
          '#fff',
          2,
        ),
      );
      c.restore();
    });
    rep(10, (i) => {
      let u = 1.24 + i * 0.26;
      flower(65 * C(u), 65 * S(u), 0.4 + 0.32 * rand(i) + 0.45 * v, i + t * 0.2);
    });
    pose(51, 59 + v * 8 + 2 * C(t * 3), 0.08 * S(3 * t), 1.33, () =>
      cut(
        1,
        114,
        404,
        'M94 407L100 401L99 390L107 388L119 391Q131 389 132 399L129 410L125 415L124 422L114 419L109 424L103 420L100 414Z',
      ),
    );
    flower(43, -57, 1.01, 0.16 * S(3 * t));
    flower(26, -63, 0.65, 1);
  }
  if (k === 3 || k === 6 || k === 13) {
    for (let j of [-1, 1]) {
      c.save();
      c.scale(j, 1);
      pose(46, 34, -0.04 + 0.08 * S(2 * t) + 0.11 * v, 0.82 + 0.15 * v + 0.014 * l, () => {
        rep(12, (i) => {
          let end = 58 - i * 2.4,
            y = -110 + i * 8.6 + S(2 * t - i * 0.18) * 4,
            base = i * 1.8 - 6;
          let p =
            'M0 ' +
            base +
            ' Q12 ' +
            y * 0.72 +
            ' ' +
            end +
            ' ' +
            y +
            ' Q' +
            (end - 5) +
            ' ' +
            (y + 33) +
            ' 0 ' +
            (base + 6) +
            'Z';
          path(p, '#151525', 3);
          path(
            p,
            k === 6 ? (i % 2 ? '#ffc153' : '#ff5217') : k === 13 ? '#fff5d1' : i % 2 ? '#e6f8ff' : '#509ac8',
          );
          path('M2 ' + base + 'Q25 ' + y * 0.4 + ' ' + (end - 5) + ' ' + (y + 10), '#41203577', 1);
        });
      });
      c.restore();
    }
    medal(61, a);
    if (k === 13) {
      circle(0, -71 + 3 * S(2 * t), 35, '#ffe894', 2, 8);
      circle(0, -74 + 3 * S(2 * t), 37, '#fffbdc', 1, 8);
    }
    if (k === 6)
      rep(48 + l * 9, (i) => {
        let u = ((t / T) * 2 + rand(i)) % 1;
        circle(C(i) * 71 + 4 * S(u * 9 + i), 56 - u * 127, (1.8 + v * 2) * (1 - u), '#ffab37');
      });
  }
  if (k === 4) {
    circle(0, 0, 68, '#b3e2ff', 0.7);
    rep(16 + l * 2, (i) => {
      let u = i * 2.4 + t * (i % 2 ? 1 : 2),
        r = 68 + 15 * rand(i) + v * 10;
      pose(C(u) * r, S(u) * r, C(u) * 0.72, 0.38 + 0.36 * rand(i + 12), () => {
        for (let j of [-1, 1]) {
          c.save();
          c.scale(j, 1);
          let h = 20 * S(10 * t + i);
          path('M0 1L9 ' + h + 'L29 ' + (h - 3) + 'L18 ' + (h + 2) + 'L21 ' + (h + 5) + 'L5 5Z', '#050810');
          c.restore();
        }
        circle(0, 1, 3, '#050810', 0, 7);
      });
    });
  }
  if (k === 5) {
    rep(34 + l * 3, (i, u) =>
      pose(0, 0, u, 1, () => {
        let r = 63 + rand(i) * 19 + v * (7 + rand(i + 3) * 13) + S(3 * t + i) * 4;
        path('M55 0L62 -8L' + r + ' -4L64 7Z', '#369bde');
        path('M55 0L' + r + ' -4L63 3Z', '#dfffff');
      }),
    );
    rep(3, (_, u) =>
      pose(0, 0, u + t * 2, 1, () => {
        path('M-76 -9Q-53 -104 52 -55Q-42 -97 -76 -9', '#fff');
        glint(52, -55, 4);
      }),
    );
  }
  if (k === 7) {
    rep(2, (i) => {
      let u = t * (i ? 1 : -1);
      pose(0, 0, u, 1, () => {
        rep(32, (j, v) =>
          pose(0, 0, v, 1, () => {
            line(
              [
                [63 + 8 * i, 0],
                [65 + 8 * i, j % 2 ? 2 : 5],
              ],
              '#ffd286',
              1,
            );
          }),
        );
      });
    });
    pose(0, -65 - v * 10 + 2 * S(t * 2), 0, 0.9, () => {
      path('M-53 -16Q0 -6 53 -16L47 -8Q0 -1 -47 -8Z', '#1e1723');
      path('M-49 -8H49V-3H-49ZM-38 4H38V9H-38ZM-32 -4H-25L-29 36H-37ZM32 -4H25L29 36H37Z', a);
      path('M-5 -4H5V7H-5Z', '#ffd880');
    });
    medal(62, a);
  }
  if (k === 8) {
    rep(39 + l * 2, (i, u) =>
      pose(0, 0, u, 1, () => {
        let l = 16 + 21 * v + 16 * S(3 * t + i);
        path('M54 -8Q77 -6 58 ' + (-l - 15) + 'Q66 -12 59 8Z', '#060511');
        path('M61 2Q71 -8 58 ' + (-l - 15), '#a399bd', 0.84);
      }),
    );
    rep(2, (i) => {
      c.save();
      c.scale(i ? -1 : 1, 1);
      path('M4 -57Q32 -61 48 -85Q53 -49 17 -53Z', '#fff');
      c.restore();
    });
  }
  if (k === 9) {
    rep(115, (i, u) => {
      let z = t + u,
        r = 65 + v * 10 + 6 * S(z * 6 - t * 3);
      pose(C(z) * r, S(z) * r, z, 0.42 + i / 150, () => {
        path('M-8 2L-4 -11L0 -17L5 -11L9 1Z', '#ffd987');
        circle(0, 0, 9, '#0d5e54');
        circle(-2, 1, 6, i % 2 ? '#2dc6a2' : '#209585');
        line(
          [
            [-6, -3],
            [0, 3],
            [6, -3],
          ],
          '#bcffe2',
          1,
        );
      });
    });
    pose(C(t) * (65 + v * 10), S(t) * (65 + v * 10), t, 1, () => {
      path('M-12 -5L-16 -30L-4 -14L0 -24L5 -14L17 -30L12 -5Z', '#ffcc69');
      path('M-14 -12L0 -7L14 -12L9 11L0 23L-9 11Z', '#0ba886');
      for (let i of [-1, 1]) {
        circle(i * 7, 0, 3, '#ffffab');
        line(
          [
            [i * 3, 14],
            [i * 16, 24],
            [i * 23, 17],
          ],
          '#fff2ac',
          1.1,
        );
      }
    });
  }
  if (k === 10) {
    pose(0, -59 - v * 9 + 2 * S(2 * t), 0, 1, () => {
      path('M-35 6L-44 -22L-23 -9L-19 -27L-10 -15L0 -36L10 -15L19 -27L23 -9L44 -22L35 6Z', '#ffcd56');
      path('M-35 5L0 -32L35 5Z', '#fff3a4');
      medal(-9, '#da1944');
    });
    rep(26, (_, u) => circle(61 * C(u), 61 * S(u), 2.4, '#ffce67'));
    medal(61, '#ef4141');
  }
  if (k === 11) {
    for (let i of [-1, 1]) {
      c.save();
      c.scale(i, 1);
      pose(42, -36, 0.08 * S(t * 2) + 0.29 * v, 1, () => {
        path('M-24 -14Q-13 -42 22 -52Q34 -13 14 13Z', '#fff4dd');
        path('M-13 -18L19 -45L14 0Z', '#ec3822');
      });
      rep(5, (j) =>
        pose(58, 8 + j * 8, j * 0.31 - 0.5, 0.72, () => {
          path('M0 0Q11 -30 46 -31Q18 -22 21 4Q15 31 0 53Z', '#fa481b');
          path('M0 0Q16 -29 43 -29Q14 -26 9 19Z', '#ffd462');
        }),
      );
      c.restore();
    }
    medal(61, '#ec3512');
  }
  if (k === 12 || k === 14) {
    rep(19, (i) => {
      let pts = [];
      rep(101, (j) => {
        let u = (j / 100) * T,
          r =
            65 +
            v * 10 +
            5 * S(u * 4 + t * 3 + i * 0.17) +
            3 * S(u * 7 - t * 4 + i * 0.26) +
            2 * C(17 * u + 2 * t + i);
        pts.push([r * C(u), r * S(u)]);
      });
      line(pts, i % 6 ? a + '55' : '#fff9', 0.9);
    });
    if (k === 12)
      rep(28 + l * 6, (i) => {
        let u = (rand(i) + t / T) % 1;
        circle(C(i * 27) * 76, 78 - 165 * u, rand(i) * 4, '#d0faffbb', 0.9);
      });
    else
      pose(0, 0, t, 1, () => {
        circle(65, 0, 16, '#fee9bf');
        circle(70, -6, 15, '#181427');
        glint(53, 7, 4);
      });
  }
  if (!thumb) flourish(fx, c, k, a, t, v, l, point, pose, rep, circle, line, light, glint, flower, path);
  rep(23, (i, u) => {
    let q = u + 0.09 * C(t * 2 + i),
      r = 67 + rand(i) * 26;
    glint(C(q) * r, S(q) * r, (1 + rand(i) * 3) * Math.max(0, S(t * 3 + i * 4)) ** 4);
  });
  c.restore();
}
