// One finger (or mouse) spins the planet. Arrow keys do the same on a keyboard.
export function bindInput(canvas, view, getGame, onFirstMove) {
  let id = null, x = 0, y = 0;

  canvas.addEventListener('pointerdown', (e) => {
    const game = getGame();
    if (id !== null || !game || !e.isPrimary) return;
    id = e.pointerId; x = e.clientX; y = e.clientY;
    canvas.setPointerCapture(id);
    game.held = true;
  });
  canvas.addEventListener('pointermove', (e) => {
    const game = getGame();
    if (e.pointerId !== id || !game) return;
    const px = x - view.cx, py = y - view.cy;
    const dx = e.clientX - x, dy = e.clientY - y;
    // Near the centre a tiny move would be a huge angle, so limit the lever.
    const lever = Math.max(px * px + py * py, (view.R * 0.75) ** 2);
    game.drag((px * dy - py * dx) / lever);
    x = e.clientX; y = e.clientY;
    if (Math.hypot(dx, dy) > 1) onFirstMove();
  });
  const release = (e) => {
    if (e && e.pointerId !== id) return;
    id = null;
    const game = getGame();
    if (game) game.held = false;
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('lostpointercapture', release);

  const keys = { ArrowLeft: -1, ArrowRight: 1 };
  addEventListener('keydown', (e) => {
    const game = getGame();
    if (!game || !(e.key in keys) || document.querySelector('dialog[open]')) return;
    game.key = keys[e.key]; onFirstMove();
  });
  addEventListener('keyup', (e) => { const game = getGame(); if (game && e.key in keys) game.key = 0; });
  addEventListener('blur', () => { const game = getGame(); if (game) game.key = 0; release(); });

  return () => release();
}
