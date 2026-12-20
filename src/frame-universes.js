const { sin: S, cos: C, PI, atan2, hypot } = Math,
  T = 2 * PI,
  cl = (x) => Math.min(1, Math.max(0, x)),
  smooth = (x) => cl(x) ** 2 * (3 - 2 * cl(x)),
  delta = (x) => atan2(S(x), C(x)),
  rnd = (i) => Math.abs(S(i * 177.8) * 8437) % 1;
function init(id) {
  return {
    id,
    t: 0,
    age: 10,
    heat: 0,
    snow: 1,
    sil: 0,
    phrase: 0,
    on: false,
    beat: 9,
    echo: 0,
    tension: 0,
    aim: 0,
    slow: 0,
    hover: 0,
    angle: 0,
    drops: [],
    water: 0,
    web: [],
    side: 1,
    lane: 0,
    speed: 0,
    dist: 0,
    combo: 0,
    freeze: 0,
    down: false,
    drag: 0,
  };
}
export function act(s, a) {
  if (s.id === 0 && s.age < 1.6) return false;
  s.age = 0;
  s.angle = a;
  if (s.id === 1) {
    s.chunk = s.snow > 0.24;
    s.snow = Math.max(0, s.snow - 0.13);
    if (!s.chunk) s.drops.push([0, C(a) > 0 ? 1 : -1]);
  }
  if (s.id === 8) {
    if (s.pin == null) s.pin = a;
    else {
      s.web.push([s.pin, a]);
      s.web = s.web.slice(-6);
      s.pin = null;
    }
  }
  if (s.id === 11) s.parry = s.beat < 0.38 || s.t % 2 > 1.62;
  s.side *= -1;
  s.lane = 1 - s.lane;
  s.freeze = s.echo;
  return true;
}
function update(s, f, dt) {
  const v = f.energy,
    p = f.pointer;
  s.t += dt * (f.reduced ? 0.25 : 1);
  s.age += dt;
  s.beat += dt;
  s.start = !s.on && v > 0.115;
  s.end = s.on && v < 0.055;
  if (s.start) {
    s.combo = s.beat > 0.18 && s.beat < 0.86 ? s.combo + 1 : 1;
    s.beat = 0;
  }
  s.on = s.start || (s.on && !s.end);
  s.sil = s.on ? 0 : s.sil + dt;
  s.phrase = s.on ? s.phrase + dt : s.sil > 0.24 ? 0 : s.phrase;
  s.tension +=
    ((s.on ? cl(s.phrase * 0.66) * (0.45 + 0.55 * v) : 0) - s.tension) *
    (1 - Math.exp(-dt * (s.on ? 5 : 1.9)));
  s.echo += (v - s.echo) * (1 - Math.exp(-dt * 7));
  s.hover += (+p.near - s.hover) * (1 - Math.exp(-dt * 11));
  s.aim += delta(p.a - s.aim) * (1 - Math.exp(-dt * 14));
  s.slow += delta(s.aim - s.slow) * (1 - Math.exp(-dt * 6));
  s.speed += (v * 3.9 - s.speed) * (1 - Math.exp(-dt * 1.4));
  s.dist += dt * (0.24 + s.speed);
  if (s.id === 1) {
    if (s.on) {
      s.heat = cl(s.heat + dt * (0.19 + v * 0.42));
      s.snow = cl(s.snow - dt * s.heat * (0.16 + 0.19 * v));
    }
    if (s.sil > 1.2) {
      s.heat = cl(s.heat - dt * 0.75);
      s.snow = cl(s.snow + (dt * (1 - s.heat)) / 7);
    }
    s.water += dt * s.heat * (s.snow > 0.01 ? 2 : 0.25);
    if (s.water >= 1) {
      s.water--;
      s.flip = !s.flip;
      s.drops.push([0, s.flip ? 1 : -1]);
    }
    s.drops = s.drops.filter((d) => (d[0] += dt) < 0.85);
  }
}
function render(s, f, h, front) {
  const { c, pose, rep, circle: o, path: b, line, light, glint, cut, pictures } = h;
  const { id: k, t, age: z, aim: a, hover: H, angle: A, tension: q, echo: e } = s,
    { energy: v, level: l } = f;
  const P = (u, r) => [r * C(u), r * S(u)],
    at = (u, r, fn, rot = u, scale = 1) => pose(...P(u, r), rot, scale, fn);
  const arc = (r, u, w, col, size) => {
    c.beginPath();
    c.arc(0, 0, r, u, w);
    c.strokeStyle = col;
    c.lineWidth = size;
    c.stroke();
  };
  const grad = (x, y, X, Y, ...cols) => {
    let g = c.createLinearGradient(x, y, X, Y);
    cols.forEach((col, i) => g.addColorStop(i / (cols.length - 1), col));
    return g;
  };
  const fade = (opacity, fn) => {
    c.save();
    c.globalAlpha *= cl(opacity);
    fn();
    c.restore();
  };
  const pulse = Math.exp(-s.beat * 5),
    hit = S(PI * cl(z / 0.85)),
    kick = hit * (1 + 0.16 * S(z * 14)),
    white = '#f6fcff',
    dark = '#101323',
    ice = '#8feaff',
    gold = '#ffbd58';
  if (k === 0) {
    const ink = '#030611',
      rim = '#9bc7ff';
    function strand(p, w) {
      b(p, '#759acb', w + 1.3);
      b(p, ink, w);
      b(p, '#334975', w * 0.28);
    }
    rep(3, (i) => {
      let u = [-1.98, 0.23, 2.15][i] + 0.11 * S(t * 1.3 + i * 2),
        near = H * Math.max(0, C(a - u)) ** 3;
      u += delta(a - u) * near * 0.54 + (l === 4 ? delta(a - u) * H * 0.22 : 0);
      let age = z - 0.047 * i,
        bite = smooth((age - 0.12) / 0.2) * (1 - smooth((z - 0.46 - 0.095 * (2 - i)) / 0.48)),
        pull = 7 * S(PI * cl(age / 0.19));
      let r = 57 + pull - (i === 0 || l >= 2 ? q * 3 : 0),
        w = (i === 0 ? 1.1 : i === 1 ? 0.82 : 0.67) + 0.14 * q + 0.035 * l + 0.05 * S(t * 2 + i);
      if (!front) {
        arc(57, u - 0.96 - q * 0.22, u + 1 + q * 0.23, '#6687ad', 1);
        at(u, r, () => {
          c.scale(1, w);
          let m = 22 + near * 9 + v * 9 + 3 * S(t * 2 + i);
          let shape = `M-51 -58 C-13 -53 3 -43 4 -27 C6 -9 ${m + 8} -21 ${m} 2 C${m - 7} 23 3 12 2 34 C0 50 -27 57 -51 58 Q-15 54 -12 23 L-12 -23 Q-17 -53 -51 -58Z`;
          b(shape, rim, 1.8);
          b(shape, grad(-7, 0, m, 4, ink, '#182847', ink, '#05081a', '#5777ab'));
          b(
            `M-24 -51 Q1 -41 1 -24 C2 -13 ${m} -16 ${m - 3} -3 Q${m - 5} -11 9 -11 Q-3 -11 -2 -25 Q-1 -40 -17 -49`,
            white,
          );
          b('M0 14 Q6 47 -23 52 Q-3 45 0 14', '#85a9de');
          b(`M-2 -23 Q0 -4 ${m - 5} -6 Q${m} 10 4 13 Q${m - 5} 3 ${m - 7} -3 Q2 -4 -2 -23`, '#5a7bac');
          o(m - 4, 1, 1.8, white, 0, 3.6);
          b('M-10 -38 Q-3 -18 -6 -10 Q-4 -19 -10 -38', '#8faede');
          rep(3, (j) => {
            let x = 9 + j * 4 + v * 10 + 4 * S(t * 3 + i + j),
              y = 12 + j * 6;
            let ext = (v * 11 + pulse * 14) * (1 - j * 0.22);
            strand(`M1 0 C${x + ext} 14 ${x - 15} ${y + 16} ${x + ext * 0.36} ${y + 15 * S(t + j)}`, 3 - j);
            o(x + ext * 0.36, y + 15 * S(t + j), 2.6 - j * 0.6, rim);
            o(x + ext * 0.36 - 1, y + 15 * S(t + j), 1.9 - j * 0.48, ink);
          });
        });
      } else if (bite > 0.001 || q > 0.05) {
        at(u, 56, () => {
          let d = 21 * bite + q * 2;
          let shape = `M3 -22 Q-2 -16 ${-d * 0.5} -11 C${-d * 1.3} -8 ${-d} 2 ${-d * 0.52} 5 Q-3 9 2 21 L8 0Z`;
          b(shape, '#7394b7', 1.5);
          b(shape, grad(-d, 0, 4, 0, '#273959', ink, '#091020'));
          b(`M-1 -17 Q${-d} -10 ${-d * 0.86} -5`, white, 1.25);
          rep(3, (j) => {
            let y = j * 10 - 12,
              br = cl((age - 0.36 - j * 0.09) * 7);
            if (br < 1)
              strand(
                `M4 ${y - 5} Q${-d * 0.45} ${y + 3} ${-(1 - br) * d * (j === 1 ? 1 : 0.75)} ${y + 5}`,
                1.8 * (1 - br),
              );
          });
        });
      }
      if (l >= 3 && front && z < 1) {
        let m = bite * (1 - smooth((age - 0.34) / 0.24));
        if (m > 0.01) arc(55 - 5 * m, u + 0.25, u + 1.77, '#17223bba', 1 + 6 * m);
      }
    });
    if (front) {
      for (let j of [-1, 1]) {
        let u = j === 1 ? a : s.slow,
          reach = H * (l ? 1 : 0.66) * (l === 4 ? 1.25 : 1);
        at(u, 56, () => fade(H, () => strand(`M-18 ${j * 48} Q14 ${j * 26} ${-13 * reach} ${j * 4}`, 2.6)));
      }
      if (z > 0.78 && z < 1.59) {
        let m = S((PI * (z - 0.78)) / 0.81);
        at(A, 56 - 12 * m, () => {
          o(0, 0, 5 * m, rim);
          o(1, 1, 4.5 * m, ink);
          o(-2, -2, m, white);
        });
      }
    }
    return;
  }
  if (k === 1) {
    let n = s.snow,
      ht = (l ? 21 : 12) * n,
      water = grad(-4, 0, 4, 0, '#70b8e3', white, l === 4 ? '#64ffbd' : '#4cb0ee', '#28658c');
    const drop = (x, y, r) => {
      o(x, y, r, '#92deffcc', 0, r * 1.36);
      o(x - r * 0.3, y - r * 0.4, r * 0.33, white);
      o(x + 0.4 * r, y + 0.45 * r, 0.28 * r, l === 4 ? '#71ffb0' : '#3995cb');
    };
    if (!front) {
      arc(57, 3.18, 6.24, '#77bde6', 2);
      rep(32, (i) => {
        let u = -2.92 + i * 0.088;
        at(u, 57, () => {
          let d = 2 + rnd(i) * 5 + v * 2;
          b(`M-1 -3L${d} 0L-1 3Z`, i % 2 ? white : ice);
          if (i % 5 === 0) glint(d, 0, 1.8 + S(t * 2 + i));
        });
      });
      for (let j of [-1, 1]) drop(57 * j, 1, 2.4 + s.water * 2);
      if (l >= 3)
        rep(9, (i) =>
          at(-2.62 + i * 0.26, 54, () => {
            let d = 9 + 9 * rnd(i);
            b(`M0 -7 L${d} 0 0 6Z`, ice);
            b(`M0 -7 L${d} 0 0 0Z`, white);
          }),
        );
      if (l === 4) {
        rep(48, (i) => {
          let x = i * 2 - 47,
            y = -66 + 7 * S(i * 0.14 + t);
          fade(S((i * PI) / 48), () =>
            line(
              [
                [x, y + 12],
                [x, y - 27],
              ],
              grad(0, y + 12, 0, y - 27, '#63ffc800', '#76ffcdcc', '#8c62ff00'),
              2.4,
            ),
          );
        });
        b('M-43 -49L-22 -85L-14 -74L-5 -81L13 -57Z', '#679bc7');
        b('M-30 -71L-22 -85L-14 -74L-21 -77Z', white);
      }
      return;
    }
    fade(0.97 - 0.35 * s.heat, () => {
      if (n > 0.005) {
        const top = new Path2D(
          'M-56 -14 Q-57 -34 -42 -36 Q-38 -55 -21 -50 C-14 -71 13 -68 23 -52 Q45 -54 49 -32 Q59 -30 56 -12 Q42 -41 0 -43 Q-39 -41 -56 -14Z',
        );
        c.save();
        c.translate(0, -ht * 0.34);
        c.scale(1, 0.89 + ht * 0.009);
        c.shadowColor = '#00152599';
        c.shadowBlur = 6;
        c.shadowOffsetY = 4;
        c.fillStyle = grad(0, -61, 0, -31, white, '#ebfaff', '#94c9ee');
        c.globalAlpha *= cl(n * 3);
        c.fill(top);
        c.shadowBlur = c.shadowOffsetY = 0;
        c.clip(top);
        rep(80, (i) => o(108 * rnd(i) - 54, -65 + 46 * rnd(i + 32), 0.4 + rnd(i), i % 3 ? white : '#a2d5ee'));
        line(
          [
            [-13, -66],
            [-9, -58],
            [-15, -55],
            [-11, -46],
          ],
          '#5b8dbb',
          0.2 + pulse * 2 + v,
        );
        let x = C(a) * 43;
        fade(H, () =>
          line(
            [
              [x, -74],
              [x * 0.75, -39],
            ],
            '#669dc7',
            2.4,
          ),
        );
        c.restore();
        for (let j of [-1, 1])
          pose(49 * j, -30, 0, 1, () => {
            let d = n * ((l >= 2 ? 22 : 10) + j * 4);
            b(`M-6 -5 L1 ${d} 5 -4Z`, water);
            drop(1, d, 1 + 3 * s.water);
          });
      }
    });
    rep(11, (i) => {
      let u = cl(Math.min(s.beat, z) / 0.72),
        x = (z < s.beat ? C(A) * 46 : -11) + (rnd(i) - 0.5) * (12 + u * 43);
      fade(1 - u, () =>
        o(x, -51 + u * u * 94 - 16 * u * rnd(i), z < s.beat && s.chunk ? 2 + 4 * rnd(i) : 1.5, white),
      );
    });
    s.drops.forEach(([d, j]) => {
      let y = -19 + 122 * d * d,
        x = j * Math.sqrt(Math.max(0, 55 ** 2 - y * y));
      line(
        [
          [x, y - 10 * d],
          [x, y],
        ],
        '#bceaff99',
        2,
      );
      drop(x, y, 3.6);
    });
    return;
  }
  if (front) return;
  if (k === 2) {
    if (l === 4)
      rep(18, (_, u) =>
        at(u, 61, () => {
          b('M-7 -10H8V10H-7Z', '#884533');
          line(
            [
              [6, -9],
              [-6, 9],
            ],
            gold,
            2,
          );
        }),
      );
    rep(7 + 3 * l, (i) => {
      let u = PI / 2 + (i - (6 + 3 * l) / 2) * 0.31,
        m =
          Math.max(
            0,
            C(PI / 2 + Math.max(-0.93 - l * 0.45, Math.min(0.93 + l * 0.45, delta(A - PI / 2))) - u),
          ) **
            65 *
          kick;
      at(
        u,
        60 + v * (5 + 3 * S(i + t * 5)) + m * 22,
        () => {
          let d = l >= 3 && i % 3 === 0 ? 24 : 13;
          b(`M-5 -8L${d} -11V11L-5 8Z`, grad(-5, 0, d, 0, '#57423b', '#bd9776', '#ffe0ae'));
          line(
            [
              [-4, 8],
              [d, 11],
              [d, -11],
            ],
            '#634831',
            1.6,
          );
          if (l && i % 2) b('M10 -6H19V6H10Z', '#dbc19e');
          fade(v + q, () => {
            line(
              [
                [-4, 1],
                [4, -3],
                [6, 2],
                [d, -4],
              ],
              '#462515',
              2,
            );
            let p = (t + i * 0.7) % 1;
            light(d + p * 14, 10, 10 * p, '#fff4e6cc');
          });
        },
        u + m * 0.5,
      );
    });
    at(
      PI / 2 +
        Math.max(
          -0.93 - l * 0.45,
          Math.min(0.93 + l * 0.45, delta((H > 0.05 ? a : z < 1 ? A : PI / 2) - PI / 2)),
        ),
      64 + kick * 22,
      () => {
        line(
          [
            [-8, -45 - H * 22],
            [6, 0],
          ],
          white,
          1.4,
        );
        b('M-4 -5Q8 13 9 -5L5 -2', gold, 3);
      },
    );
  }
  if (k === 3) {
    let end = A - (1 - smooth(z / 0.8)) * 4.8,
      aim = H ? a : end;
    for (let j of [-1, 1]) {
      let base = 1.57 + j * 0.64,
        tip = aim + j * (0.22 + 0.5 * v);
      if (l >= 2) arc(77 + j * 5, -2.7, 0.1, '#735343', 2);
      if (l >= 3) at(j * 0.4, 76, () => o(0, 0, 6, gold, 2));
      if (l === 4) line([P(base, 69), P(tip + PI, 79)], '#bbc5d9', 2);
      let pts = [];
      rep(36, (i) => {
        let p = i / 35;
        pts.push(
          P(base + delta(tip - base) * p, 65 + S(p * PI) * (16 * (1 - e) + 5 * S(8 * p + t) + pulse * 8)),
        );
      });
      line(pts, '#293543', 4);
      line(pts, white, 1.3);
      at(tip, 67 + 13 * v, () => {
        b('M-5 -15L6 0L-4 11L-3 3H-10L-2 0Z', gold);
        line(
          [
            [-3, -10],
            [3, 0],
          ],
          white,
          2,
        );
      });
      if (l || j === 1)
        at(base, 69, () => {
          o(0, 0, 12, '#525e70');
          o(0, 0, 9, gold, 2);
          pose(0, 0, s.dist, 1, () =>
            line(
              [
                [-7, 0],
                [7, 0],
              ],
              white,
              3,
            ),
          );
        });
    }
  }
  if (k === 4) {
    let m = z < 0.37 ? s.freeze : e;
    for (let i = Math.max(0, l - 2); i >= 0; i--)
      pose(-42 - i * 10 - m * 9, -40 + i * 17, -0.21 + i * 0.22, 0.93, () => {
        let p = 'M-38 52Q-39 17 -19 8L-26 -9L-36 -22L-14 -21L-7 -41L2 -28L17 -36L16 -11L30 -5L19 9L37 43Z';
        b(p, '#130c22', 5);
        b(p, i ? '#ed467a' : '#9958ef');
        b('M-25 -18L-14 -18L-11 -29L-7 -19L10 -26L6 -12Z', '#542e9d');
        if (!l) b('M-19 -10L-6 -5L-16 -4Z', white);
        if (l) b('M-20 -14L9 -9L-9 -3L-4 4L-14 -2Z', '#fff39a');
        if (l >= 2)
          pose(-26, 10 - m * 26 + i * 8, 0.2, 1, () => {
            b('M-12 9L-16 -9L-7 -16L10 -14L14 0L4 11Z', '#ffe052');
            b('M-9 -11L-6 -3M-2 -13L1 -5', '#422340', 2);
          });
        if (l >= 3) {
          c.clip(new Path2D(p));
          rep(80, (j) => o((j % 8) * 6 - 36, Math.floor(j / 8) * 6 - 14, 1.4, '#271730'));
        }
      });
    rep(7, (i) =>
      at(-0.65 + i * 0.21, 62, () =>
        b(`M0 -3L${8 + v * 20 + kick * 13 + 6 * S(i)} 0L0 4Z`, i % 2 ? gold : '#ff467d'),
      ),
    );
  }
  if (k === 5) {
    rep(l + 1, (i) =>
      pose(0, 0, 0.12 - i * 0.71, 1, () => {
        b('M49 -22H84V24H49Z', dark);
        b('M51 -20H82V22H51Z', '#fff5dc');
        b('M55 -17H79V19H55Z', i % 2 ? '#d74b3e' : dark);
        rep(6, (j) =>
          line(
            [
              [78, j * 6 - 15],
              [60 + v * 9, j - 2],
            ],
            white,
            0.8,
          ),
        );
        let d = 9 + e * 12 + 24 * Math.max(kick, s.drag);
        b(`M82 22H${82 - d}L82 ${22 - d}Z`, '#ab896a');
        b(`M${82 - d} 22L82 ${22 - d}L${82 - d - 4} ${22 - d}Z`, grad(54, 0, 80, 0, '#cdbca4', white));
        if (l)
          line(
            [
              [53, -18],
              [53, 16],
            ],
            gold,
            1,
          );
      }),
    );
  }
  if (k === 6) {
    rep(85, (i) => {
      let u = i * 2.4,
        r =
          58 +
          43 * (1 - ((rnd(i) + t * 0.13) % 1)) ** 3 * (1 - v * 0.93) +
          H * 20 * Math.max(0, C(u - a)) ** 18;
      o(...P(u, r), 0.6 + 1.2 * rnd(i + 3), ice);
    });
    rep(l + 1, (i) =>
      at(i * 2.59 - 0.5, 62 + i * 3 + v * 7 + 3 * S(t + i), () => {
        let p = 'M-16 -48L12 -28L7 30L-20 43Q10 2 -16 -48';
        b(p, grad(-18, 0, 12, 0, '#784cff44', '#71faff18', '#92eaffaa'));
        b(p, ice, 1);
        b('M-16 -48L7 30L12 -28Z', '#d7fdff33');
      }),
    );
    at(A, 58, () => {
      rep(6, (i) => b(`M-12 -37Q${13 + i * kick * 10} 0 -12 37`, '#ecffffaa', 0.9));
    });
  }
  if (k === 7) {
    let open = z < 2 ? smooth(z / 0.18) * smooth((2 - z) / 0.24) : 0,
      r = 67 + open * 20 + v * 9;
    c.save();
    o(0, 0, r, grad(0, -r, 0, r, '#1a103d', '#f98789', '#401050'));
    c.clip();
    rep(7, (i) => {
      let x = -45 + i * 15;
      line(
        [
          [x, -90],
          [x, -53 - 6 * S(i + t)],
        ],
        '#402445',
        4,
      );
      o(x, -59 - 5 * S(i + t), 5, '#fcadad');
    });
    if (l >= 2) {
      o(0, -66, 14, '#fff4ca');
      rep(24, (i) => o(rnd(i) * 160 - 80, -60 - rnd(i + 9) * 25, 1, white));
    }
    if (l)
      for (let j of [-1, 1]) {
        rep(3, (i) => {
          let x = j * (56 + i * 10) + S(t) * i;
          line(
            [
              [x, -70],
              [x, 32 - i * 12],
            ],
            '#300f35',
            6,
          );
          line(
            [
              [x + j * 3, -61],
              [x + j * 3, 26 - i * 12],
            ],
            '#ffbca5',
            1,
          );
        });
      }
    rep(8, (i) =>
      line(
        [
          [-90, 57 + i * 4],
          [90, 57 + i * 4],
        ],
        i % 2 ? '#331840' : '#faabb5',
        3,
      ),
    );
    if (l >= 3)
      rep(7, (i) =>
        line(
          [
            [-18 + S(t + i) * 5, 58 + i * 4],
            [20 - i, 58 + i * 4],
          ],
          '#ffe5bb',
          2,
        ),
      );
    if (l === 4) arc(r - 4, 0, T, '#fff5ad', 2);
    c.restore();
    rep(10, (i, u) => arc(r - 2, u, u + 0.47 - 0.38 * open - 0.28 * v, '#24112e', 5));
  }
  if (k === 8) {
    let knots = Array.from({ length: 6 + l * 2 }, (_, i) =>
      P((i * T) / (6 + l * 2), 76 + 8 * S(i * 5) + 6 * e),
    );
    function silk(p, r, i) {
      let m =
        5 * S(t * 3 + i) + v * 11 * S(s.beat * (19 + i) + i) * Math.exp(-s.beat * (1 + i * 0.08)) + kick * 9;
      b(`M${p} Q${(p[0] + r[0]) * 0.44 + m} ${(p[1] + r[1]) * 0.44 - m} ${r}`, i % 2 ? ice : white, 1.3);
    }
    knots.forEach((p, i) => {
      silk([0, 0], p, i);
      if (l || i < 3) silk(p, knots[(i + 1) % knots.length], i);
      if (l >= 2) o(...p, 2, white);
      if (l >= 3) silk(p, knots[(i + 2) % knots.length], i);
    });
    s.web.forEach(([x, y], i) => {
      let u = x + delta(y - x) / 2;
      silk(P(x, 87), P(u, 71), i);
      silk(P(u, 71), P(y, 87), i + 1);
    });
    if (s.pin != null) {
      o(...P(s.pin, 87), 4, gold);
      silk(P(s.pin, 87), P(a, 72), 2);
    }
    let u = 2.54 + 0.14 * S(t) + kick * delta(A - 2.54) * 0.56;
    silk(P(u, 72), P(u + 0.9, 92), 2);
    at(
      u,
      77 + v * 5,
      () => {
        c.scale(-1, 1);
        cut(
          1,
          470,
          393,
          'M499 353 Q478 343 475 363L472 376L454 370L447 370L442 382L430 389L431 394L444 392L454 386L458 382L473 395L457 408L445 415L436 414L435 423L444 426L461 419L481 402L492 405L475 407L466 436L470 442L499 422Z',
        );
        line(
          [
            [29, -40],
            [29, 29],
          ],
          white,
          2,
        );
      },
      u - 2.6,
      0.59,
    );
  }
  if (k === 9) {
    let pat = pictures[3]?.naturalWidth ? c.createPattern(pictures[3], 'repeat') : null;
    if (pat) pat.setTransform(new DOMMatrix().scale(0.08));
    else pat = '#8795a1';
    rep(8, (i, u) =>
      at(u, 61, () => {
        let d = cl((z - i * 0.068) / 0.42),
          y = (1 - d) ** 2 * 28 + q * 14 + v * 3;
        b('M-5 -19H7V19H-5Z', '#616573');
        line(
          [
            [4, -17],
            [4, 17],
          ],
          '#ffa543',
          2 + q * 5,
        );
        if (l) o(4, 0, 5, dark);
        pose(y, 0, q * 0.34 * (i % 2 ? 1 : -1), 1, () => {
          let p = l >= 2 ? 'M-3 -20L9 -25L17 -14V14L9 25L-3 20Z' : 'M0 -14H9V14H0Z';
          b(p, gold, 2);
          b(p, pat);
          b(p, '#9b1c0ea6');
          line(
            [
              [4, -12],
              [7, -8],
              [7, 9],
            ],
            white,
            1.6,
          );
          if (l >= 3) o(3, 0, 3, ice);
          if (l === 4) b('M10 -13L19 -9V9L10 13Z', '#ffc976');
        });
      }),
    );
  }
  if (k === 10) {
    rep(2, (i) => arc(62, i * PI, i * PI + 2.8, '#e13951', 4));
    rep(14 + 6 * l, (i, u) => {
      u += s.dist * 0.39;
      let d = H * Math.max(0, C(u - a)) ** 16 * smooth(z / 1.4),
        m = 1 - smooth((z - (l === 4 ? i % 4 : i % 9) * 0.07) / 0.55);
      at(
        u,
        64 + 6 * S(u * 5 + t) + d * 23 + m * 22,
        () => {
          let p = 'M-8 -9L6 -5L10 3L-1 12L-6 6Z';
          b(p, dark, 2);
          b(p, grad(-8, -6, 9, 4, '#455473', white, '#728ba2', '#242c43'));
          if (l >= 2) b('M-8 -9L6 -5L1 2Z', '#72f4ee');
          if (l >= 3)
            line(
              [
                [0, 1],
                [7, 2],
              ],
              dark,
              1,
            );
        },
        u + d + m,
      );
    });
  }
  if (k === 11) {
    let m = smooth(((t % 2) - 1) / 0.87) * (1 - smooth(((t % 2) - 1.87) / 0.13)),
      y = s.parry ? kick * 1.8 : 0;
    at(-0.45 + y, 60 + (1 - m) * 32 - v * 7, () => {
      b('M-9 1L3 -13L12 -11L19 -5L14 13L2 15Z', '#f34835');
      b('M-6 1L8 -8L16 -4L5 -3Z', '#ffcb64');
      line(
        [
          [1, 9],
          [10, 6],
        ],
        dark,
        2,
      );
    });
    for (let j = 0; j <= l; j++)
      at(2.6 + j * 0.36, 60, () => {
        let w = 14 + v * 13 + kick * 10 + Math.min(3, s.combo) * pulse * 4;
        b(`M-10 -27L${w} -14L7 -9L${w - 7} 10L-6 23L2 1Z`, j % 2 ? white : gold);
        line(
          [
            [0, -18],
            [w - 6, -14],
          ],
          '#b5341b',
          2,
        );
      });
    if (s.parry || s.combo >= 3)
      fade(Math.max(kick, pulse), () =>
        rep(5 + l, (i) => at(-0.9 + i * 0.18, 61, () => b(`M0 -3L${18 + (i % 3) * 9} 0L0 3Z`, white))),
      );
  }
  if (k === 12) {
    let side = s.side * (2 * smooth((z - 0.12) / 0.46) - 1),
      x = side * 49,
      y = 43 + S(t * 3) * 2 - 8 * e - 24 * kick;
    pose(x, y, side * -0.48, 1 + e * 0.12, () => {
      if (l >= 3)
        for (let j of [-1, 1])
          pose(0, 0, j * (0.3 + e), 1, () =>
            b(`M0 2 Q${j * 45} -32 ${j * 31} 5 L${j * 19} 2L${j * 12} 13Z`, '#59c89b'),
          );
      if (l >= 2) for (let j of [-1, 1]) b(`M${j * 5} -12 L${j * 17} -26 L${j * 15} -1Z`, gold);
      o(0, 0, 18, '#153437', 0, 21);
      o(0, -2, 16, '#94efbc', 0, 18);
      for (let j of [-1, 1]) {
        o(j * 7 + H * C(a) * 3, -3 + H * S(a) * 3, 3, dark, 0, 1 + 4 * e + l * 0.4);
        o(j * 7, -5, 1, white);
      }
      if (l === 4) {
        b('M-5 2L0 8L5 2Z', '#ed6956');
        rep(3, (i) => o(i * 6 - 6, -15, 3, gold));
      }
      pose(0, l ? 9 : 1 + e * 7, 0, 1, () =>
        b('M-17 -6L-9 0L-2 -5L6 1L17 -7Q15 21 0 21Q-16 21 -17 -6', '#fff2bb'),
      );
    });
  }
  if (k === 13) {
    const road = (u, j) =>
      P(
        u,
        69 + j * 11 + (l >= 2 ? 7 * S(3 * u) : 4 * C(2 * u)) - (l >= 3 ? 31 * Math.max(0, -S(u)) ** 12 : 0),
      );
    for (let j = 0; j <= (l ? 1 : 0); j++) {
      let pts = Array.from({ length: 121 }, (_, i) => road((i * T) / 120, j));
      line(pts, '#abb5bd', 12);
      line(pts, '#333740', 10);
      c.setLineDash([6, 6]);
      line(pts, white, 1);
      c.setLineDash([]);
    }
    if (l === 4)
      rep(12, (i) => {
        c.fillStyle = i % 2 ? white : dark;
        c.fillRect(62 + (i % 6) * 4, Math.floor(i / 6) * 4 + (i % 2) * 4, 4, 4);
      });
    let u = s.dist,
      j = (s.lane ? 1 : -1) * (smooth(z / 0.45) - 0.5) + 0.5;
    pose(...road(u, l ? j : j * 0.65), u + kick * 0.76, 1, () => {
      b('M-7 -11H7V11H-7Z', dark);
      b('M-6 -12H6V12H-6Z', '#ff4927');
      b('M-5 6L-4 1H4L5 6Z', white);
      for (let i of [-1, 1]) {
        line(
          [
            [i * 4, -10],
            [i * 5, -14 - v * 14],
          ],
          gold,
          2,
        );
        light(i * 5, 11, 6, '#fffadaac');
      }
    });
  }
  if (k === 15) {
    const red = '#c71921', bright = '#ff4938', black = '#190b10', brass = '#ffc36a';
    // Capa e tridentes ficam fora do retrato.
    for (const side of [-1, 1]) pose(0, 0, 0, 1, () => {
      c.scale(side, 1);
      b(`M48 -34 Q70 -28 76 -5 Q${90 + kick * 4} 34 94 76 Q89 85 74 82 L61 72 Q57 47 49 31Z`, black, 3);
      b('M50 -31 Q72 -23 77 7 Q87 44 91 75 Q86 80 77 78 Q70 56 63 38 Q62 66 67 78 L55 73 Q55 49 49 28Z', red);
      b('M51 -32 L67 -47 L64 -18 L57 -11Z', '#f03930', 1.5);
      line([[61, 26], [76, 77]], '#ff7770', 1);
      line([[68, 20], [86, 74]], '#7f0813', 2);
      pose(58, -52, -0.68, 0.72, () => {
        line([[0, 49], [0, -24]], black, 5);
        line([[0, 49], [0, -24]], '#dba152', 2.4);
        const trident = 'M-23 -44 Q-22 -23 -2 -22 L-2 -38 L-6 -43 L0 -58 L6 -43 L2 -38 L2 -22 Q22 -23 23 -44 L19 -48 L23 -60 L28 -48 L25 -44 Q26 -16 2 -15 L2 -8 L-2 -8 L-2 -15 Q-26 -16 -25 -44 L-28 -48 L-23 -60 L-19 -48Z';
        b(trident, black, 3); b(trident, brass);
        for (const x of [-23, 0, 23]) { light(x, -54, 9 + 4 * v, '#ffb642aa'); o(x, -54, 2.4, '#ffe39b'); }
      });
    });
    b('M-61 65 Q-38 83 0 84 Q38 83 61 65 L72 86 Q37 96 0 90 Q-37 96 -72 86Z', black, 2);
    b('M-60 67 Q-35 84 0 85 Q35 84 60 67 L66 82 Q34 91 0 87 Q-34 91 -66 82Z', '#99101a');
    arc(59.4, 0, T, black, 7); arc(58, 0, T, '#e31c25', 2.4 + v * 1.2); arc(62, 0, T, '#ff9d5a', 0.7);
    pose(0, -67, -0.12 + 0.035 * S(t * 1.5) + 0.08 * kick, 1, () => {
      b('M-27 5 Q0 -3 27 5 L29 12 Q0 18 -29 12Z', black, 2);
      b('M-26 5 Q0 -2 26 5 L27 10 Q0 15 -27 10Z', bright);
      b('M-18 5 L-16 -26 Q-14 -31 0 -32 Q14 -31 16 -26 L18 5Z', black, 2);
      b('M-16 4 L-14 -25 Q-11 -28 0 -29 Q11 -28 14 -25 L16 4Z', grad(-16, 0, 16, 0, '#8f0b15', '#ec282b', '#9f0e1b'));
      b('M-17 -4 Q0 -1 17 -4 L18 2 Q0 6 -18 2Z', black);
      b('M-17 -25 Q0 -21 17 -25 L14 -29 Q0 -34 -14 -29Z', '#ee3a35', 1);
    });
    c.setLineDash([2, 5]); arc(80, 0, T, '#e29951', 0.8); c.setLineDash([]);
    rep(14 + l * 2, (i) => {
      const u = i * 2.4 + t * 0.24, r = 68 + 13 * rnd(i) + v * 7;
      fade(0.28 + 0.55 * C(t * 2 + i) ** 2, () => glint(C(u) * r, S(u) * r, 1.1 + v * 1.5, i % 3 ? bright : brass));
    });
    if (v > 0.04) light(0, 0, 68 + v * 15, '#ff312b55');
  }
  if (k === 14) {
    rep(1 + l, (i) =>
      pose(-47 + 23 * i, 58 + 8 * C(i * 1.5), i * 0.27 - 0.55, 1, () => {
        rep(5, (j) => {
          let x = j * 7 - 14,
            y = 9 + 21 * rnd(i + j) + 3 * S(t * 2 + i + j);
          b(`M0 -7 Q${x} 5 ${x} ${y} M${x} ${y}l6 -8`, i % 2 ? '#65ddbb' : '#ff746f', 4);
          o(x, y, l === 4 ? 4 : 2, '#ffd77a');
        });
      }),
    );
    rep(6, (i) => {
      let u = -1.65 + 0.42 * i + 0.19 * S(t * 1.4 + i) + e * S(i * 5) * 0.95;
      u += delta(a - u) * H * 0.48;
      at(
        u,
        66 + 5 * S(i + t * 2) + e * 22,
        () => {
          b('M-6 4L0 15L6 4Z', gold);
          o(0, 0, 5, i % 2 ? ice : '#ff9651', 0, 9);
          o(1, -5, 1.5, dark);
          line(
            [
              [-4, 1],
              [4, 1],
            ],
            white,
            2,
          );
        },
        u + 0.22 * S(t * 6 + i),
      );
    });
    fade(H, () => {
      light(...P(a, 73), 14, '#8bfffaba');
      o(...P(a, 73), 3, white);
    });
    if (z < 1)
      rep(10, (i) =>
        fade(1 - z, () => o(...P(A - z + i * 0.09, 62 + 24 * rnd(i)), 2 + 4 * rnd(i), white, 1)),
      );
  }
}

export { init, update, render };
