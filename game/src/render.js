// Lantern Pier rendering: a painted lake that turns through dawn, day, dusk and
// night, with weather, a lantern-lit pier, and panels for the catch card, the
// species log, the shop and the end-of-day reckoning.
import { W, H, WATER_Y, PIER_END_X, FISHER_X, ROD_TIP, UPGRADES } from './world.js';
import { SPECIES, RARITY_NAMES, RARITY_COLORS } from './fish.js';

const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';
export const BUTTONS = [
  { id: 'log', label: 'Log (L)', x: W - 316, y: 18, w: 92, h: 40 },
  { id: 'shop', label: 'Shop (B)', x: W - 212, y: 18, w: 104, h: 40 },
  { id: 'mute', label: 'Sound (M)', x: W - 96, y: 18, w: 80, h: 40 },
];

// Sky palettes keyed by time of day: [top, horizon, waterTop, waterDeep, hill]
const SKY_KEYS = [
  [0.00, ['#2e3a67', '#f2a65a', '#7a6a8a', '#2c3550', '#232c47']],
  [0.13, ['#5b8fd4', '#cfe8f5', '#5e9db8', '#2e5f78', '#3d5a4c']],
  [0.32, ['#3f8fd2', '#bfe6f7', '#4fa3c4', '#256b8c', '#35604a']],
  [0.50, ['#4a4a8a', '#f28c5a', '#7a5a7e', '#33355e', '#2c2c4a']],
  [0.62, ['#101736', '#3a4470', '#2c3a5e', '#141e38', '#161e33']],
  [1.00, ['#0b1128', '#2c3560', '#243254', '#101830', '#121a2e']],
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const ca = hexRgb(a), cb = hexRgb(b);
  return `rgb(${ca.map((v, i) => Math.round(v + (cb[i] - v) * t)).join(',')})`;
}
function palette(tod) {
  for (let i = 0; i < SKY_KEYS.length - 1; i++) {
    const [t0, c0] = SKY_KEYS[i];
    const [t1, c1] = SKY_KEYS[i + 1];
    if (tod >= t0 && tod <= t1) {
      const t = (tod - t0) / (t1 - t0);
      return c0.map((c, j) => mix(c, c1[j], t));
    }
  }
  return SKY_KEYS.at(-1)[1];
}
function darkness(tod) {
  // 0 full day .. 1 deep night
  if (tod < 0.1) return 0.55 - tod * 4;
  if (tod < 0.46) return 0.12;
  if (tod < 0.62) return 0.12 + (tod - 0.46) * 5.2;
  return 0.95;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function drawFish(ctx, x, y, size, dir, color, fin, phase, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * size, size);
  ctx.globalAlpha = alpha;
  const wag = Math.sin(phase) * 0.35;
  // tail
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-26, 0);
  ctx.lineTo(-44, -13 + wag * 16);
  ctx.lineTo(-40, 0);
  ctx.lineTo(-44, 13 + wag * 16);
  ctx.closePath(); ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -16, 0, 16);
  grad.addColorStop(0, color);
  grad.addColorStop(1, fin);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 32, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  // dorsal fin
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-8, -12); ctx.quadraticCurveTo(4, -24, 14, -11); ctx.closePath(); ctx.fill();
  // gill + eye
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(14, 0, 10, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#14202b';
  ctx.beginPath(); ctx.arc(21, -4, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.arc(22.2, -5.2, 1.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawSky(ctx, world, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, pal[0]);
  grad.addColorStop(1, pal[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER_Y + 2);

  const dark = darkness(world.tod);
  if (dark > 0.35) {
    ctx.fillStyle = `rgba(255,255,255,${(dark - 0.35) * 1.3})`;
    for (let i = 0; i < 110; i++) {
      const x = (i * 173.3) % W;
      const y = (i * 97.7) % (WATER_Y - 120);
      const tw = 0.5 + 0.5 * Math.sin(world.time * 2 + i * 1.7);
      ctx.globalAlpha = (dark - 0.3) * tw;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // Sun arcs across the day half; the moon takes the night shift.
  const dayT = Math.min(1, world.tod / 0.6);
  if (world.tod < 0.64) {
    const sx = 140 + dayT * 980;
    const sy = WATER_Y - 40 - Math.sin(dayT * Math.PI) * 330;
    const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 130);
    glow.addColorStop(0, 'rgba(255,214,130,0.85)');
    glow.addColorStop(1, 'rgba(255,214,130,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 140, sy - 140, 280, 280);
    ctx.fillStyle = '#ffd982';
    ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath(); ctx.arc(sx, sy, 27, 0, Math.PI * 2); ctx.fill();
  }
  if (world.tod > 0.56) {
    const nightT = (world.tod - 0.5) / 0.5;
    const mx = 200 + nightT * 860;
    const my = WATER_Y - 90 - Math.sin(nightT * Math.PI) * 260;
    const glow = ctx.createRadialGradient(mx, my, 4, mx, my, 110);
    glow.addColorStop(0, 'rgba(220,228,255,0.5)');
    glow.addColorStop(1, 'rgba(220,228,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(mx - 120, my - 120, 240, 240);
    ctx.fillStyle = '#eef1ff';
    ctx.beginPath();
    ctx.arc(mx, my, 26, 0, Math.PI * 2);
    ctx.arc(mx + 12, my - 7, 22, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
  }

  // Drifting clouds.
  ctx.fillStyle = `rgba(255,255,255,${0.32 - dark * 0.2})`;
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 260 + world.time * (6 + i * 2)) % (W + 320)) - 160;
    const cy = 56 + (i % 3) * 52;
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [8, -14, 26]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Layered hills and a pine shore.
  ctx.fillStyle = pal[4];
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, WATER_Y - 120 - Math.sin(x * 0.004 + 2) * 70 - Math.sin(x * 0.011) * 26);
  ctx.lineTo(W, WATER_Y); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, WATER_Y - 34 - Math.sin(x * 0.006 + 5) * 30);
  ctx.lineTo(W, WATER_Y); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = pal[4];
  for (let i = 0; i < 26; i++) {
    const x = 470 + i * 32 + Math.sin(i * 7.3) * 8;
    const base = WATER_Y - 26 - Math.sin(x * 0.006 + 5) * 30;
    const hgt = 44 + ((i * 37) % 40);
    ctx.beginPath();
    ctx.moveTo(x, base - hgt);
    ctx.lineTo(x - 13, base);
    ctx.lineTo(x + 13, base);
    ctx.closePath(); ctx.fill();
  }
}

function drawWater(ctx, world, pal) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, pal[2]);
  grad.addColorStop(1, pal[3]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // Underwater fish shadows.
  for (const s of world.swimmers) {
    drawFish(ctx, s.x, s.y + Math.sin(s.phase * 0.7) * 6, s.size, s.dir, s.species.color, s.species.fin, s.phase, 0.34);
  }
  // The hooked fish, thrashing under the bobber.
  if (world.state === 'fighting' && world.hooked) {
    const sp = world.hooked.species;
    const fx = world.bobber.x + Math.sin(world.time * 3.1) * 30;
    drawFish(ctx, fx, WATER_Y + 52 + Math.sin(world.time * 5) * 10, 0.9 + sp.rarity * 0.14,
      Math.cos(world.time * 3.1) > 0 ? 1 : -1, sp.color, sp.fin, world.time * 14, 0.75);
  }

  // Surface sparkle and wave strokes.
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 42; i++) {
    const y = WATER_Y + 12 + ((i * 53) % 290);
    const x = ((i * 211 + world.time * (14 + (i % 5) * 6)) % (W + 120)) - 60;
    const len = 22 + (i % 4) * 14;
    ctx.globalAlpha = 0.12 + 0.2 * Math.abs(Math.sin(world.time * 1.4 + i));
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len / 2, y - 3, x + len, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Ripples.
  for (const r of world.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, r.alpha)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, WATER_Y + 5, r.r, r.r * 0.26, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Splash and sparkle particles.
  for (const p of world.particles) {
    ctx.fillStyle = p.color || 'rgba(230,245,255,0.9)';
    ctx.globalAlpha = Math.min(1, p.life * 1.6);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPier(ctx, world) {
  const dark = darkness(world.tod);
  // Posts going into the water.
  ctx.fillStyle = '#4a3626';
  for (const x of [70, 210, 350, 418]) ctx.fillRect(x, WATER_Y - 6, 16, 120);
  // Deck planks.
  ctx.fillStyle = '#7a5a3d';
  ctx.fillRect(0, WATER_Y - 16, PIER_END_X + 18, 18);
  ctx.fillStyle = '#8a6847';
  for (let x = 0; x < PIER_END_X + 18; x += 46) ctx.fillRect(x + 2, WATER_Y - 16, 42, 7);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1;
  for (let x = 0; x < PIER_END_X + 18; x += 46) { ctx.beginPath(); ctx.moveTo(x, WATER_Y - 16); ctx.lineTo(x, WATER_Y + 2); ctx.stroke(); }
  // Shore grass behind the pier start.
  ctx.fillStyle = '#3d6b45';
  ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(0, WATER_Y - 30);
  ctx.quadraticCurveTo(90, WATER_Y - 58, 170, WATER_Y - 16);
  ctx.lineTo(170, H); ctx.closePath(); ctx.fill();
  // Crate and bucket.
  ctx.fillStyle = '#9a7448';
  ctx.fillRect(96, WATER_Y - 52, 44, 36);
  ctx.strokeStyle = '#6e5233'; ctx.lineWidth = 3;
  ctx.strokeRect(96, WATER_Y - 52, 44, 36);
  ctx.beginPath(); ctx.moveTo(96, WATER_Y - 52); ctx.lineTo(140, WATER_Y - 16); ctx.stroke();
  ctx.fillStyle = '#5e7a8a';
  ctx.beginPath();
  ctx.moveTo(158, WATER_Y - 44); ctx.lineTo(188, WATER_Y - 44); ctx.lineTo(183, WATER_Y - 16); ctx.lineTo(163, WATER_Y - 16);
  ctx.closePath(); ctx.fill();
  if (world.inventory.length) {
    const top = world.inventory[world.inventory.length - 1].species;
    drawFish(ctx, 173, WATER_Y - 46, 0.42, 1, top.color, top.fin, world.time * 6, 1);
  }

  // Lantern post: brighter and warmer with each tier, glowing after dusk.
  const tier = world.upgrades.lantern;
  const lx = 252, ly = WATER_Y - 150;
  ctx.fillStyle = '#3d2c1e';
  ctx.fillRect(lx - 4, ly, 8, 134);
  ctx.fillRect(lx - 4, ly, 44, 7);
  const glowStrength = 0.25 + dark * 0.75 + tier * 0.12;
  const glow = ctx.createRadialGradient(lx + 36, ly + 26, 2, lx + 36, ly + 26, 90 + tier * 34);
  glow.addColorStop(0, `rgba(255,196,96,${0.55 * glowStrength})`);
  glow.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(lx - 110, ly - 110, 300, 300);
  ctx.strokeStyle = '#2c2015'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(lx + 36, ly + 7); ctx.lineTo(lx + 36, ly + 14); ctx.stroke();
  ctx.fillStyle = ['#f5d9a0', '#f7c873', '#ffbe55', '#ffd97a'][tier];
  rr(ctx, lx + 24, ly + 14, 24, 30, 9); ctx.fill();
  ctx.strokeStyle = '#8a5a2a'; ctx.stroke();
  ctx.fillStyle = '#fff6dd';
  ctx.beginPath(); ctx.arc(lx + 36, ly + 29, 6 + Math.sin(world.time * 9) * 0.8, 0, Math.PI * 2); ctx.fill();
}

function drawFisher(ctx, world) {
  const x = FISHER_X;
  const deckY = WATER_Y - 16;
  const bob = Math.sin(world.time * 1.8) * 1.6;
  const fighting = world.state === 'fighting';
  const lean = fighting ? 7 + Math.sin(world.time * 6) * 2.5 : world.state === 'charging' ? -world.charge * 8 : 0;

  ctx.save();
  ctx.translate(x + lean, deckY + bob);
  // Legs and boots.
  ctx.fillStyle = '#3a4a63';
  ctx.fillRect(-13, -52, 11, 44);
  ctx.fillRect(3, -52, 11, 44);
  ctx.fillStyle = '#2c2015';
  ctx.fillRect(-15, -10, 16, 9);
  ctx.fillRect(2, -10, 16, 9);
  // Coat.
  const coat = ctx.createLinearGradient(0, -118, 0, -44);
  coat.addColorStop(0, '#d96f4e');
  coat.addColorStop(1, '#b34f33');
  ctx.fillStyle = coat;
  rr(ctx, -19, -118, 40, 72, 12); ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.fillRect(-19, -62, 40, 6);
  // Scarf.
  ctx.fillStyle = '#f2c14e';
  rr(ctx, -14, -126, 32, 13, 6); ctx.fill();
  ctx.fillRect(-16, -116, 10, 26 + Math.sin(world.time * 3) * 3);
  // Head and hat.
  ctx.fillStyle = '#f0c297';
  ctx.beginPath(); ctx.arc(2, -138, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2c2015';
  ctx.beginPath(); ctx.arc(9, -140, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2c2015'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(8, -131, 5, 0.2, 1.5); ctx.stroke();
  ctx.fillStyle = '#e8b84b';
  ctx.beginPath(); ctx.ellipse(2, -150, 27, 7, -0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(2, -152, 15, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#b34f33';
  ctx.fillRect(-13, -156, 30, 6);
  // Arms reaching to the rod grip.
  ctx.strokeStyle = '#c45a3a';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(8, -104); ctx.lineTo(40, -88); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, -96); ctx.lineTo(30, -76); ctx.stroke();
  ctx.fillStyle = '#f0c297';
  ctx.beginPath(); ctx.arc(41, -88, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Rod, bending under charge or a fighting fish.
  const grip = { x: x + lean + 34, y: deckY + bob - 84 };
  let bend = 0;
  if (world.state === 'charging') bend = -world.charge * 46;
  else if (fighting) bend = 26 + (world.fight.tension / world.tensionCap()) * 58;
  else if (world.state === 'waiting' || world.state === 'bite') bend = 9 + Math.sin(world.time * 2.4) * 2;
  const tip = { x: ROD_TIP.x + lean, y: ROD_TIP.y + bob + bend * 0.35 };
  ctx.strokeStyle = ['#8a6847', '#a67c52', '#3a3f4a', '#e8e4f5'][world.upgrades.rod];
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(grip.x - 14, grip.y + 16);
  ctx.quadraticCurveTo(grip.x + 46, grip.y - 58 + bend * 0.4, tip.x, tip.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#c8ccd4';
  ctx.beginPath(); ctx.arc(grip.x + 8, grip.y + 4, 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#6e7684'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(grip.x + 8, grip.y + 4, 7, 0, Math.PI * 2); ctx.stroke();

  // Line and bobber.
  const b = world.bobber;
  const showBobber = ['flying', 'waiting', 'bite', 'fighting'].includes(world.state);
  if (showBobber) {
    const sag = world.state === 'flying' ? 8 : Math.max(6, 46 - (fighting ? world.fight.tension * 0.4 : 0));
    ctx.strokeStyle = 'rgba(240,246,255,0.75)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.max(tip.y, b.y) + sag, b.x, b.y);
    ctx.stroke();
    const dip = world.state === 'bite' ? 9 : world.state === 'waiting' ? Math.sin(world.time * 2.6) * 2.4 : 0;
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.arc(b.x, b.y + dip, 7, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#f7f3e8';
    ctx.beginPath(); ctx.arc(b.x, b.y + dip, 7, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#f2c14e';
    ctx.fillRect(b.x - 1.5, b.y + dip - 13, 3, 7);
    if (world.state === 'bite') {
      const pop = 1 + Math.sin(world.time * 16) * 0.14;
      ctx.save();
      ctx.translate(b.x, b.y - 52);
      ctx.scale(pop, pop);
      ctx.fillStyle = '#ffd23e';
      ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 2;
      rr(ctx, -15, -24, 30, 36, 9); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-6, 12); ctx.lineTo(0, 24); ctx.lineTo(7, 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#5c3d00';
      ctx.font = `900 27px ${FONT}`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, -5);
      ctx.restore();
    }
  }
}

function drawWeather(ctx, world) {
  if (world.weather === 'rain') {
    ctx.strokeStyle = 'rgba(190,220,245,0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const x = ((i * 97.3 + world.time * 260) % (W + 80)) - 40;
      const y = ((i * 61.7 + world.time * 620) % H);
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 17);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(40,55,80,0.18)';
    ctx.fillRect(0, 0, W, H);
  } else if (world.weather === 'fog') {
    for (let i = 0; i < 5; i++) {
      const y = WATER_Y - 70 + i * 52;
      const x = Math.sin(world.time * 0.14 + i * 2.1) * 90;
      const grad = ctx.createLinearGradient(0, y - 34, 0, y + 34);
      grad.addColorStop(0, 'rgba(225,235,242,0)');
      grad.addColorStop(0.5, 'rgba(225,235,242,0.34)');
      grad.addColorStop(1, 'rgba(225,235,242,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x - 100, y - 34, W + 200, 68);
    }
  }
  // Fireflies after dark.
  if (darkness(world.tod) > 0.6) {
    for (let i = 0; i < 22; i++) {
      const x = 60 + ((i * 149.7) % 700) + Math.sin(world.time * 0.7 + i * 2.4) * 26;
      const y = WATER_Y - 40 - ((i * 67.3) % 190) + Math.cos(world.time * 0.9 + i) * 15;
      const glow = 0.35 + 0.65 * Math.abs(Math.sin(world.time * 1.6 + i * 1.9));
      ctx.fillStyle = `rgba(255,230,130,${glow * 0.9})`;
      ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Birds by day.
  if (world.phase() === 'day' || world.phase() === 'dawn') {
    ctx.strokeStyle = 'rgba(30,40,60,0.65)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 4; i++) {
      const x = ((i * 330 + world.time * 34) % (W + 160)) - 80;
      const y = 92 + i * 34 + Math.sin(world.time * 2 + i) * 7;
      const flap = Math.sin(world.time * 9 + i * 2) * 6;
      ctx.beginPath();
      ctx.moveTo(x - 13, y + flap);
      ctx.quadraticCurveTo(x - 4, y - 5, x, y);
      ctx.quadraticCurveTo(x + 4, y - 5, x + 13, y + flap);
      ctx.stroke();
    }
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10,16,28,0.55)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fdf6e3';
  rr(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = '#d9b878'; ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 20); ctx.stroke();
}

function drawHud(ctx, world, muted) {
  ctx.fillStyle = 'rgba(12,20,34,0.55)';
  rr(ctx, 16, 14, 430, 48, 14); ctx.fill();
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.font = `800 21px ${FONT}`;
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath(); ctx.arc(42, 38, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a5a00';
  ctx.font = `900 14px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('c', 42, 39);
  ctx.textAlign = 'left';
  ctx.font = `800 21px ${FONT}`;
  ctx.fillStyle = '#fff6dd';
  ctx.fillText(`${world.coins}`, 60, 39);
  ctx.fillStyle = '#bcd6ea';
  ctx.font = `700 17px ${FONT}`;
  const phaseName = { dawn: 'Dawn', day: 'Day', dusk: 'Dusk', night: 'Night' }[world.phase()];
  const weatherName = { clear: '', rain: ' · Rain', fog: ' · Fog' }[world.weather];
  ctx.fillText(`Day ${world.day} · ${world.clockLabel()} · ${phaseName}${weatherName}`, 128, 39);
  ctx.fillText(`caught ${world.totalCatches}`, 356, 39);

  for (const btn of BUTTONS) {
    ctx.fillStyle = 'rgba(12,20,34,0.55)';
    rr(ctx, btn.x, btn.y, btn.w, btn.h, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(255,246,221,0.35)'; ctx.lineWidth = 1.5;
    rr(ctx, btn.x, btn.y, btn.w, btn.h, 12); ctx.stroke();
    ctx.fillStyle = '#fff6dd';
    ctx.font = `700 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(btn.id === 'mute' && muted ? 'Muted (M)' : btn.label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1);
  }
  ctx.textAlign = 'left';

  if (world.messageTimer > 0 && world.message) {
    ctx.font = `700 19px ${FONT}`;
    const w = ctx.measureText(world.message).width + 44;
    ctx.fillStyle = 'rgba(12,20,34,0.62)';
    rr(ctx, (W - w) / 2, H - 62, w, 42, 14); ctx.fill();
    ctx.fillStyle = '#fff6dd';
    ctx.textAlign = 'center';
    ctx.fillText(world.message, W / 2, H - 40);
    ctx.textAlign = 'left';
  }
}

function drawMeters(ctx, world) {
  if (world.state === 'charging') {
    const x = W / 2 - 190, y = H - 118, w = 380;
    ctx.fillStyle = 'rgba(12,20,34,0.6)';
    rr(ctx, x - 14, y - 34, w + 28, 66, 14); ctx.fill();
    ctx.fillStyle = '#fff6dd';
    ctx.font = `800 16px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('CAST POWER — release to throw', W / 2, y - 14);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    rr(ctx, x, y, w, 18, 9); ctx.fill();
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#7fd08c'); grad.addColorStop(0.6, '#f2c14e'); grad.addColorStop(1, '#e4572e');
    ctx.fillStyle = grad;
    rr(ctx, x, y, Math.max(18, w * world.charge), 18, 9); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = `700 12px ${FONT}`;
    ctx.fillText('shore', x + 30, y + 30);
    ctx.fillText('deep water', x + w - 42, y + 30);
    ctx.textAlign = 'left';
  }
  if (world.state === 'fighting' && world.fight) {
    const f = world.fight;
    const x = W / 2 - 230, y = H - 126, w = 460;
    const tensionRatio = f.tension / world.tensionCap();
    ctx.fillStyle = 'rgba(12,20,34,0.62)';
    rr(ctx, x - 16, y - 40, w + 32, 104, 14); ctx.fill();
    ctx.fillStyle = '#fff6dd';
    ctx.font = `800 16px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(f.surge ? '⚠️ IT SURGES — ease off!' : 'HOLD to reel in', W / 2, y - 18);
    // Distance bar.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    rr(ctx, x, y, w, 16, 8); ctx.fill();
    ctx.fillStyle = '#5ab0e6';
    rr(ctx, x, y, Math.max(16, w * (1 - f.distance / 118)), 16, 8); ctx.fill();
    ctx.fillStyle = '#dceefb';
    ctx.font = `700 12px ${FONT}`;
    ctx.fillText('distance to pier', x + w / 2, y + 9);
    // Tension bar with danger zone.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    rr(ctx, x, y + 26, w, 16, 8); ctx.fill();
    ctx.fillStyle = 'rgba(228,87,46,0.45)';
    rr(ctx, x + w * 0.8, y + 26, w * 0.2, 16, 8); ctx.fill();
    ctx.fillStyle = tensionRatio > 0.8 ? '#e4572e' : tensionRatio > 0.55 ? '#f2c14e' : '#7fd08c';
    rr(ctx, x, y + 26, Math.max(16, w * Math.min(1, tensionRatio)), 16, 8); ctx.fill();
    ctx.fillStyle = '#fff6dd';
    ctx.fillText('line tension', x + w / 2, y + 35);
    ctx.textAlign = 'left';
  }
}

function stars(ctx, x, y, rarity) {
  ctx.font = `20px ${FONT}`;
  ctx.textAlign = 'center';
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i < rarity ? RARITY_COLORS[rarity] : 'rgba(0,0,0,0.14)';
    ctx.fillText('★', x + (i - 2) * 24, y);
  }
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(10,16,30,0.28)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = `900 92px ${FONT}`;
  ctx.fillStyle = 'rgba(60,32,8,0.55)';
  ctx.fillText('Lantern Pier', W / 2 + 4, 176);
  ctx.fillStyle = '#fff6dd';
  ctx.fillText('Lantern Pier', W / 2, 170);
  ctx.font = `700 25px ${FONT}`;
  ctx.fillStyle = '#ffe3a3';
  ctx.fillText('Fourteen fish, one quiet lake, and a lantern that never goes out.', W / 2, 222);
  const pulse = 1 + Math.sin(world.time * 3.2) * 0.03;
  ctx.save();
  ctx.translate(W / 2, 300);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#e4572e';
  rr(ctx, -150, -30, 300, 60, 30); ctx.fill();
  ctx.fillStyle = '#fff6dd';
  ctx.font = `900 26px ${FONT}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('▶  Start fishing', 0, 2);
  ctx.restore();
  ctx.font = `600 18px ${FONT}`;
  ctx.fillStyle = 'rgba(255,246,221,0.92)';
  ctx.fillText('Hold & release to cast · click at the ! to hook · hold to reel, ease off on surges', W / 2, 372);
  ctx.fillText('Sell your catch, upgrade rod, bait and lantern, and fill the species log.  L = log · B = shop', W / 2, 402);
  ctx.textAlign = 'left';
}

function drawCatch(ctx, world) {
  const fish = world.lastCatch;
  if (!fish) return;
  const sp = fish.species;
  panel(ctx, W / 2 - 260, 150, 520, 430);
  ctx.textAlign = 'center';
  ctx.font = `900 30px ${FONT}`;
  ctx.fillStyle = '#5c3d1e';
  ctx.fillText(sp.rarity >= 4 ? '✨ A legendary catch! ✨' : 'You caught…', W / 2, 205);
  drawFish(ctx, W / 2, 300, 2.1, 1, sp.color, sp.fin, world.time * 7, 1);
  if (sp.rarity >= 3) {
    for (let i = 0; i < 14; i++) {
      const a = world.time * 1.4 + i * 0.45;
      ctx.fillStyle = RARITY_COLORS[sp.rarity];
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(world.time * 5 + i);
      ctx.beginPath();
      ctx.arc(W / 2 + Math.cos(a) * 180, 300 + Math.sin(a) * 62, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.font = `900 40px ${FONT}`;
  ctx.fillStyle = '#33302a';
  ctx.fillText(sp.name, W / 2, 412);
  stars(ctx, W / 2, 448, sp.rarity);
  ctx.font = `700 21px ${FONT}`;
  ctx.fillStyle = RARITY_COLORS[sp.rarity];
  ctx.fillText(RARITY_NAMES[sp.rarity], W / 2, 478);
  ctx.font = `800 24px ${FONT}`;
  ctx.fillStyle = '#5c3d1e';
  ctx.fillText(`${fish.kg.toFixed(2)} kg · worth ${fish.value} coins`, W / 2, 518);
  ctx.font = `600 16px ${FONT}`;
  ctx.fillStyle = '#8a7a5e';
  ctx.fillText('Click anywhere to cast again · sell it in the shop (B)', W / 2, 552);
  ctx.textAlign = 'left';
}

export const SHOP_ROWS = [];
function drawShop(ctx, world) {
  panel(ctx, W / 2 - 360, 110, 720, 580);
  ctx.textAlign = 'center';
  ctx.font = `900 38px ${FONT}`;
  ctx.fillStyle = '#5c3d1e';
  ctx.fillText('🏮 Pier Shop', W / 2, 168);
  ctx.font = `800 22px ${FONT}`;
  ctx.fillStyle = '#8a5a00';
  ctx.fillText(`You have ${world.coins} coins`, W / 2, 204);

  SHOP_ROWS.length = 0;
  const kinds = ['rod', 'bait', 'lantern'];
  const blurbs = {
    rod: 'Wider hook window, stronger line',
    bait: 'Faster bites, rarer fish',
    lantern: 'Rarer fish after dark',
  };
  kinds.forEach((kind, i) => {
    const y = 238 + i * 104;
    const tier = world.upgrades[kind];
    ctx.fillStyle = '#f7ead0';
    rr(ctx, W / 2 - 320, y, 640, 90, 14); ctx.fill();
    ctx.textAlign = 'left';
    ctx.font = `900 23px ${FONT}`;
    ctx.fillStyle = '#33302a';
    ctx.fillText(`${UPGRADES[kind].name}: ${UPGRADES[kind].tiers[tier]}`, W / 2 - 296, y + 34);
    ctx.font = `600 16px ${FONT}`;
    ctx.fillStyle = '#8a7a5e';
    ctx.fillText(blurbs[kind] + `  ·  tier ${tier + 1}/4`, W / 2 - 296, y + 62);
    for (let t = 0; t < 4; t++) {
      ctx.fillStyle = t <= tier ? '#f2c14e' : 'rgba(0,0,0,0.13)';
      ctx.beginPath(); ctx.arc(W / 2 + 108 + t * 26, y + 58, 8, 0, Math.PI * 2); ctx.fill();
    }
    const bx = W / 2 + 196, by = y + 16, bw = 104, bh = 58;
    if (tier >= 3) {
      ctx.fillStyle = '#cbbd9d';
      rr(ctx, bx, by, bw, bh, 12); ctx.fill();
      ctx.fillStyle = '#fff6dd';
      ctx.font = `900 18px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('MAX', bx + bw / 2, by + bh / 2 + 1);
    } else {
      const price = UPGRADES[kind].prices[tier + 1];
      const afford = world.coins >= price;
      ctx.fillStyle = afford ? '#3d8b57' : '#b8a888';
      rr(ctx, bx, by, bw, bh, 12); ctx.fill();
      ctx.fillStyle = '#fff6dd';
      ctx.font = `900 17px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('Upgrade', bx + bw / 2, by + 22);
      ctx.fillText(`${price} c`, bx + bw / 2, by + 43);
      SHOP_ROWS.push({ kind, x: bx, y: by, w: bw, h: bh });
    }
  });

  const sy = 238 + 3 * 104 + 6;
  const value = world.inventoryValue();
  ctx.fillStyle = value > 0 ? '#e4572e' : '#cbbd9d';
  rr(ctx, W / 2 - 320, sy, 640, 62, 14); ctx.fill();
  ctx.fillStyle = '#fff6dd';
  ctx.font = `900 23px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(value > 0 ? `Sell ${world.inventory.length} fish for ${value} coins` : 'Bucket is empty — go catch something', W / 2, sy + 32);
  if (value > 0) SHOP_ROWS.push({ kind: 'sell', x: W / 2 - 320, y: sy, w: 640, h: 62 });
  ctx.font = `600 16px ${FONT}`;
  ctx.fillStyle = '#8a7a5e';
  ctx.fillText('Click outside or press B / Esc to close', W / 2, sy + 92);
  ctx.textAlign = 'left';
}

function drawLog(ctx, world) {
  panel(ctx, W / 2 - 470, 60, 940, 680);
  ctx.textAlign = 'center';
  ctx.font = `900 38px ${FONT}`;
  ctx.fillStyle = '#5c3d1e';
  const found = SPECIES.filter((s) => world.log[s.id]).length;
  ctx.fillText(`📖 Species Log — ${found}/${SPECIES.length} discovered`, W / 2, 118);
  const cols = 4;
  const cellW = 218, cellH = 134;
  const startX = W / 2 - (cols * cellW) / 2 + 8;
  const startY = 140;
  SPECIES.forEach((sp, i) => {
    const x = startX + (i % cols) * cellW;
    const y = startY + Math.floor(i / cols) * cellH;
    const entry = world.log[sp.id];
    ctx.fillStyle = entry ? '#f7ead0' : '#e8e0cc';
    rr(ctx, x, y, cellW - 14, cellH - 14, 14); ctx.fill();
    if (entry) {
      drawFish(ctx, x + (cellW - 14) / 2, y + 40, 0.9, 1, sp.color, sp.fin, world.time * 5 + i, 1);
      ctx.font = `800 17px ${FONT}`;
      ctx.fillStyle = '#33302a';
      ctx.fillText(sp.name, x + (cellW - 14) / 2, y + 82);
      ctx.font = `700 14px ${FONT}`;
      ctx.fillStyle = RARITY_COLORS[sp.rarity];
      ctx.fillText(`${'★'.repeat(sp.rarity)} ${RARITY_NAMES[sp.rarity]}`, x + (cellW - 14) / 2, y + 101);
      ctx.fillStyle = '#8a7a5e';
      ctx.fillText(`×${entry.count} · best ${entry.bestKg.toFixed(2)} kg`, x + (cellW - 14) / 2, y + 118);
    } else {
      drawFish(ctx, x + (cellW - 14) / 2, y + 40, 0.9, 1, '#9a958a', '#7a756a', world.time * 5 + i, 0.5);
      ctx.font = `800 17px ${FONT}`;
      ctx.fillStyle = '#8a7a5e';
      ctx.fillText('???', x + (cellW - 14) / 2, y + 82);
      ctx.font = `700 14px ${FONT}`;
      ctx.fillStyle = RARITY_COLORS[sp.rarity];
      ctx.fillText(`${'★'.repeat(sp.rarity)} ${RARITY_NAMES[sp.rarity]}`, x + (cellW - 14) / 2, y + 101);
      ctx.fillStyle = '#a89a7e';
      const hint = { dawn: 'bites at dawn', day: 'bites by day', dusk: 'bites at dusk', night: 'bites at night', rain: 'comes with rain', any: 'bites anytime' }[sp.when];
      const zone = ['near shore', 'mid-water', 'deep water'][sp.zone];
      ctx.fillText(`${hint} · ${zone}`, x + (cellW - 14) / 2, y + 118);
    }
  });
  ctx.font = `600 16px ${FONT}`;
  ctx.fillStyle = '#8a7a5e';
  ctx.fillText('Click outside or press L / Esc to close', W / 2, 716);
  ctx.textAlign = 'left';
}

function drawDayEnd(ctx, world) {
  panel(ctx, W / 2 - 300, 140, 600, 500);
  ctx.textAlign = 'center';
  ctx.font = `900 40px ${FONT}`;
  ctx.fillStyle = '#5c3d1e';
  ctx.fillText(`🌙 Day ${world.day} reckoning`, W / 2, 212);
  const s = world.dayStats;
  const held = world.inventoryValue();
  ctx.font = `700 23px ${FONT}`;
  ctx.fillStyle = '#33302a';
  const rows = [
    ['Fish caught', `${s.catches}`],
    ['Coins from sales', `${s.sold} c`],
    ['Still in the bucket', `${world.inventory.length} fish · ${held} c`],
    ['Best catch', s.best ? `${s.best.species.name} (${s.best.value} c)` : '—'],
    ['Total coins', `${world.coins} c`],
  ];
  rows.forEach(([label, value], i) => {
    const y = 276 + i * 52;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8a7a5e';
    ctx.fillText(label, W / 2 - 240, y);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#33302a';
    ctx.font = `800 23px ${FONT}`;
    ctx.fillText(value, W / 2 + 240, y);
    ctx.font = `700 23px ${FONT}`;
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e4572e';
  rr(ctx, W / 2 - 150, 552, 300, 58, 29); ctx.fill();
  ctx.fillStyle = '#fff6dd';
  ctx.font = `900 24px ${FONT}`;
  ctx.fillText(`▶  Start day ${world.day + 1}`, W / 2, 582);
  ctx.textAlign = 'left';
}

export function draw(ctx, world, muted) {
  const pal = palette(world.tod);
  drawSky(ctx, world, pal);
  drawWater(ctx, world, pal);
  drawPier(ctx, world);
  drawFisher(ctx, world);
  drawWeather(ctx, world);
  if (world.state === 'title') drawTitle(ctx, world);
  else {
    drawHud(ctx, world, muted);
    drawMeters(ctx, world);
  }
  if (world.state === 'caught') drawCatch(ctx, world);
  if (world.panel === 'shop') drawShop(ctx, world);
  else if (world.panel === 'log') drawLog(ctx, world);
  else if (world.panel === 'dayend') drawDayEnd(ctx, world);
}
