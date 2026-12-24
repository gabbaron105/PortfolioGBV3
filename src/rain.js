// Szum deszczu generowany w przeglądarce, bez plików audio.
let ctx, gain;
export function rain(on) {
  if (!ctx) {
    if (!on) return;
    ctx = new AudioContext();
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.96 + white * 0.04;
      data[i] = last * 2.4 + white * 0.05 + (Math.random() > 0.9994 ? white * 0.5 : 0);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const soft = ctx.createBiquadFilter();
    soft.type = 'lowpass';
    soft.frequency.value = 3200;
    gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(soft).connect(gain).connect(ctx.destination);
    src.start();
  }
  ctx.resume();
  gain.gain.setTargetAtTime(on ? 0.35 : 0, ctx.currentTime, 0.5);
}
