// Lantern Pier world: one fisher, one lake, a day that turns from dawn to deep
// night while the weather drifts. Pure logic — rendering and sound read this state.
import { SPECIES, rollSpecies, rollCatch } from './fish.js';

export const W = 1280;
export const H = 800;
export const WATER_Y = 472;
export const PIER_END_X = 432;
export const FISHER_X = 356;
export const ROD_TIP = { x: 428, y: 318 };
const DAY_SECONDS = 240;

export const UPGRADES = {
  rod:     { name: 'Rod',     tiers: ['Bamboo Rod', 'Cedar Rod', 'Carbon Rod', 'Moonwood Rod'], prices: [0, 120, 350, 900] },
  bait:    { name: 'Bait',    tiers: ['Bread Crumbs', 'Worm Tin', 'Glow Lure', 'Starlight Lure'], prices: [0, 90, 280, 750] },
  lantern: { name: 'Lantern', tiers: ['Candle Jar', 'Paper Lantern', 'Brass Lantern', 'Firefly Lantern'], prices: [0, 80, 240, 640] },
};

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class World {
  constructor(seed = (Math.random() * 1e9) | 0) {
    this.rng = mulberry32(seed);
    this.state = 'title';
    this.panel = null; // 'log' | 'shop' | 'dayend'
    this.time = 0;
    this.day = 1;
    this.tod = 0.04; // 0 dawn .. 1 end of night
    this.weather = 'clear';
    this.weatherTimer = 50;
    this.coins = 25;
    this.upgrades = { rod: 0, bait: 0, lantern: 0 };
    this.inventory = []; // {species, kg, value}
    this.log = {}; // speciesId -> {count, bestKg}
    this.dayStats = { catches: 0, sold: 0, best: null };
    this.totalCatches = 0;
    this.events = [];
    this.message = '';
    this.messageTimer = 0;
    this.charge = 0;
    this.chargeDir = 1;
    this.bobber = { x: ROD_TIP.x, y: ROD_TIP.y, vx: 0, vy: 0, inWater: false };
    this.castZone = 1;
    this.waitTimer = 0;
    this.nibbleTimer = 0;
    this.biteTimer = 0;
    this.hooked = null; // {species, kg, value}
    this.fight = null; // {distance, tension, surge, surgeTimer, stamina}
    this.lastCatch = null;
    this.ripples = [];
    this.particles = [];
    this.swimmers = [];
    for (let i = 0; i < 10; i++) this.swimmers.push(this.newSwimmer(true));
    this.birdTimer = 6;
  }

  newSwimmer(anywhere = false) {
    const species = SPECIES[(this.rng() * SPECIES.length) | 0];
    const dir = this.rng() < 0.5 ? 1 : -1;
    return {
      species,
      x: anywhere ? 480 + this.rng() * 760 : dir > 0 ? 460 : 1260,
      y: WATER_Y + 46 + this.rng() * 250,
      dir,
      speed: 14 + this.rng() * 30,
      size: 0.5 + this.rng() * 0.9,
      phase: this.rng() * Math.PI * 2,
    };
  }

  phase() {
    if (this.tod < 0.13) return 'dawn';
    if (this.tod < 0.44) return 'day';
    if (this.tod < 0.60) return 'dusk';
    return 'night';
  }

  clockLabel() {
    const hours = 6 + this.tod * 18; // 06:00 -> 24:00
    const h = Math.floor(hours) % 24;
    const m = Math.floor((hours % 1) * 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  biteWindow() { return 0.85 + this.upgrades.rod * 0.22; }
  tensionCap() { return 100 + this.upgrades.rod * 14; }
  luck() {
    let luck = this.upgrades.bait * 0.35;
    if (this.phase() === 'night') luck += this.upgrades.lantern * 0.3;
    return luck;
  }
  inventoryValue() { return this.inventory.reduce((sum, f) => sum + f.value, 0); }

  say(text, seconds = 2.6) { this.message = text; this.messageTimer = seconds; }
  emit(event) { this.events.push(event); }

  startGame() {
    if (this.state !== 'title') return;
    this.state = 'idle';
    this.say('Hold to charge your cast, release to throw.', 4);
  }

  press() {
    if (this.panel) return;
    if (this.state === 'title') { this.startGame(); return; }
    if (this.state === 'idle') { this.state = 'charging'; this.charge = 0; this.chargeDir = 1; }
    else if (this.state === 'bite') this.hookFish();
    else if (this.state === 'caught') { this.state = 'idle'; this.lastCatch = null; }
  }

  release() {
    if (this.state === 'charging') this.cast();
  }

  cast() {
    const power = 0.25 + this.charge * 0.75;
    this.bobber = { x: ROD_TIP.x, y: ROD_TIP.y, vx: 260 + power * 560, vy: -(300 + power * 260), inWater: false };
    this.state = 'flying';
    this.emit('cast');
  }

  landBobber() {
    this.bobber.inWater = true;
    this.bobber.y = WATER_Y + 4;
    const span = (this.bobber.x - 500) / 700;
    this.castZone = span < 0.33 ? 0 : span < 0.72 ? 1 : 2;
    this.state = 'waiting';
    const baitSpeed = 1 - this.upgrades.bait * 0.16;
    this.waitTimer = (2.2 + this.rng() * 5.5) * baitSpeed;
    this.nibbleTimer = this.waitTimer * (0.35 + this.rng() * 0.4);
    this.addRipple(this.bobber.x, 1);
    this.splashParticles(this.bobber.x, WATER_Y, 10);
    this.emit('splash');
  }

  startBite() {
    this.state = 'bite';
    this.biteTimer = this.biteWindow();
    this.addRipple(this.bobber.x, 1.6);
    this.splashParticles(this.bobber.x, WATER_Y, 14);
    this.emit('bite');
  }

  hookFish() {
    const species = rollSpecies(this.rng, this.castZone, this.phase(), this.weather, this.luck());
    this.hooked = rollCatch(this.rng, species);
    const startDistance = 55 + this.castZone * 18 + this.rng() * 10;
    this.fight = { distance: startDistance, tension: 18, surge: false, surgeTimer: 1.2 + this.rng(), stamina: 1 };
    this.state = 'fighting';
    this.splashParticles(this.bobber.x, WATER_Y, 26);
    this.emit('hook');
    this.say('Fish on! Hold to reel — ease off when the line strains.', 3);
  }

  landFish() {
    const fish = this.hooked;
    this.hooked = null;
    this.fight = null;
    this.inventory.push(fish);
    this.totalCatches++;
    this.dayStats.catches++;
    if (!this.dayStats.best || fish.value > this.dayStats.best.value) this.dayStats.best = fish;
    const entry = this.log[fish.species.id] || { count: 0, bestKg: 0 };
    entry.count++;
    entry.bestKg = Math.max(entry.bestKg, fish.kg);
    this.log[fish.species.id] = entry;
    this.lastCatch = fish;
    this.state = 'caught';
    this.bobber.inWater = false;
    this.bobber.x = ROD_TIP.x; this.bobber.y = ROD_TIP.y;
    this.splashParticles(PIER_END_X + 30, WATER_Y, 30);
    this.emit(`caught:${fish.species.rarity}`);
  }

  loseFish(reason) {
    this.hooked = null;
    this.fight = null;
    this.state = 'idle';
    this.bobber.inWater = false;
    this.bobber.x = ROD_TIP.x; this.bobber.y = ROD_TIP.y;
    if (reason === 'snap') { this.emit('snap'); this.say('The line snapped! Release sooner when it strains.', 3); }
    else { this.emit('escape'); this.say('It shook the hook and slipped away…', 3); }
  }

  sellAll() {
    if (!this.inventory.length) { this.emit('denied'); return 0; }
    const total = this.inventoryValue();
    this.coins += total;
    this.dayStats.sold += total;
    this.inventory = [];
    this.emit('coin');
    return total;
  }

  buy(kind) {
    const tier = this.upgrades[kind];
    if (tier >= 3) { this.emit('denied'); return false; }
    const price = UPGRADES[kind].prices[tier + 1];
    if (this.coins < price) { this.emit('denied'); this.say('Not enough coins — sell some fish first.', 2.4); return false; }
    this.coins -= price;
    this.upgrades[kind]++;
    this.emit('buy');
    return true;
  }

  addRipple(x, scale = 1) { this.ripples.push({ x, r: 4, scale, alpha: 0.7 }); }
  splashParticles(x, y, count) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x, y, vx: (this.rng() - 0.5) * 190, vy: -(60 + this.rng() * 190),
        life: 0.5 + this.rng() * 0.5, size: 1.5 + this.rng() * 2.5,
      });
    }
  }
  sparkles(x, y, count, color) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (this.rng() - 0.5) * 160, y: y + (this.rng() - 0.5) * 90,
        vx: (this.rng() - 0.5) * 30, vy: -18 - this.rng() * 34,
        life: 0.9 + this.rng() * 0.9, size: 2 + this.rng() * 3, color,
      });
    }
  }

  update(dt, holding) {
    this.time += dt;
    if (this.messageTimer > 0) this.messageTimer -= dt;

    // The day turns even on the title screen, so the lake is alive behind it.
    if (this.state !== 'title' && !this.panel) {
      this.tod += dt / DAY_SECONDS;
      if (this.tod >= 1) {
        this.tod = 0.02;
        this.panel = 'dayend';
        this.emit('ui');
      }
    } else if (this.state === 'title') {
      this.tod = 0.52 + Math.sin(this.time * 0.02) * 0.05; // held at golden dusk
    }

    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0) {
      this.weatherTimer = 45 + this.rng() * 50;
      const roll = this.rng();
      this.weather = roll < 0.58 ? 'clear' : roll < 0.82 ? 'rain' : 'fog';
    }

    this.birdTimer -= dt;
    if (this.birdTimer <= 0) {
      this.birdTimer = 5 + this.rng() * 9;
      const phase = this.phase();
      if (phase === 'dawn' || phase === 'day') this.emit('bird');
      else if (phase === 'night') this.emit('frog');
    }

    for (const s of this.swimmers) {
      s.x += s.dir * s.speed * dt;
      s.phase += dt * 3;
      if (s.x < 450 || s.x > 1280) Object.assign(s, this.newSwimmer());
    }
    for (const r of this.ripples) { r.r += 46 * r.scale * dt; r.alpha -= dt * 0.55; }
    this.ripples = this.ripples.filter((r) => r.alpha > 0);
    for (const p of this.particles) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (!p.color) p.vy += 520 * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    if (this.rng() < dt * 0.7) this.addRipple(500 + this.rng() * 740, 0.6);

    if (this.panel) return;

    switch (this.state) {
      case 'charging': {
        this.charge += this.chargeDir * dt * 1.15;
        if (this.charge >= 1) { this.charge = 1; this.chargeDir = -1; }
        if (this.charge <= 0) { this.charge = 0; this.chargeDir = 1; }
        break;
      }
      case 'flying': {
        const b = this.bobber;
        b.vy += 640 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.y >= WATER_Y + 4 && b.vy > 0) this.landBobber();
        break;
      }
      case 'waiting': {
        this.waitTimer -= dt;
        this.nibbleTimer -= dt;
        if (this.nibbleTimer <= 0 && this.waitTimer > 0.4) {
          this.nibbleTimer = 0.8 + this.rng() * 1.6;
          this.addRipple(this.bobber.x, 0.8);
          this.emit('nibble');
        }
        if (this.waitTimer <= 0) this.startBite();
        break;
      }
      case 'bite': {
        this.biteTimer -= dt;
        if (this.biteTimer <= 0) {
          this.state = 'idle';
          this.bobber.inWater = false;
          this.bobber.x = ROD_TIP.x; this.bobber.y = ROD_TIP.y;
          this.emit('escape');
          this.say('Too slow — it took the bait and left.', 2.6);
        }
        break;
      }
      case 'fighting': {
        const f = this.fight;
        const strength = this.hooked.species.fight * (0.55 + 0.45 * f.stamina);
        f.stamina = Math.max(0.25, f.stamina - dt * 0.045);
        f.surgeTimer -= dt;
        if (f.surgeTimer <= 0) {
          f.surge = !f.surge;
          f.surgeTimer = f.surge ? 0.7 + this.rng() * 0.9 : 1.1 + this.rng() * 1.4;
          if (f.surge) { this.splashParticles(this.bobber.x, WATER_Y, 12); this.emit('splash'); }
        }
        if (holding) {
          f.distance -= (15 - strength * 4.5) * dt;
          f.tension += (13 + strength * 11 + (f.surge ? 26 * strength : 0)) * dt;
          if (this.rng() < dt * 14) this.emit('reel');
        } else {
          f.tension -= 30 * dt;
          f.distance += (f.surge ? 9 * strength : 1.6) * dt;
        }
        f.tension = Math.max(0, f.tension);
        // The fish drags the bobber around as it fights.
        this.bobber.x = Math.min(1210, Math.max(470, 470 + f.distance * 7.4 + Math.sin(this.time * 2.1) * 16));
        this.bobber.y = WATER_Y + 4 + Math.sin(this.time * 7) * 3;
        if (f.tension > this.tensionCap() * 0.82 && this.rng() < dt * 3) this.emit('strain');
        if (f.tension >= this.tensionCap()) this.loseFish('snap');
        else if (f.distance <= 0) this.landFish();
        else if (f.distance >= 118) this.loseFish('escape');
        break;
      }
      default: break;
    }
  }

  nextDay() {
    this.day++;
    this.dayStats = { catches: 0, sold: 0, best: null };
    this.panel = null;
    if (this.state !== 'idle') this.state = 'idle';
    this.say(`Day ${this.day} on the pier. The lake is waiting.`, 3);
  }
}
