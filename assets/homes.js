// Map of homes in the Lower 48, one pixel per 1 km square of the Census Statistical Grid.
// homes.bin is gzipped, one byte per square. Low 7 bits: 0 water, 1 land with no homes,
// 2 to 101 land that gets added at 1% to 100% of homes. High bit: square touches a state border.
(async () => {
  const W = 4616, H = 2904, HALF = 50;
  // Percent of the land needed to cover 0% to 100% of homes.
  const LAND = [0, 0, 0, 0.01, 0.01, 0.01, 0.02, 0.03, 0.04, 0.04, 0.05, 0.06, 0.08, 0.09, 0.1, 0.11, 0.13, 0.14, 0.16, 0.17, 0.19, 0.21, 0.22, 0.24, 0.26, 0.28, 0.3, 0.32, 0.34, 0.36, 0.38, 0.41, 0.43, 0.46, 0.48, 0.51, 0.53, 0.56, 0.58, 0.61, 0.64, 0.67, 0.7, 0.73, 0.76, 0.8, 0.83, 0.86, 0.9, 0.94, 0.97, 1.01, 1.05, 1.09, 1.13, 1.18, 1.22, 1.27, 1.32, 1.37, 1.42, 1.47, 1.53, 1.59, 1.64, 1.71, 1.77, 1.84, 1.91, 1.99, 2.07, 2.15, 2.24, 2.33, 2.43, 2.54, 2.66, 2.78, 2.92, 3.07, 3.23, 3.4, 3.6, 3.82, 4.07, 4.35, 4.67, 5.03, 5.44, 5.92, 6.48, 7.13, 7.9, 8.82, 9.93, 11.29, 13.0, 15.24, 18.41, 23.51, 36.63];

  const $ = id => document.getElementById(id);
  const canvas = $('map'), readout = $('readout'), slider = $('slider'), note = $('note'), go = $('go');
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  const landShare = homes => {
    const land = LAND[homes];
    return homes === 0 ? '0' : land < 0.1 ? 'less than 0.1' : land < 10 ? land.toFixed(1) : `${Math.round(land)}`;
  };

  // Point at the chart to read off the nearest spot on the curve.
  const curve = $('curve'), dot = $('dot'), tip = $('tip');
  const place = homes => [44 + 3.46 * LAND[homes], 244 - 2.1 * homes];
  curve.onpointermove = curve.onpointerdown = event => {
    const at = new DOMPoint(event.clientX, event.clientY).matrixTransform(curve.getScreenCTM().inverse());
    const far = homes => Math.hypot(place(homes)[0] - at.x, place(homes)[1] - at.y);
    const homes = LAND.reduce((best, _, i) => (far(i) < far(best) ? i : best), 0);
    const [x, y] = place(homes);
    dot.setAttribute('cx', x);
    dot.setAttribute('cy', y);
    dot.removeAttribute('hidden');
    tip.textContent = `${homes}% of homes in ${landShare(homes)}% of land`;
  };
  curve.onpointerleave = () => {
    dot.setAttribute('hidden', '');
    tip.textContent = '';
  };

  let squares;
  try {
    const file = await fetch('/assets/homes.bin');
    if (!file.ok) throw new Error(file.status);
    const stream = file.body.pipeThrough(new DecompressionStream('gzip'));
    squares = new Uint8Array(await new Response(stream).arrayBuffer());
  } catch {
    readout.textContent = "The map didn't load. Try refreshing.";
    return;
  }

  canvas.width = W;
  canvas.height = H;
  const context = canvas.getContext('2d');
  const image = context.createImageData(W, H);
  const pixels = new Uint32Array(image.data.buffer);

  // Land squares west of each column, for shading a guess.
  const west = new Uint32Array(W + 1);
  for (let i = 0; i < squares.length; i++) if (squares[i]) west[i % W + 1]++;
  for (let x = 0; x < W; x++) west[x + 1] += west[x];

  const rgb = hex => 0xff000000 | parseInt(hex.slice(5, 7) + hex.slice(3, 5) + hex.slice(1, 3), 16);

  function palette(isLit) {
    const [land, border, lit] = (dark.matches ? ['#2c3135', '#596169', '#ffd75e'] : ['#e2e5e8', '#a3abb3', '#0b5cad']).map(rgb);
    return Uint32Array.from({ length: 256 }, (_, v) => {
      const level = v & 127;
      return level === 0 ? 0 : isLit(level) ? lit : v & 128 ? border : land;
    });
  }

  let guessing = true, guess = 50, homes = HALF;

  function draw() {
    if (guessing) {
      // Shade the guessed share of the land, starting from the west coast.
      const edge = guess === 0 ? 0 : west.findIndex(n => n >= west[W] * guess / 100);
      const on = palette(() => true), off = palette(() => false);
      for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) pixels[i] = (x < edge ? on : off)[squares[i]];
    } else {
      const colors = palette(level => level >= 2 && level - 1 <= homes);
      for (let i = 0; i < squares.length; i++) pixels[i] = colors[squares[i]];
    }
    context.putImageData(image, 0, 0);
  }

  let queued = false;
  function update() {
    if (guessing) readout.textContent = `${guess}% of the land`;
    else readout.textContent = `${homes}% of homes fit in ${landShare(homes)}% of the land`;
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; draw(); });
  }

  slider.oninput = () => {
    if (guessing) guess = +slider.value;
    else homes = +slider.value;
    update();
  };

  go.onclick = async event => {
    go.hidden = true;
    guessing = false;
    slider.disabled = true;
    slider.setAttribute('aria-label', 'Percent of homes');
    readout.setAttribute('aria-live', 'off');
    const begin = performance.now(), length = still.matches ? 0 : 2000;
    for (;;) {
      const done = length ? Math.min(1, (performance.now() - begin) / length) : 1;
      homes = slider.value = Math.round(HALF * done);
      update();
      if (done === 1) break;
      await new Promise(requestAnimationFrame);
    }
    readout.setAttribute('aria-live', 'polite');
    note.textContent = `You guessed ${guess}%. Keep dragging to add more homes.`;
    slider.disabled = false;
    if (event.detail === 0) slider.focus(); // Pressed from the keyboard, so keep focus nearby.
  };

  dark.onchange = draw;
  slider.value = guess;
  slider.disabled = go.disabled = false;
  update();
})();
