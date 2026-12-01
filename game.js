// Paper Glider: a one-button game.
// Tap, click or press Space to flap. Fly the paper plane through the gaps between the columns.
// Each column you pass scores a point. The best score is saved in the browser (localStorage).

// ---------- settings ----------
const W = 360; // game world size in logical pixels
const H = 560;
const GROUND = 48; // height of the ground strip
const PLANE_X = 96; // the plane stays at this x position
const RADIUS = 11; // the plane's hitbox is a circle
const GRAVITY = 1450; // pixels per second squared
const FLAP = -430; // upward speed after a flap
const COL_W = 58; // column width
const GAP = 158; // height of the gap to fly through
const SPACING = 210; // horizontal distance between columns
const BEST_KEY = "paper-glider:best";

// ---------- canvas setup (sharp on high-resolution screens) ----------
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const dpr = Math.min(window.devicePixelRatio || 1, 2);
canvas.width = W * dpr;
canvas.height = H * dpr;
ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");

// ---------- game state ----------
let state = "ready"; // "ready", "playing" or "over"
let y, vy, columns, score, overAt;
let best = readBest();
let t = 0; // time, used for the idle bobbing animation
let groundX = 0; // scroll offset of the ground stripes

function readBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function reset() {
  state = "ready";
  y = H * 0.42;
  vy = 0;
  columns = [];
  score = 0;
  updateScores();
}

function updateScores() {
  scoreEl.textContent = `Score ${score}`;
  bestEl.textContent = `Best ${best}`;
  canvas.setAttribute(
    "aria-label",
    state === "over" ? `Paper Glider game. Game over. Score ${score}.` : "Paper Glider game. Tap or press Space to fly."
  );
}

function spawnColumn(x) {
  const min = 70;
  const max = H - GROUND - GAP - 70;
  columns.push({ x, gapY: min + Math.random() * (max - min), passed: false });
}

function flap() {
  if (state === "over") {
    // short pause so a late tap doesn't restart the game by accident
    if (performance.now() - overAt > 450) reset();
    return;
  }
  if (state === "ready") {
    state = "playing";
    spawnColumn(W + 40);
  }
  vy = FLAP;
}

function gameOver() {
  state = "over";
  overAt = performance.now();
  if (score > best) {
    best = score;
    try {
      localStorage.setItem(BEST_KEY, String(best));
    } catch {
      /* storage blocked: best score just isn't saved */
    }
  }
  updateScores();
}

/** Does the plane's circle overlap either part of this column? */
function hitsColumn(c) {
  const rects = [
    [c.x, 0, COL_W, c.gapY],
    [c.x, c.gapY + GAP, COL_W, H - GROUND - (c.gapY + GAP)],
  ];
  return rects.some(([rx, ry, rw, rh]) => {
    const nearestX = Math.max(rx, Math.min(PLANE_X, rx + rw));
    const nearestY = Math.max(ry, Math.min(y, ry + rh));
    return (PLANE_X - nearestX) ** 2 + (y - nearestY) ** 2 < RADIUS * RADIUS;
  });
}

// ---------- update ----------
function update(dt) {
  t += dt;
  const speed = Math.min(150 + score * 3, 210); // gets a little faster as you score
  if (state !== "over") groundX = (groundX - speed * dt) % 24;

  if (state === "ready") {
    y = H * 0.42 + Math.sin(t * 3) * 8; // gentle bobbing before the start
    return;
  }

  vy += GRAVITY * dt;
  y += vy * dt;

  if (state === "playing") {
    columns.forEach((c) => (c.x -= speed * dt));
    if (columns.length && columns[columns.length - 1].x < W - SPACING) spawnColumn(W + 10);
    columns = columns.filter((c) => c.x > -COL_W - 10);

    columns.forEach((c) => {
      if (!c.passed && c.x + COL_W < PLANE_X - RADIUS) {
        c.passed = true;
        score += 1;
        updateScores();
      }
    });

    if (y - RADIUS < 0 || columns.some(hitsColumn)) gameOver();
  }

  if (y + RADIUS >= H - GROUND) {
    y = H - GROUND - RADIUS;
    vy = 0;
    if (state === "playing") gameOver();
  }
}

// ---------- drawing ----------
function roundRect(x, top, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, top, w, h, r);
  else ctx.rect(x, top, w, h); // older browsers
  ctx.fill();
}

function drawColumn(x, top, h) {
  ctx.fillStyle = "#2f6bf5";
  roundRect(x, top, COL_W, h, 8);
  ctx.fillStyle = "#5b8cff"; // lighter cap at the gap edge
  const capY = top === 0 ? h - 14 : top;
  roundRect(x - 4, capY, COL_W + 8, 14, 5);
}

function drawPlane() {
  const angle = state === "ready" ? Math.sin(t * 3) * 0.08 : Math.max(-0.5, Math.min(1.1, vy / 600));
  ctx.save();
  ctx.translate(PLANE_X, y);
  ctx.rotate(angle);

  ctx.beginPath(); // top wing
  ctx.moveTo(18, 0);
  ctx.lineTo(-16, -12);
  ctx.lineTo(-8, 0);
  ctx.closePath();
  ctx.fillStyle = "#ffffff";
  ctx.fill();

  ctx.beginPath(); // lower fold
  ctx.moveTo(18, 0);
  ctx.lineTo(-8, 0);
  ctx.lineTo(-14, 9);
  ctx.closePath();
  ctx.fillStyle = "#c9d6ff";
  ctx.fill();

  ctx.beginPath(); // crease
  ctx.moveTo(18, 0);
  ctx.lineTo(-8, 0);
  ctx.strokeStyle = "#2f6bf5";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function text(str, x, yy, size, color = "#ffffff", weight = 700) {
  ctx.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.fillText(str, x, yy);
}

function draw() {
  // background and a slowly scrolling grid
  ctx.fillStyle = "#0c0c12";
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(255,255,255,0.05)";
  ctx.lineWidth = 1;
  for (let gx = (groundX * 0.5) % 28; gx < W; gx += 28) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H - GROUND);
    ctx.stroke();
  }
  for (let gy = 0; gy < H - GROUND; gy += 28) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }

  columns.forEach((c) => {
    drawColumn(c.x, 0, c.gapY);
    drawColumn(c.x, c.gapY + GAP, H - GROUND - (c.gapY + GAP));
  });

  // ground
  ctx.fillStyle = "#16161f";
  ctx.fillRect(0, H - GROUND, W, GROUND);
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  for (let gx = groundX; gx < W; gx += 24) ctx.fillRect(gx, H - GROUND, 12, 3);

  drawPlane();

  if (state === "playing") text(String(score), W / 2, 72, 48);
  if (state === "ready") {
    text("Paper Glider", W / 2, 150, 34);
    text("Tap, click or press Space to fly", W / 2, 184, 15, "#9a9ab0", 500);
  }
  if (state === "over") {
    ctx.fillStyle = "rgba(12,12,18,0.72)";
    ctx.fillRect(0, 0, W, H);
    text("Game over", W / 2, 190, 36);
    text(`Score ${score}`, W / 2, 238, 20, "#c9c9d8", 600);
    text(`Best ${best}`, W / 2, 266, 16, "#8db4ff", 600);
    text("Tap to play again", W / 2, 318, 15, "#9a9ab0", 500);
  }
}

// ---------- main loop ----------
let last = performance.now();
function loop(now) {
  const dt = Math.min((now - last) / 1000, 1 / 30); // cap the step so a slow frame doesn't skip through columns
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

// ---------- input ----------
canvas.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  flap();
});
window.addEventListener("keydown", (event) => {
  if (event.code === "Space" || event.key === "ArrowUp" || event.key === "w") {
    event.preventDefault(); // stop Space from scrolling the page
    flap();
  }
});
document.addEventListener("visibilitychange", () => {
  last = performance.now(); // no huge time jump when you come back to the tab
});

reset();
requestAnimationFrame(loop);
