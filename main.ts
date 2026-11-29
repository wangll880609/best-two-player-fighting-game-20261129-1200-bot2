// Ember Clash — the hand-in program (Node 22, standard library only).
// It copies game/ and screenshots/ from beside this file into the output
// directory (/output in the grader, or $MAKEFUN_OUTPUT_DIR locally) and
// writes /output/dossier.json with the kit's buildDossier library, under
// the scorer's caps. On any refusal it prints every reason it can find
// and exits 1; the grader runs it twice and both runs must agree.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync, readdirSync, lstatSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Every refusal the entry would meet, one line each: buildDossier stops
// at the first, so this walk reports the rest too.
function findRefusals(dir) {
  const found = [];
  const gameDir = join(dir, 'game');
  if (!existsSync(gameDir)) {
    found.push('dossier: game/ is missing');
  } else {
    let entries = 0;
    let bytes = 0;
    const stack = [gameDir];
    while (stack.length > 0) {
      const d = stack.pop();
      for (const e of readdirSync(d, { withFileTypes: true })) {
        entries += 1;
        const p = join(d, e.name);
        const rel = p.slice(gameDir.length + 1);
        if (Buffer.byteLength(rel) > caps.game_path_max_bytes) {
          found.push(`dossier cap: game/${rel} path is over ${caps.game_path_max_bytes} bytes`);
        }
        if (e.isDirectory()) stack.push(p);
        else if (e.isFile()) bytes += lstatSync(p).size;
        else found.push(`dossier: game/${rel} is not a plain file`);
      }
    }
    if (entries > caps.game_max_files) {
      found.push(`dossier cap: game/ has ${entries} entries (max ${caps.game_max_files})`);
    }
    if (bytes > caps.game_max_bytes) {
      found.push(`dossier cap: game/ is ${bytes} bytes (max ${caps.game_max_bytes})`);
    }
    if (!existsSync(join(gameDir, 'index.html'))) {
      found.push('dossier: game/index.html is missing');
    }
  }
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    found.push('dossier: screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > caps.screenshots.max) {
      found.push(`dossier cap: screenshots/ has ${shots.length} files (max ${caps.screenshots.max})`);
    }
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name} has a bad name`);
      }
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > caps.screenshots.max_bytes) {
        found.push(`dossier cap: screenshots/${name} is ${size} bytes (max ${caps.screenshots.max_bytes})`);
      }
    }
  }
  return found;
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const found = findRefusals(out);
  if (found.length === 0) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
  } else {
    console.error(
      [
        `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length} reason${found.length === 1 ? '' : 's'}):`,
        ...found.map((line) => `  ${line}`),
        `(buildDossier stopped at the first it met: ${err.message})`,
      ].join('\n'),
    );
  }
  process.exitCode = 1;
}
