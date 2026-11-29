// WebAudio synth bleeps — no audio files, nothing fetched. The context
// is created lazily on the first user gesture so the browser never
// complains about autoplay; every call is guarded so a missing audio
// device can never break the game.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function beep(freq, durMs, type = 'square', gain = 0.08, slideTo = null) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      if (ac.state === 'suspended') void ac.resume();
      const osc = ac.createOscillator();
      const amp = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + durMs / 1000);
      amp.gain.setValueAtTime(gain, ac.currentTime);
      amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + durMs / 1000);
      osc.connect(amp);
      amp.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + durMs / 1000);
    } catch {
      // Sound is garnish; never let it break the match.
    }
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    hit() { beep(180, 90, 'square', 0.1, 70); },
    block() { beep(320, 60, 'triangle', 0.07, 240); },
    jump() { beep(300, 120, 'sine', 0.06, 620); },
    special() { beep(520, 220, 'sawtooth', 0.07, 1400); },
    ko() { beep(220, 500, 'sawtooth', 0.1, 55); },
    round() { beep(440, 140, 'square', 0.08); beep(660, 200, 'square', 0.08); },
  };
}
