export function soundtrack() {
  const hz = 48000,
    l = 10 * hz;
  const b = new Float32Array(l * 2);
  let seed = 29;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const s = Math.sin,
    pi = Math.PI,
    w = pi * 2;
  function emit(at, length, pan, sample) {
    const index = Math.round(at * hz),
      left = Math.sqrt((1 - pan) / 2),
      right = Math.sqrt((1 + pan) / 2);
    for (let i = 0; i < length * hz && index + i < l; i++) {
      let t = i / hz,
        v = sample(t, t / length) * Math.min(1, (length - t) * 55);
      b[(i + index) * 2] += v * left;
      b[(i + index) * 2 + 1] += v * right;
    }
  }
  const note = (n) => 440 * 2 ** ((n - 69) / 12);
  function pluck(at, n, v, d = 0.31, p = 0) {
    const f = note(n);
    emit(
      at,
      d,
      p,
      (t, x) =>
        v *
        Math.min(1, t * 238) *
        Math.exp(-4 * x) *
        (s(w * f * t) + 0.28 * s(2.005 * w * f * t) * Math.exp(-17 * t) + 0.105 * s(w * f * 3.02 * t)),
    );
  }
  function pop(at, n, v, p = 0) {
    const f = note(n);
    emit(
      at,
      0.123,
      p,
      (t, x) =>
        v *
        Math.min(1, t * 880) *
        Math.exp(-5.2 * x) *
        (s(w * f * (t + 0.006 * (1 - Math.exp(-154 * t)))) + 0.11 * (rand() - 0.5)),
    );
  }
  function sweep(at, d, p, v) {
    let lo = 0,
      hi = 0;
    emit(at, d, p, (t, x) => {
      const n = rand() * 2 - 1;
      lo += (n - lo) * (0.09 + 0.34 * x);
      hi += (lo - hi) * 0.052;
      return v * (lo - hi) * s(pi * x) ** 2;
    });
  }
  function kick(at, v) {
    emit(
      at,
      0.29,
      0,
      (t, x) =>
        v * Math.min(1, t * 478) * Math.exp(-6.6 * x) * s(w * (48 * t + 0.018 * 90 * (1 - Math.exp(-65 * t)))),
    );
  }
  const harmony = [
    [38, 57, 62, 66],
    [35, 54, 59, 62],
    [31, 55, 59, 62],
    [33, 57, 61, 64],
    [38, 57, 62, 66],
  ];
  for (let i = 0; i < 5; i++) {
    const [root, ...notes] = harmony[i],
      start = 0.39 + 2 * i;
    for (let j = 0; j < notes.length; j++) pluck(start + 0.043 * j, notes[j], 0.087, 1.36, (j - 1) * 0.23);
    pluck(start, root, 0.25, 1.17);
    if (i !== 4) {
      pluck(start + 1, root + 12, 0.183, 0.64);
      pluck(start + 1.728, notes[2], 0.071, 0.44);
      for (let j = 0; j < 2; j++) {
        const beat = start + j;
        kick(beat, 0.29);
        sweep(beat + 0.47, 0.095, 0.12, 0.146);
        sweep(beat + 0.223, 0.048, -0.27, 0.122);
        sweep(beat + 0.72, 0.054, 0.28, 0.092);
      }
    }
  }
  sweep(0.055, 0.31, 0, 0.14);
  pop(0.365, 55, 0.48);
  for (let i = 0; i < 6; i++) {
    pop(0.627 + i * 0.145, [62, 66, 69, 74, 78, 81][i], 0.24, (i % 2 ? 1 : -1) * 0.39);
    for (let j = 0; j < 4; j++) pop(0.63 + i * 0.145 + j * 0.027, 80 + i + j, 0.032, (rand() - 0.5) * 1.45);
  }
  sweep(1.49, 0.63, 0, 0.13);
  [50, 57, 62, 66].forEach((n, i) => pop(1.87 + i * 0.135, n, 0.235, 0.2 * i - 0.4));
  for (let i = 0; i < 15; i++) pop(2.45 + i * 0.034, 76 + rand() * 7, 0.051, -0.32);
  [69, 74, 81].forEach((n, i) => pluck(2.82 + 0.069 * i, n, 0.138, 0.72));
  sweep(3.28, 1.2, -0.56, 0.085);
  sweep(3.82, 1.16, 0.62, 0.088);
  pop(3.998, 66, 0.226, -0.6);
  pop(4.49, 69, 0.222, 0.59);
  for (let i = 0; i < 8; i++) pop(4.89 + i * 0.102, 54 + i, 0.154, -0.65);
  [62, 66, 69, 74, 76].forEach((n, i) => pluck(5.34 + i * 0.19, n, 0.142, 0.395, 0.58));
  pop(5.86, 78, 0.15, -0.45);
  sweep(5.62, 1.07, 0.1, 0.15);
  [67, 71, 74, 79, 83, 86].forEach((n, i) => pluck(6.12 + i * 0.088, n, 0.142, 0.743, (i - 3) * 0.2));
  for (let i = 0; i < 14; i++) pop(6.13 + 0.044 * i, 72 + rand() * 19, 0.059, (rand() - 0.5) * 1.6);
  sweep(7.71, 0.8, 0.17, 0.189);
  kick(8.51, 0.28);
  pop(8.55, 57, 0.337, -0.31);
  [69, 74, 78].forEach((n, i) => pluck(8.56 + i * 0.129, n, 0.179, 1.15, i * 0.24 - 0.25));
  let out = Buffer.alloc(l * 4);
  for (let i = 0; i < l * 2; i++)
    out.writeInt16LE(Math.round(31000 * Math.tanh(1.64 * b[i]) * Math.min(1, (2 * l - i) / 24000)), i * 2);
  return out;
}
