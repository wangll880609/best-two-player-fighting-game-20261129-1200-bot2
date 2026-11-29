// Ember Clash — the match loop. A fixed 60 Hz step with an accumulator;
// phases: title -> intro -> fight -> roundEnd -> matchEnd. The game
// object is exposed as window.__emberClash so tests can drive it.
import { ARENA, FIGHTER, MATCH, PLAYERS, SPECIAL } from './config.js';
import { createInput } from './input.js';
import { createFighter, resetFighter, stepFighter, knockOut, celebrate } from './fighter.js';
import {
  createCombat, createProjectile, resolveAttack, resolveProjectiles,
  separateBodies, stepEffects, declareRoundWinner,
} from './combat.js';
import { createAudio } from './audio.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const input = createInput();
const audio = createAudio();
const combat = createCombat();

const game = {
  phase: 'title',
  round: 1,
  timer: MATCH.roundSeconds,
  fighters: [createFighter(PLAYERS[0], 0), createFighter(PLAYERS[1], 1)],
  combat,
  banner: null,
  bannerText: '',
  bannerSub: '',
  phaseTime: 0,
  koPending: null,
  shotMode: false,
};

// A special's projectile appears from the fighter's own step hook.
function spawnSpecial(f) {
  const kind = f.index === 0 ? 'fire' : 'ice';
  combat.projectiles.push(createProjectile(f, kind));
  combat.shotsFired += 1;
  audio.special();
}

function startRound() {
  for (const f of game.fighters) resetFighter(f, game.round === 1);
  game.timer = MATCH.roundSeconds;
  game.phase = 'intro';
  game.phaseTime = 0;
  game.banner = null;
  game.koPending = null;
  audio.round();
}

function startMatch() {
  game.round = 1;
  for (const f of game.fighters) {
    f.roundsWon = 0;
    f.meter = 0;
  }
  startRound();
}

function endRound(winnerIndex, reason) {
  const winner = game.fighters[winnerIndex];
  const loser = game.fighters[1 - winnerIndex];
  if (reason === 'ko') {
    knockOut(loser);
    celebrate(winner);
  }
  game.phase = 'roundEnd';
  game.phaseTime = 0;
  game.bannerText = reason === 'ko' ? 'K.O.!' : 'DRAW';
  game.bannerSub = reason === 'ko'
    ? `${winner.def.name} takes Round ${game.round}`
    : 'Time up — replay the round';
  if (reason === 'ko') {
    winner.roundsWon += 1;
    audio.ko();
  }
}

function endMatch(winnerIndex) {
  const winner = game.fighters[winnerIndex];
  celebrate(winner);
  knockOut(game.fighters[1 - winnerIndex]);
  game.phase = 'matchEnd';
  game.phaseTime = 0;
  game.bannerText = `${winner.def.name} WINS!`;
  game.bannerSub = `${winner.def.name} ${winner.def.title} takes the match`;
  audio.ko();
}

// One fixed 60 Hz step of the fight.
function stepFight(dtMs) {
  const [p1, p2] = game.fighters;

  // Hit-stop freezes the fighters but the clock keeps its own time.
  if (combat.hitStop > 0) {
    stepEffects(combat, dtMs);
    return;
  }

  const polled = input.poll();
  if (polled.mute) audio.toggleMute();

  const hooks = {
    onSpecial: spawnSpecial,
    onJump: () => audio.jump(),
    onLand: () => {},
  };
  stepFighter(p1, polled.p1, p2, hooks);
  stepFighter(p2, polled.p2, p1, hooks);
  separateBodies(p1, p2);

  const onResult = (result) => {
    if (result === 'hit') audio.hit();
    else audio.block();
  };
  resolveAttack(combat, p1, p2, onResult);
  resolveAttack(combat, p2, p1, onResult);
  resolveProjectiles(combat, game.fighters, onResult);

  // A fighter at zero health: 900 ms of slow-mo, then the round is called.
  if (!game.koPending) {
    if (p1.health <= 0 && p2.health <= 0) {
      game.koPending = { winner: -1, reason: 'ko' };
      declareRoundWinner(combat, null, null);
    } else if (p1.health <= 0) {
      game.koPending = { winner: 1, reason: 'ko' };
      declareRoundWinner(combat, p2, p1);
    } else if (p2.health <= 0) {
      game.koPending = { winner: 0, reason: 'ko' };
      declareRoundWinner(combat, p1, p2);
    }
  }

  game.timer -= dtMs / 1000;
  if (game.timer <= 0 && !game.koPending) {
    game.timer = 0;
    endRound(0, 'draw');
    return;
  }

  stepEffects(combat, dtMs);

  if (game.koPending && combat.slowmo <= 0) {
    const { winner, reason } = game.koPending;
    game.koPending = null;
    if (winner === -1) {
      endRound(0, 'draw');
    } else if (game.fighters[winner].roundsWon + 1 >= MATCH.roundsToWin) {
      game.fighters[winner].roundsWon += 1;
      endMatch(winner);
    } else {
      endRound(winner, reason);
    }
  }
}

// The phase machine, driven once per rendered frame with real time.
let lastNow = performance.now();
let accumulator = 0;
const STEP_MS = 1000 / 60;

function frame(nowMs) {
  const elapsed = Math.min(100, nowMs - lastNow);
  lastNow = nowMs;

  if (!game.shotMode) {
    if (game.phase === 'fight') {
      // Input is polled inside stepFight, once per simulation step, so a
      // tap is never cleared by an outer poll before the step sees it.
      const scale = combat.slowmo > 0 ? 0.35 : 1;
      accumulator += elapsed * scale;
      while (accumulator >= STEP_MS) {
        accumulator -= STEP_MS;
        stepFight(STEP_MS);
        if (game.phase !== 'fight') break;
      }
    } else {
      const polled = input.poll();
      if (polled.mute) audio.toggleMute();

      if (game.phase === 'title') {
        if (polled.start) {
          audio.unlock();
          startMatch();
        }
      } else if (game.phase === 'intro') {
        game.phaseTime += elapsed;
        if (game.phaseTime >= MATCH.introMs) {
          game.phase = 'fight';
          game.phaseTime = 0;
          game.banner = 'FIGHT!';
          setTimeout(() => { if (game.phase === 'fight') game.banner = null; }, 700);
        }
      } else if (game.phase === 'roundEnd') {
        game.phaseTime += elapsed;
        stepEffects(combat, elapsed);
        if (game.phaseTime >= MATCH.roundEndMs) {
          if (game.fighters[0].roundsWon >= MATCH.roundsToWin) endMatch(0);
          else if (game.fighters[1].roundsWon >= MATCH.roundsToWin) endMatch(1);
          else {
            game.round += 1;
            startRound();
          }
        }
      } else if (game.phase === 'matchEnd') {
        stepEffects(combat, elapsed);
        if (polled.rematch) startMatch();
      }
    }
  }

  render(ctx, game, nowMs);
  requestAnimationFrame(frame);
}

// Shot mode (?shot=start|fight|special|ko): pose once, render only.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  game.shotMode = true;
  applyShot(game, shot);
}

window.__emberClash = game;
requestAnimationFrame(frame);
