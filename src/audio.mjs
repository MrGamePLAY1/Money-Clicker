let ctx,
  last = 0,
  music,
  voices = 0,
  step = 0;
const notes = [196, 246.94, 293.66, 369.99, 329.63, 293.66, 246.94, 220];
function tone(hz, when, length, volume) {
  if (!ctx || voices >= 8 || volume <= 0) return;
  const o = ctx.createOscillator(),
    g = ctx.createGain(),
    t = ctx.currentTime + when;
  o.frequency.value = hz;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.001 + volume * 0.12, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(g).connect(ctx.destination);
  voices++;
  o.onended = () => {
    voices--;
    o.disconnect();
    g.disconnect();
  };
  o.start(t);
  o.stop(t + length + 0.01);
}
export function audio(settings, cue, gesture = false) {
  try {
    if (gesture && !ctx) ctx = new AudioContext();
    if (!ctx) return;
    if (document.hidden || settings.mute) {
      clearInterval(music);
      music = null;
      ctx.suspend().catch(() => {});
      return;
    }
    if (ctx.state !== "running" && gesture) ctx.resume().catch(() => {});
    const master = settings.masterVolume / 100,
      vol = (master * settings.sfxVolume) / 100;
    if (cue && settings.sfx) {
      const sounds = {
        click: [830 + Math.random() * 65],
        buy: [510, 760],
        upgrade: [450, 650, 850],
        achievement: [660, 880, 990],
        event: [740, 980],
        midas: [660, 880, 1100, 1320],
        prestige: [330, 490, 660, 990],
      };
      if (cue !== "click" || performance.now() - last > 60) {
        (sounds[cue] ?? []).forEach((hz, i) =>
          tone(hz, i * 0.075, cue === "click" ? 0.055 : 0.18, vol),
        );
        if (cue === "click") last = performance.now();
      }
    }
    if (!settings.music) {
      clearInterval(music);
      music = null;
    } else if (!music)
      music = setInterval(() => {
        if (!document.hidden)
          tone(notes[step++ % notes.length], 0, 0.65, currentMusicVolume());
      }, 800);
    currentSettings = settings;
  } catch {
    /* Audio is optional. */
  }
}
let currentSettings;
const currentMusicVolume = () =>
  (currentSettings.masterVolume * currentSettings.musicVolume) / 30000;
