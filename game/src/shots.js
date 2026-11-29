// Screenshot poses: deterministic game states for ?shot=, built from
// the real simulation objects — no fake overlays, just the game posed.
// In shot mode the simulation is frozen and only rendering runs.
import { ARENA, FIGHTER } from './config.js';
import { createProjectile } from './combat.js';

function poseFighter(f, x, health, meter, state, attackName, attackTimer) {
  f.x = x;
  f.y = ARENA.floorY;
  f.vx = 0;
  f.vy = 0;
  f.health = health;
  f.meter = meter;
  f.state = state;
  f.stateTime = 24;
  f.attackName = attackName || null;
  f.attackTimer = attackTimer || 0;
  f.attackHasHit = false;
  f.isSpecial = false;
  f.specialSpawned = false;
  f.flash = 0;
  f.onGround = true;
}

export function applyShot(game, name) {
  const [p1, p2] = game.fighters;
  p1.facing = 1;
  p2.facing = -1;
  game.combat.projectiles = [];
  game.combat.sparks = [];
  game.combat.texts = [];
  game.combat.shake = 0;
  game.combat.hitStop = 0;
  game.combat.slowmo = 0;
  game.banner = null;

  if (name === 'start') {
    game.phase = 'title';
    game.round = 1;
    game.timer = 60;
    poseFighter(p1, 330, 100, 0, 'idle');
    poseFighter(p2, 630, 100, 0, 'idle');
    return;
  }

  if (name === 'fight') {
    // Mid-exchange: Ember's kick is out, Glace takes a clean kick, health traded.
    game.phase = 'fight';
    game.round = 1;
    game.timer = 47;
    poseFighter(p1, 420, 78, 34, 'attack', 'kick', 10);
    poseFighter(p2, 540, 86, 22, 'hit');
    game.combat.texts = [{ x: 540, y: 300, value: '10', color: '#ffffff', life: 40 }];
    return;
  }

  if (name === 'special') {
    // Both specials in the air at once, meters just spent.
    game.phase = 'fight';
    game.round = 1;
    game.timer = 33;
    p1.roundsWon = 0;
    p2.roundsWon = 0;
    poseFighter(p1, 300, 64, 12, 'attack', 'special', 20);
    p1.isSpecial = true;
    p1.specialSpawned = true;
    poseFighter(p2, 660, 71, 8, 'attack', 'special', 20);
    p2.isSpecial = true;
    p2.specialSpawned = true;
    const fire = createProjectile(p1, 'fire');
    fire.x = 430;
    const ice = createProjectile(p2, 'ice');
    ice.x = 530;
    game.combat.projectiles = [fire, ice];
    game.combat.shotsFired = 2;
    return;
  }

  if (name === 'ko') {
    // Glace is down, Ember celebrates, K.O. banner, one round pip lit.
    game.phase = 'roundEnd';
    game.round = 1;
    game.timer = 21;
    p1.roundsWon = 1;
    p2.roundsWon = 0;
    poseFighter(p1, 420, 82, 46, 'win');
    poseFighter(p2, 560, 0, 30, 'ko');
    game.bannerText = 'K.O.!';
    game.bannerSub = 'EMBER takes Round 1';
    return;
  }

  // Unknown shot name: fall back to the title screen.
  game.phase = 'title';
  game.round = 1;
  game.timer = 60;
  poseFighter(p1, 330, 100, 0, 'idle');
  poseFighter(p2, 630, 100, 0, 'idle');
}
