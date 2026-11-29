// Combat: hits, blocks, projectiles, and the juice around them —
// sparks, screen shake, hit-stop, slow-mo, floating damage numbers.
// A fighter's attack lands once per swing; a projectile lands once each.
import { ARENA, FIGHTER, MATCH, METER, MOVES, SPECIAL } from './config.js';
import { attackHitbox, attackIsActive, bodyHitbox, isBlocking } from './fighter.js';

export function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function createProjectile(owner, kind) {
  const front = owner.x + owner.facing * (FIGHTER.width / 2 + SPECIAL.width / 2);
  return {
    kind,
    owner: owner.index,
    x: front,
    y: owner.y - 88,
    vx: owner.facing * SPECIAL.speed,
    w: SPECIAL.width,
    h: SPECIAL.height,
    life: 240,
  };
}

export function createCombat() {
  return {
    projectiles: [],
    sparks: [],
    texts: [],
    shake: 0,
    hitStop: 0,
    slowmo: 0,
    shotsFired: 0,
  };
}

function addSpark(combat, x, y, color, count = 10) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 2 + Math.random() * 4;
    combat.sparks.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1,
      life: 18 + Math.floor(Math.random() * 10),
      color,
    });
  }
}

function addText(combat, x, y, value, color) {
  combat.texts.push({ x, y, value, color, life: 40 });
}

// Apply one landed blow: damage or chip, stun, knockback, meter, juice.
// Returns 'hit' or 'block' so the caller can play the right sound.
export function applyHit(combat, attacker, defender, damage, stunMs, knockback) {
  const blocked = isBlocking(defender, attacker);
  const box = bodyHitbox(defender);
  const cx = box.x + box.w / 2;
  const cy = box.y + 24;

  if (blocked) {
    // Chip damage can never finish a fighter off.
    defender.health = Math.max(1, defender.health - 2);
    defender.state = 'hit';
    defender.stateTime = 0;
    defender.hitStunMs = MATCH.blockStunMs;
    defender.vx = attacker.facing * 1.5;
    defender.flash = 4;
    defender.meter = Math.min(FIGHTER.maxMeter, defender.meter + METER.defenderOnBlock);
    attacker.meter = Math.min(FIGHTER.maxMeter, attacker.meter + METER.attackerOnBlock);
    addSpark(combat, cx, cy, '#9fd8ff', 6);
    addText(combat, cx, cy - 18, 'BLOCK', '#bfefff');
    combat.shake = Math.max(combat.shake, 2);
    return 'block';
  }

  defender.health = Math.max(0, defender.health - damage);
  defender.state = 'hit';
  defender.stateTime = 0;
  defender.hitStunMs = stunMs;
  defender.vx = attacker.facing * knockback;
  defender.flash = 6;
  defender.meter = Math.min(FIGHTER.maxMeter, defender.meter + METER.defenderOnCleanHit);
  addSpark(combat, cx, cy, attacker.def.trim, 12);
  addText(combat, cx, cy - 18, String(damage), '#ffffff');
  combat.hitStop = MATCH.hitStopMs;
  combat.shake = Math.max(combat.shake, 5);
  return 'hit';
}

// A swing that is in its active frames and has not landed yet. Specials
// never resolve as melee: their projectile does the damage.
export function resolveAttack(combat, attacker, defender, onResult) {
  if (attacker.isSpecial) return;
  if (!attackIsActive(attacker) || attacker.attackHasHit) return;
  if (!rectsOverlap(attackHitbox(attacker), bodyHitbox(defender))) return;
  attacker.attackHasHit = true;
  const move = MOVES[attacker.attackName];
  const result = applyHit(combat, attacker, defender, move.damage, move.stunMs, 6);
  if (result === 'hit') {
    attacker.meter = Math.min(FIGHTER.maxMeter, attacker.meter + move.meterGain);
  }
  if (onResult) onResult(result, defender);
}

// Move projectiles, check them against the foe's body, drop spent ones.
export function resolveProjectiles(combat, fighters, onResult) {
  for (const p of combat.projectiles) {
    p.x += p.vx;
    p.life -= 1;
    const foe = fighters[1 - p.owner];
    if (foe.state !== 'ko' && rectsOverlap(p, bodyHitbox(foe))) {
      p.life = 0;
      const result = applyHit(combat, fighters[p.owner], foe, SPECIAL.damage, 420, 7);
      if (onResult) onResult(result, foe);
    }
  }
  combat.projectiles = combat.projectiles.filter(
    (p) => p.life > 0 && p.x > -60 && p.x < ARENA.width + 60,
  );
}

// Bodies cannot pass through each other: push both apart on overlap.
export function separateBodies(a, b) {
  const overlap = (FIGHTER.width - Math.abs(a.x - b.x));
  if (overlap <= 0) return;
  if (Math.abs(a.y - b.y) > 100) return;
  const push = overlap / 2 + 0.5;
  if (a.x < b.x) {
    a.x -= push;
    b.x += push;
  } else {
    a.x += push;
    b.x -= push;
  }
  for (const f of [a, b]) {
    f.x = Math.max(ARENA.leftWall + FIGHTER.width / 2,
      Math.min(ARENA.rightWall - FIGHTER.width / 2, f.x));
  }
}

// Decay the juice: shake, hit-stop, slow-mo, sparks, floating text.
export function stepEffects(combat, dtMs) {
  if (combat.shake > 0) combat.shake = Math.max(0, combat.shake - dtMs / 16);
  if (combat.hitStop > 0) combat.hitStop = Math.max(0, combat.hitStop - dtMs);
  if (combat.slowmo > 0) combat.slowmo = Math.max(0, combat.slowmo - dtMs);
  for (const s of combat.sparks) {
    s.x += s.vx;
    s.y += s.vy;
    s.vy += 0.15;
    s.life -= 1;
  }
  combat.sparks = combat.sparks.filter((s) => s.life > 0);
  for (const t of combat.texts) {
    t.y -= 0.9;
    t.life -= 1;
  }
  combat.texts = combat.texts.filter((t) => t.life > 0);
}

// A fighter's health hit zero: slow-mo first, then the round is called.
export function declareRoundWinner(combat, winner, loser) {
  combat.slowmo = MATCH.slowmoMs;
  return { winner, loser };
}
