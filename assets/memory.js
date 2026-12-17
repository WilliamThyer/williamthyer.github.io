// Change localization task, after Zhao, Vogel & Awh (2022).
(() => {
  const N = 6, PRACTICE = 3, TRIALS = 30;
  const STUDY_MS = 250, DELAY_MS = 1000, FEEDBACK_MS = 600, GAP_MS = 500;
  const COLORS = ['#ff0000', '#00ff00', '#0000ff', '#ff00ff', '#ffff00', '#00ffff', '#ff8000', '#ffffff', '#000000'];

  const board = document.getElementById('board');
  const panel = document.getElementById('panel');
  const status = document.getElementById('status');

  // Wait on animation frames, ending on the refresh closest to the requested time.
  const wait = ms => new Promise(done => {
    const start = document.timeline.currentTime;
    const tick = now => (now - start >= ms - 8 ? done() : requestAnimationFrame(tick));
    requestAnimationFrame(tick);
  });

  const shuffle = list => {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  // One square per 60 degree slice, in percent of the board, none touching.
  function positions() {
    const wide = board.clientWidth / board.clientHeight;
    for (;;) {
      const spin = Math.random() * 60;
      const points = Array.from({ length: N }, (_, i) => {
        const angle = (spin + i * 60 + Math.random() * 40) * Math.PI / 180;
        const radius = 18 + Math.random() * 24;
        return [50 + radius * Math.cos(angle), 50 + radius * Math.sin(angle)];
      });
      const apart = points.every((p, i) => points.slice(i + 1).every(q => Math.hypot((p[0] - q[0]) * wide, p[1] - q[1]) > 17));
      if (apart) return shuffle(points);
    }
  }

  const capacity = accuracy => Math.min(N, Math.max(0, N * (N * accuracy - 1) / (N - 1)));

  // 95% confidence interval for K, from the Agresti-Coull interval for accuracy.
  function range(hits, total) {
    const p = (hits + 2) / (total + 4);
    const margin = 1.96 * Math.sqrt(p * (1 - p) / (total + 4));
    return [capacity(p - margin), capacity(p + margin)].map(k => k.toFixed(1));
  }

  async function trial() {
    const colors = shuffle(COLORS);
    const target = Math.floor(Math.random() * N);
    const squares = positions().map(([x, y], i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.disabled = true;
      b.setAttribute('aria-label', `Square ${i + 1}`);
      b.style.cssText = `left:${x}%;top:${y}%;background:${colors[i]}`;
      return b;
    });

    let interrupted = false;
    const onHide = () => { interrupted = true; };
    document.addEventListener('visibilitychange', onHide);
    await wait(GAP_MS);
    board.append(...squares);
    await wait(STUDY_MS);
    squares.forEach(b => b.remove());
    await wait(DELAY_MS);
    document.removeEventListener('visibilitychange', onHide);
    if (interrupted) return trial(); // Switched tabs, so run a fresh one.

    squares[target].style.background = colors[N];
    squares.forEach(b => { b.disabled = false; });
    board.append(...squares);
    const choice = await new Promise(done => squares.forEach((b, i) => { b.onclick = () => done(i); }));

    const correct = choice === target;
    squares.forEach(b => { b.disabled = true; });
    squares[target].classList.add('changed');
    status.textContent = correct ? 'Yes!' : 'Nope.';
    await wait(FEEDBACK_MS);
    squares.forEach(b => b.remove());
    return correct;
  }

  function show(...lines) {
    board.classList.add('idle');
    panel.replaceChildren(...lines);
    board.append(panel);
  }

  function element(tag, text, className = '') {
    const e = document.createElement(tag);
    e.textContent = text;
    e.className = className;
    return e;
  }

  function button(text, onclick) {
    const b = element('button', text);
    b.type = 'button';
    b.onclick = onclick;
    return b;
  }

  let hits = 0, total = 0;

  async function start() {
    hits = total = 0;
    clearBoard();
    for (let i = 1; i <= PRACTICE; i++) {
      status.textContent = `Practice ${i} of ${PRACTICE}`;
      await trial();
    }
    await block();
  }

  // Run 30 trials, adding to any the player has already done.
  async function block() {
    clearBoard();
    const goal = total + TRIALS;
    while (total < goal) {
      status.textContent = `${total + 1} of ${goal}`;
      if (await trial()) hits++;
      total++;
    }
    showResult();
  }

  function showResult() {
    status.textContent = `You caught ${hits} of ${total} changes.`;
    const k = capacity(hits / total).toFixed(1);
    const [low, high] = range(hits, total);
    const links = document.createElement('div');
    links.append(button('Copy my result', event => copy(k, event.target)), button('Start over', start));
    show(
      element('p', 'Working memory capacity'),
      element('p', k, 'k'),
      element('p', `Likely range: ${low} to ${high}`),
      button(`Do ${TRIALS} more for a better estimate`, block),
      links
    );
  }

  async function copy(k, link) {
    const text = `My visual working memory capacity is ${k}. How about yours? https://williamthyer.com/wm_capacity/`;
    try {
      await navigator.clipboard.writeText(text);
      link.textContent = 'Copied!';
    } catch {
      status.textContent = text; // Clipboard blocked, so show it to copy by hand.
    }
  }

  function clearBoard() {
    panel.remove();
    board.classList.remove('idle');
  }

  show(element('p', `${PRACTICE} practice rounds, then ${TRIALS} real rounds. Should take ~2 minutes.`), button('Start', start));
})();
