// One fighter: body, state machine, and per-frame movement.
// x is the centre of the feet; y is the feet's height above the floor.
// facing is 1 (right) or -1 (left). States: idle, walk, jump, block,
// attack, hit, ko, win. The main loop drives stepFighter once per frame.
import { ARENA, FIGHTER, MOVES, SPECIAL } from './config.js';

export function createFighter(def, index) {
  return {
    index,
    def,
    x: def.startX,
    y: ARENA.floorY,
    vx: 0,
    vy: 0,
    facing: index === 0 ? 1 : -1,
    health: FIGHTER.maxHealth,
    meter: 0,
    roundsWon: 0,
    state: 'idle',
    stateTime: 0,
    attackName: null,
    attackTimer: 0,
    attackHasHit: false,
    isSpecial: false,
    specialSpawned: false,
    flash: 0,
    onGround: true,
  };
}

export function resetFighter(f, roundStart) {
  f.x = f.def.startX;
  f.y = ARENA.floorY;
  f.vx = 0;
  f.vy = 0;
  f.facing = f.index === 0 ? 1 : -1;
  f.health = FIGHTER.maxHealth;
  f.meter = roundStart ? 0 : f.meter;
  f.state = 'idle';
  f.stateTime = 0;
  f.attackName = null;
  f.attackTimer = 0;
  f.attackHasHit = false;
  f.isSpecial = false;
  f.specialSpawned = false;
  f.flash = 0;
  f.onGround = true;
}

// The body rectangle, used for pushing bodies apart and projectile hits.
export function bodyHitbox(f) {
  const h = f.state === 'block' ? FIGHTER.blockHeight : FIGHTER.height;
  return {
    x: f.x - FIGHTER.width / 2,
    y: f.y - h,
    w: FIGHTER.width,
    h,
  };
}

// Is this fighter in a state where an attack can reach its active frames?
export function attackIsActive(f) {
  if (f.state !== 'attack' || !f.attackName) return false;
  const move = f.isSpecial ? SPECIAL : MOVES[f.attackName];
  return f.attackTimer >= move.startup && f.attackTimer < move.startup + move.active;
}

// The attack's hitbox: from the attacker's front edge, reaching out.
export function attackHitbox(f) {
  const move = f.isSpecial ? SPECIAL : MOVES[f.attackName];
  const front = f.x + f.facing * (FIGHTER.width / 2);
  const reach = f.isSpecial ? 40 : move.reach;
  return {
    x: f.facing > 0 ? front : front - reach,
    y: f.y - 118,
    w: reach,
    h: 88,
  };
}

// Blocking only counts when the fighter is standing guard facing the foe.
export function isBlocking(f, attacker) {
  if (f.state !== 'block') return false;
  const toward = attacker.x > f.x ? 1 : -1;
  return f.facing === toward;
}

function startAttack(f, name, isSpecial) {
  f.state = 'attack';
  f.stateTime = 0;
  f.attackName = name;
  f.attackTimer = 0;
  f.attackHasHit = false;
  f.isSpecial = isSpecial;
  f.specialSpawned = false;
  f.vx = 0;
}

export function knockOut(f) {
  f.state = 'ko';
  f.stateTime = 0;
  f.attackName = null;
  f.vx = 0;
  f.vy = 0;
}

export function celebrate(f) {
  f.state = 'win';
  f.stateTime = 0;
  f.attackName = null;
  f.vx = 0;
  f.vy = 0;
}

// One simulation frame. hooks.onSpecial(f) fires when a special's
// projectile must appear; hooks.onJump(f) / hooks.onLand(f) feed sounds.
export function stepFighter(f, input, foe, hooks = {}) {
  f.stateTime += 1;
  if (f.flash > 0) f.flash -= 1;

  // Down for the count, or celebrating: nothing else happens.
  if (f.state === 'ko' || f.state === 'win') return;

  // Hit stun: slide on knockback, then recover. Knockback decays every
  // frame so the push is a shove of ~30 px, not a slide across the stage.
  if (f.state === 'hit') {
    f.vx *= 0.8;
    f.x += f.vx;
    f.x = Math.max(ARENA.leftWall + FIGHTER.width / 2,
      Math.min(ARENA.rightWall - FIGHTER.width / 2, f.x));
    applyVertical(f, {});
    if (f.stateTime * (1000 / 60) >= f.hitStunMs) {
      f.state = 'idle';
      f.stateTime = 0;
      f.vx = 0;
    }
    return;
  }

  // Mid-attack: advance the timer, fire the special at its spawn frame,
  // and return to idle when the whole move is done.
  if (f.state === 'attack') {
    f.attackTimer += 1;
    const move = f.isSpecial ? SPECIAL : MOVES[f.attackName];
    if (f.isSpecial && !f.specialSpawned && f.attackTimer >= SPECIAL.spawnFrame) {
      f.specialSpawned = true;
      if (hooks.onSpecial) hooks.onSpecial(f);
    }
    const total = move.startup + move.active + move.recovery;
    if (f.attackTimer >= total) {
      f.state = 'idle';
      f.stateTime = 0;
      f.attackName = null;
      f.isSpecial = false;
    }
    applyVertical(f, hooks);
    return;
  }

  // Free to act: face the foe, then read the controls.
  f.facing = foe.x >= f.x ? 1 : -1;

  if (f.onGround && input.block) {
    f.state = 'block';
    f.vx = 0;
  } else if (f.onGround && input.jump) {
    f.vy = FIGHTER.jumpVelocity;
    f.onGround = false;
    f.state = 'jump';
    f.stateTime = 0;
    if (hooks.onJump) hooks.onJump(f);
  } else if (f.onGround && input.special && f.meter >= SPECIAL.cost) {
    f.meter -= SPECIAL.cost;
    startAttack(f, 'special', true);
    if (hooks.onSpecialStart) hooks.onSpecialStart(f);
  } else if (f.onGround && input.jab) {
    startAttack(f, 'jab', false);
  } else if (f.onGround && input.kick) {
    startAttack(f, 'kick', false);
  } else if (f.onGround && input.uppercut) {
    startAttack(f, 'uppercut', false);
  } else if (f.onGround && input.move !== 0) {
    f.state = 'walk';
    f.vx = input.move * FIGHTER.walkSpeed;
  } else if (f.onGround) {
    f.state = 'idle';
    f.vx = 0;
  }

  f.x += f.vx;
  f.x = Math.max(ARENA.leftWall + FIGHTER.width / 2,
    Math.min(ARENA.rightWall - FIGHTER.width / 2, f.x));
  applyVertical(f, hooks);
}

function applyVertical(f, hooks) {
  if (f.onGround) return;
  f.vy += FIGHTER.gravity;
  f.y += f.vy;
  if (f.y >= ARENA.floorY) {
    f.y = ARENA.floorY;
    f.vy = 0;
    f.onGround = true;
    if (f.state === 'jump') {
      f.state = 'idle';
      f.stateTime = 0;
    }
    if (hooks.onLand) hooks.onLand(f);
  }
}
