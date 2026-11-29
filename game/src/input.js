// Two-player keyboard input. Each side has its own key map; the tracker
// keeps a held set and an edge-pressed set. poll() hands the game one
// snapshot per simulation step and then clears the edges, so a tap that
// lands between two steps is still seen once — never twice, never lost.
//
// Player 1 (Ember): A/D move, W jump, S block, F jab, G kick, H uppercut,
//   T fireball. Player 2 (Glace): arrows move/jump/block, J jab, K kick,
//   L uppercut, Semicolon ice shard. Enter/Space starts, R rematches,
//   M mutes.

const KEYMAPS = [
  {
    left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
    jab: 'KeyF', kick: 'KeyG', uppercut: 'KeyH', special: 'KeyT',
  },
  {
    left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
    jab: 'KeyJ', kick: 'KeyK', uppercut: 'KeyL', special: 'Semicolon',
  },
];

// Keys the page itself should never scroll or steal while playing.
const GAME_KEYS = new Set([
  ...KEYMAPS.flatMap((m) => Object.values(m)),
  'Space', 'Enter', 'KeyR', 'KeyM',
]);

export function createInput() {
  const held = new Set();
  const edge = new Set();
  let startEdge = false;
  let rematchEdge = false;
  let muteEdge = false;

  function onKeyDown(event) {
    if (!GAME_KEYS.has(event.code)) return;
    event.preventDefault();
    if (event.repeat) return;
    held.add(event.code);
    edge.add(event.code);
    if (event.code === 'Space' || event.code === 'Enter') startEdge = true;
    if (event.code === 'KeyR') rematchEdge = true;
    if (event.code === 'KeyM') muteEdge = true;
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  // One snapshot per step. Jump reads held OR edge-pressed: a quick tap
  // whose keydown and keyup both land between steps still jumps.
  function poll() {
    const sides = KEYMAPS.map((map) => {
      const jump = held.has(map.jump) || edge.has(map.jump);
      return {
        move: (held.has(map.right) ? 1 : 0) - (held.has(map.left) ? 1 : 0),
        jump,
        block: held.has(map.block),
        jab: edge.has(map.jab),
        kick: edge.has(map.kick),
        uppercut: edge.has(map.uppercut),
        special: edge.has(map.special),
      };
    });
    const out = {
      p1: sides[0],
      p2: sides[1],
      start: startEdge,
      rematch: rematchEdge,
      mute: muteEdge,
    };
    edge.clear();
    startEdge = false;
    rematchEdge = false;
    muteEdge = false;
    return out;
  }

  return { poll };
}
