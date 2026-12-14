// Lantern Pier boot: canvas scaling, pointer + keyboard input, the frame loop,
// sound-event draining, and the staged screenshot scenes behind ?shot=.
import { World, W, H } from './world.js';
import { draw, BUTTONS, SHOP_ROWS } from './render.js';
import { Sound } from './audio.js';
import { SPECIES } from './fish.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const sound = new Sound();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);
const world = new World(shot ? seed : (Math.random() * 1e9) | 0);

let holding = false;
let scale = 1;
let offsetX = 0;
let offsetY = 0;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  scale = Math.min(canvas.width / W, canvas.height / H);
  offsetX = (canvas.width - W * scale) / 2;
  offsetY = (canvas.height - H * scale) / 2;
}
window.addEventListener('resize', resize);
resize();

function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  const px = (event.clientX - rect.left) * (canvas.width / rect.width);
  const py = (event.clientY - rect.top) * (canvas.height / rect.height);
  return { x: (px - offsetX) / scale, y: (py - offsetY) / scale };
}
function hit(rect, p) {
  return p.x >= rect.x && p.x <= rect.x + rect.w && p.y >= rect.y && p.y <= rect.y + rect.h;
}

function drainEvents() {
  for (const event of world.events.splice(0)) {
    if (event.startsWith('caught:')) {
      sound.caught(Number(event.split(':')[1]));
      status.textContent = `Caught a ${world.lastCatch?.species.name || 'fish'}`;
    } else if (event === 'cast') sound.cast();
    else if (event === 'splash') sound.splash();
    else if (event === 'nibble') sound.nibble();
    else if (event === 'bite') { sound.bite(); status.textContent = 'A fish is biting!'; }
    else if (event === 'hook') sound.hook();
    else if (event === 'reel') sound.reelClick();
    else if (event === 'strain') sound.strain();
    else if (event === 'snap') sound.snap();
    else if (event === 'escape') sound.escape();
    else if (event === 'coin') sound.coin();
    else if (event === 'buy') sound.buy();
    else if (event === 'denied') sound.denied();
    else if (event === 'bird') sound.bird();
    else if (event === 'frog') sound.frog();
    else if (event === 'ui') sound.ui();
  }
}

function togglePanel(name) {
  if (world.state === 'title') return;
  world.panel = world.panel === name ? null : name;
  sound.ui();
}

canvas.addEventListener('pointerdown', (event) => {
  sound.unlock();
  const p = toLogical(event);
  if (world.state !== 'title') {
    for (const btn of BUTTONS) {
      if (hit(btn, p)) {
        if (btn.id === 'mute') sound.toggleMute();
        else togglePanel(btn.id);
        return;
      }
    }
  }
  if (world.panel === 'shop') {
    for (const row of SHOP_ROWS) {
      if (hit(row, p)) {
        if (row.kind === 'sell') world.sellAll();
        else world.buy(row.kind);
        drainEvents();
        return;
      }
    }
    world.panel = null;
    return;
  }
  if (world.panel === 'log') { world.panel = null; return; }
  if (world.panel === 'dayend') { world.nextDay(); return; }
  holding = true;
  world.press();
  drainEvents();
});

window.addEventListener('pointerup', () => {
  if (!holding) return;
  holding = false;
  world.release();
  drainEvents();
});
canvas.addEventListener('pointercancel', () => { holding = false; });

window.addEventListener('keydown', (event) => {
  if (event.repeat) return;
  sound.unlock();
  if (event.code === 'Space') {
    event.preventDefault();
    if (world.panel === 'dayend') { world.nextDay(); return; }
    if (!world.panel) { holding = true; world.press(); drainEvents(); }
  } else if (event.code === 'KeyL') togglePanel('log');
  else if (event.code === 'KeyB') togglePanel('shop');
  else if (event.code === 'KeyM') sound.toggleMute();
  else if (event.code === 'Escape') world.panel = null;
});
window.addEventListener('keyup', (event) => {
  if (event.code === 'Space' && holding) {
    holding = false;
    world.release();
    drainEvents();
  }
});

// --- Screenshot staging: real state, posed at the good moment. ---
function stageShot(name) {
  const byId = (id) => SPECIES.find((s) => s.id === id);
  if (name === 'fight') {
    world.state = 'fighting';
    world.tod = 0.54;
    world.coins = 186;
    world.totalCatches = 11;
    world.upgrades = { rod: 1, bait: 1, lantern: 1 };
    world.hooked = { species: byId('ember'), kg: 2.71, value: 168 };
    world.fight = { distance: 34, tension: 74, surge: true, surgeTimer: 9, stamina: 0.72 };
    world.bobber = { x: 742, y: 476, vx: 0, vy: 0, inWater: true };
    world.addRipple(742, 1.8);
    world.splashParticles(742, 472, 22);
  } else if (name === 'catch') {
    world.state = 'caught';
    world.tod = 0.78;
    world.coins = 342;
    world.totalCatches = 17;
    world.upgrades = { rod: 2, bait: 2, lantern: 2 };
    world.lastCatch = { species: byId('golden'), kg: 2.84, value: 612 };
    world.inventory = [world.lastCatch];
    world.sparkles(640, 300, 26, '#f5c542');
  } else if (name === 'log') {
    world.state = 'idle';
    world.tod = 0.3;
    world.coins = 518;
    world.totalCatches = 23;
    world.panel = 'log';
    const caught = { minnow: [9, 0.36], perch: [7, 0.98], carp: [5, 3.1], catfish: [3, 4.8], trout: [4, 1.9], pike: [2, 3.7], koi: [2, 2.4], eel: [1, 1.2], moonfish: [1, 2.1] };
    for (const [id, [count, bestKg]] of Object.entries(caught)) world.log[id] = { count, bestKg };
  } else {
    world.state = 'title';
    world.tod = 0.52;
    world.upgrades = { rod: 1, bait: 1, lantern: 2 };
  }
  world.time = 3.7;
}
if (shot) stageShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (shot) {
    world.time += dt; // tails wag and lanterns flicker; the pose holds
  } else {
    world.update(dt, holding);
    drainEvents();
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#101830';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  draw(ctx, world, sound.muted);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
