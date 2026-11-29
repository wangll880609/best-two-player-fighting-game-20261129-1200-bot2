// Ember Clash — every tuning number in one place.
// Arena: a 960x540 rooftop stage, floor at y=452, walls at x=36 and x=924.
export const ARENA = {
  width: 960,
  height: 540,
  floorY: 452,
  leftWall: 36,
  rightWall: 924,
};

// Match shape: 60-second rounds, first to 2 round wins takes the match.
export const MATCH = {
  roundSeconds: 60,
  roundsToWin: 2,
  introMs: 1400,
  roundEndMs: 1800,
  slowmoMs: 900,
  hitStopMs: 70,
  blockStunMs: 160,
};

// One fighter's body and movement.
export const FIGHTER = {
  width: 64,
  height: 132,
  blockHeight: 95,
  walkSpeed: 3.4,
  jumpVelocity: -13.5,
  gravity: 0.75,
  maxHealth: 100,
  maxMeter: 100,
  specialCost: 50,
};

// Normal moves, shared by both fighters. Reach is measured from the
// attacker's front edge; stun is how long the defender is locked in hit.
export const MOVES = {
  jab: { damage: 6, reach: 62, startup: 5, active: 3, recovery: 9, stunMs: 300, meterGain: 8 },
  kick: { damage: 10, reach: 92, startup: 9, active: 4, recovery: 15, stunMs: 420, meterGain: 12 },
  uppercut: { damage: 14, reach: 70, startup: 13, active: 4, recovery: 20, stunMs: 520, meterGain: 16 },
};

// The meter special: a projectile fired at the end of the wind-up.
// `active` is the few frames the caster's hand is out; the projectile
// itself does the damage, so the melee hitbox is never used for it.
export const SPECIAL = {
  damage: 16,
  speed: 7.5,
  width: 34,
  height: 22,
  startup: 16,
  active: 4,
  recovery: 24,
  spawnFrame: 13,
  cost: 50,
};

// Meter gained when a hit lands clean, and when the defender blocks.
export const METER = {
  defenderOnCleanHit: 14,
  defenderOnBlock: 6,
  attackerOnBlock: 4,
};

// The two fighters: name, colours, and where they start.
export const PLAYERS = [
  {
    name: 'EMBER',
    title: 'the Flame Brawler',
    main: '#e2482e',
    dark: '#8f1d12',
    trim: '#ffb347',
    glow: '#ff7a3c',
    startX: 300,
  },
  {
    name: 'GLACE',
    title: 'the Frost Striker',
    main: '#2e9fd8',
    dark: '#144a72',
    trim: '#bfefff',
    glow: '#7fd4ff',
    startX: 660,
  },
];
