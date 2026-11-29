// All drawing lives here and nowhere else: the rooftop stage, the two
// fighters drawn from shapes, projectiles, the HUD, and the title and
// banner screens. Canvas is 960x540; the floor sits at y=452.
import { ARENA, FIGHTER, MATCH } from './config.js';

const LANTERN_X = [120, 300, 480, 660, 840];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawStage(ctx, nowMs) {
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, ARENA.floorY);
  sky.addColorStop(0, '#1d1440');
  sky.addColorStop(0.55, '#57244d');
  sky.addColorStop(1, '#c65a3a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, ARENA.width, ARENA.floorY);

  // Pale moon, low in the sky and clear of the HUD.
  ctx.fillStyle = '#f5ead0';
  ctx.beginPath();
  ctx.arc(700, 168, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e2d3ae';
  ctx.beginPath();
  ctx.arc(690, 160, 7, 0, Math.PI * 2);
  ctx.arc(710, 178, 5, 0, Math.PI * 2);
  ctx.fill();

  // Rooftop silhouettes behind the arena.
  ctx.fillStyle = '#241a33';
  const roofs = [[0, 380, 180, 72], [170, 400, 220, 52], [380, 372, 200, 80], [570, 398, 190, 54], [750, 378, 210, 74]];
  for (const [x, y, w, h] of roofs) {
    ctx.fillRect(x, y, w, h);
    ctx.fillRect(x + w * 0.3, y - 18, 26, 18);
  }
  // Tiny lit windows in the rooftops.
  ctx.fillStyle = '#ffd27a';
  for (let i = 0; i < 14; i++) {
    const wx = 30 + ((i * 67) % 880);
    const wy = 392 + ((i * 37) % 46);
    ctx.fillRect(wx, wy, 7, 9);
  }

  // Paper lanterns on strings, hanging below the HUD and swaying.
  for (let i = 0; i < LANTERN_X.length; i++) {
    const sway = Math.sin(nowMs / 900 + i * 1.3) * 6;
    const cx = LANTERN_X[i] + sway;
    const cy = 142;
    ctx.strokeStyle = '#3a2c22';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(LANTERN_X[i], 84);
    ctx.lineTo(cx, cy - 18);
    ctx.stroke();
    ctx.fillStyle = i % 2 === 0 ? '#ff5a3c' : '#ffb347';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 15, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.ellipse(cx, cy, 8, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a2c14';
    ctx.fillRect(cx - 6, cy - 22, 12, 4);
    ctx.fillRect(cx - 6, cy + 18, 12, 4);
  }

  // Stone-tile floor with a red ring line.
  ctx.fillStyle = '#3d3348';
  ctx.fillRect(0, ARENA.floorY, ARENA.width, ARENA.height - ARENA.floorY);
  ctx.strokeStyle = '#2c2438';
  ctx.lineWidth = 2;
  for (let x = 0; x < ARENA.width; x += 60) {
    ctx.beginPath();
    ctx.moveTo(x, ARENA.floorY);
    ctx.lineTo(x - 24, ARENA.height);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, ARENA.floorY + 30);
  ctx.lineTo(ARENA.width, ARENA.floorY + 30);
  ctx.stroke();
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(ARENA.width / 2, ARENA.floorY + 42, 300, 16, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function drawFighter(ctx, f, nowMs) {
  const def = f.def;
  const flash = f.flash > 0;
  const main = flash ? '#ffffff' : def.main;
  const dark = flash ? '#e8e8e8' : def.dark;
  const trim = flash ? '#ffffff' : def.trim;

  ctx.save();
  ctx.translate(f.x, f.y);

  if (f.state === 'ko') {
    // Lying flat on the floor, head toward the foe's side.
    ctx.scale(f.facing, 1);
    ctx.fillStyle = dark;
    roundRect(ctx, -58, -22, 116, 22, 10);
    ctx.fill();
    ctx.fillStyle = main;
    roundRect(ctx, -58, -22, 70, 22, 10);
    ctx.fill();
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(62, -12, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = trim;
    ctx.fillRect(48, -26, 20, 5);
    ctx.restore();
    return;
  }

  const h = f.state === 'block' ? FIGHTER.blockHeight : FIGHTER.height;
  const crouch = f.state === 'block' ? 1 : 0;
  const bob = f.state === 'walk' ? Math.sin(f.stateTime * 0.5) * 2 : 0;
  const lift = f.state === 'jump' ? 0 : bob;

  ctx.scale(f.facing, 1);

  // Legs: a fighting stance, stepping when walking.
  const step = f.state === 'walk' ? Math.sin(f.stateTime * 0.45) * 10 : 0;
  ctx.fillStyle = dark;
  ctx.fillRect(-14 + step, -46 + lift, 13, 46);
  ctx.fillRect(2 - step, -46 + lift, 13, 46);
  ctx.fillStyle = '#241a1a';
  ctx.fillRect(-16 + step, -6, 17, 6);
  ctx.fillRect(0 - step, -6, 17, 6);

  // Torso with a sash.
  ctx.fillStyle = main;
  roundRect(ctx, -24, -104 + lift + crouch * 12, 48, 62 - crouch * 12, 10);
  ctx.fill();
  ctx.fillStyle = trim;
  ctx.fillRect(-24, -58 + lift + crouch * 12, 48, 8);
  ctx.fillStyle = dark;
  ctx.fillRect(-24, -50 + lift + crouch * 12, 48, 4);

  // Arms: guard up when blocking, fist out when attacking, raised in victory.
  ctx.fillStyle = main;
  if (f.state === 'block') {
    roundRect(ctx, 12, -96 + lift, 12, 44, 6);
    ctx.fill();
    roundRect(ctx, 20, -88 + lift, 26, 11, 5);
    ctx.fill();
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(48, -82 + lift, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === 'attack') {
    const reach = 26 + Math.min(30, f.attackTimer * 4);
    roundRect(ctx, 14, -92 + lift, reach, 12, 6);
    ctx.fill();
    ctx.fillStyle = '#f2c89b';
    ctx.beginPath();
    ctx.arc(16 + reach, -86 + lift, 8, 0, Math.PI * 2);
    ctx.fill();
    // Rear arm tucked at the hip.
    ctx.fillStyle = dark;
    roundRect(ctx, -30, -88 + lift, 12, 34, 6);
    ctx.fill();
  } else if (f.state === 'win') {
    const wave = Math.sin(nowMs / 200) * 6;
    roundRect(ctx, 10, -140 + lift + wave, 12, 46, 6);
    ctx.fill();
    roundRect(ctx, -22, -140 + lift - wave, 12, 46, 6);
    ctx.fill();
  } else {
    roundRect(ctx, 14, -92 + lift, 12, 40, 6);
    ctx.fill();
    roundRect(ctx, -26, -92 + lift, 12, 40, 6);
    ctx.fill();
  }

  // Head with headband; the tails flutter behind.
  const headY = -118 + lift + crouch * 12;
  const flutter = Math.sin(nowMs / 160 + f.index * 2) * 5;
  ctx.fillStyle = trim;
  ctx.beginPath();
  ctx.moveTo(-12, headY - 4);
  ctx.quadraticCurveTo(-34, headY - 10 + flutter, -44, headY + 2 + flutter);
  ctx.quadraticCurveTo(-30, headY + 2, -12, headY + 4);
  ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(0, headY, 17, 0, Math.PI * 2);
  ctx.fill();
  // Hair / headband knot.
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.arc(-2, headY - 8, 16, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = trim;
  ctx.fillRect(-17, headY - 10, 34, 6);
  // Eyes looking at the foe.
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(7, headY - 1, 2.6, 0, Math.PI * 2);
  ctx.arc(14, headY - 1, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Hit flash ring, drawn unflipped.
  if (flash) {
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(f.x, f.y - h / 2, 44, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawProjectile(ctx, p, nowMs) {
  if (p.kind === 'fire') {
    const flick = 1 + Math.sin(nowMs / 60) * 0.15;
    ctx.fillStyle = '#ff7a3c';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 17 * flick, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 9 * flick, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#7fd4ff';
    ctx.beginPath();
    ctx.moveTo(p.x - (p.vx > 0 ? 18 : -18), p.y);
    ctx.lineTo(p.x + (p.vx > 0 ? 14 : -14), p.y - 10);
    ctx.lineTo(p.x + (p.vx > 0 ? 18 : -18), p.y);
    ctx.lineTo(p.x + (p.vx > 0 ? 14 : -14), p.y + 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8fbff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBar(ctx, x, y, w, h, frac, fill, flip) {
  ctx.fillStyle = '#120d1e';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#3a2c22';
  ctx.fillRect(x, y, w, h);
  const fw = Math.max(0, Math.min(1, frac)) * w;
  ctx.fillStyle = fill;
  if (flip) ctx.fillRect(x + w - fw, y, fw, h);
  else ctx.fillRect(x, y, fw, h);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x, y, w, 3);
}

function drawPips(ctx, cx, y, won, color) {
  for (let i = 0; i < MATCH.roundsToWin; i++) {
    ctx.beginPath();
    ctx.arc(cx + i * 18, y, 6, 0, Math.PI * 2);
    ctx.fillStyle = i < won ? color : '#241a33';
    ctx.fill();
    ctx.strokeStyle = '#0f0a18';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

export function drawHud(ctx, game) {
  const [p1, p2] = game.fighters;
  ctx.textBaseline = 'alphabetic';

  // Names.
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = p1.def.trim;
  ctx.fillText(p1.def.name, 40, 30);
  ctx.textAlign = 'right';
  ctx.fillStyle = p2.def.trim;
  ctx.fillText(p2.def.name, 920, 30);

  // Health bars, draining toward the centre timer.
  drawBar(ctx, 40, 40, 390, 18, p1.health / 100, '#e2482e', false);
  drawBar(ctx, 530, 40, 390, 18, p2.health / 100, '#2e9fd8', true);

  // Timer in the middle.
  ctx.fillStyle = '#120d1e';
  ctx.fillRect(430, 28, 100, 44);
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 2;
  ctx.strokeRect(430, 28, 100, 44);
  ctx.font = 'bold 32px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(Math.max(0, Math.ceil(game.timer))), 480, 60);

  // Round pips under each bar.
  drawPips(ctx, 40, 76, p1.roundsWon, '#ffb347');
  drawPips(ctx, 920 - 18, 76, p2.roundsWon, '#bfefff');

  // Meter bars, labelled.
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb347';
  ctx.fillText('METER', 40, 100);
  drawBar(ctx, 40, 104, 200, 10, p1.meter / 100, '#ff7a3c', false);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#bfefff';
  ctx.fillText('METER', 920, 100);
  drawBar(ctx, 720, 104, 200, 10, p2.meter / 100, '#7fd4ff', true);

  // Round label under the timer.
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8dcc8';
  ctx.fillText(`ROUND ${game.round}`, 480, 100);
}

function drawBanner(ctx, text, sub) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px sans-serif';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(18,13,30,0.9)';
  ctx.strokeText(text, 480, 250);
  ctx.fillStyle = '#ffd27a';
  ctx.fillText(text, 480, 250);
  if (sub) {
    ctx.font = 'bold 22px sans-serif';
    ctx.lineWidth = 5;
    ctx.strokeText(sub, 480, 292);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(sub, 480, 292);
  }
  ctx.restore();
}

export function drawTitle(ctx, game, nowMs) {
  ctx.fillStyle = 'rgba(18,13,30,0.72)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  const pulse = 1 + Math.sin(nowMs / 350) * 0.02;
  ctx.save();
  ctx.translate(480, 190);
  ctx.scale(pulse, pulse);
  ctx.font = 'bold 72px sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#120d1e';
  ctx.strokeText('EMBER CLASH', 0, 0);
  const grad = ctx.createLinearGradient(-260, 0, 260, 0);
  grad.addColorStop(0, '#ff7a3c');
  grad.addColorStop(0.5, '#ffd27a');
  grad.addColorStop(1, '#7fd4ff');
  ctx.fillStyle = grad;
  ctx.fillText('EMBER CLASH', 0, 0);
  ctx.restore();
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#e8dcc8';
  ctx.fillText('EMBER the Flame Brawler  vs  GLACE the Frost Striker', 480, 240);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#bfae9e';
  ctx.fillText('Best of 3 rounds · 60 seconds · First to 2 round wins', 480, 272);
  ctx.font = 'bold 18px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Press ENTER or SPACE to fight', 480, 320);
  ctx.font = '15px monospace';
  ctx.fillStyle = '#d8cbb8';
  ctx.fillText('P1  A/D move · W jump · S block · F jab · G kick · H uppercut · T fireball', 480, 360);
  ctx.fillText('P2  ←/→ move · ↑ jump · ↓ block · J jab · K kick · L uppercut · ; ice shard', 480, 384);
  ctx.fillText('M mute · R rematch', 480, 408);
}

export function render(ctx, game, nowMs) {
  ctx.save();
  if (game.combat.shake > 0.5) {
    const s = game.combat.shake;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawStage(ctx, nowMs);
  for (const p of game.combat.projectiles) drawProjectile(ctx, p, nowMs);
  for (const f of game.fighters) drawFighter(ctx, f, nowMs);

  // Sparks.
  for (const s of game.combat.sparks) {
    ctx.fillStyle = s.color;
    ctx.globalAlpha = Math.max(0, s.life / 20);
    ctx.fillRect(s.x - 2, s.y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;

  // Floating damage numbers.
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  for (const t of game.combat.texts) {
    ctx.globalAlpha = Math.max(0, t.life / 40);
    ctx.fillStyle = t.color;
    ctx.fillText(t.value, t.x, t.y);
  }
  ctx.globalAlpha = 1;

  drawHud(ctx, game);

  if (game.phase === 'title') drawTitle(ctx, game, nowMs);
  else if (game.phase === 'intro') drawBanner(ctx, `ROUND ${game.round}`, 'Get ready…');
  else if (game.phase === 'fight' && game.banner) drawBanner(ctx, game.banner, null);
  else if (game.phase === 'roundEnd') drawBanner(ctx, game.bannerText, game.bannerSub);
  else if (game.phase === 'matchEnd') drawBanner(ctx, game.bannerText, 'Press R to rematch');

  ctx.restore();
}
