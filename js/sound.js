// 8비트 다마고치 레트로 효과음 (Web Audio API — 외부 파일·유료 API 없이 100% 무료!)

class RetroSound {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  ensureContext() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  beep(freq = 520, duration = 0.08, type = "square", volume = 0.08, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this.beep(660, 0.05, "square", 0.06);
  }

  playHappy() {
    this.beep(523, 0.07, "square", 0.07, 0);
    this.beep(659, 0.07, "square", 0.07, 0.08);
    this.beep(784, 0.12, "square", 0.07, 0.16);
  }

  playEat() {
    this.beep(320, 0.06, "triangle", 0.09, 0);
    this.beep(420, 0.06, "triangle", 0.09, 0.08);
    this.beep(360, 0.06, "triangle", 0.09, 0.16);
  }

  playWash() {
    this.beep(600, 0.05, "sine", 0.07, 0);
    this.beep(820, 0.06, "sine", 0.07, 0.06);
    this.beep(1040, 0.08, "sine", 0.07, 0.12);
  }

  playSleep() {
    this.beep(440, 0.14, "sine", 0.06, 0);
    this.beep(349, 0.18, "sine", 0.06, 0.15);
  }

  playHeal() {
    this.beep(494, 0.08, "triangle", 0.08, 0);
    this.beep(659, 0.08, "triangle", 0.08, 0.09);
    this.beep(988, 0.16, "triangle", 0.08, 0.18);
  }

  playCrack() {
    this.beep(260, 0.05, "square", 0.08, 0);
    this.beep(190, 0.06, "square", 0.08, 0.06);
  }

  playHatch() {
    const notes = [523, 659, 784, 1047, 784, 1047];
    notes.forEach((n, i) => {
      this.beep(n, i === notes.length - 1 ? 0.24 : 0.09, "square", 0.08, i * 0.09);
    });
  }

  playEvolve() {
    const notes = [392, 440, 494, 523, 659, 784, 1047];
    notes.forEach((n, i) => {
      this.beep(n, i === notes.length - 1 ? 0.28 : 0.08, "square", 0.08, i * 0.08);
    });
  }

  playBreedTick(step = 0) {
    this.beep(380 + (step % 6) * 85, 0.07, "triangle", 0.07);
  }

  playCatchStar() {
    this.beep(880, 0.06, "square", 0.07, 0);
    this.beep(1175, 0.09, "square", 0.07, 0.06);
  }

  playLegendary() {
    const notes = [523, 659, 784, 1047, 988, 1047, 1319, 1568];
    notes.forEach((n, i) => {
      this.beep(n, i === notes.length - 1 ? 0.35 : 0.09, "square", 0.09, i * 0.085);
    });
  }

  playCoin() {
    this.beep(988, 0.055, "square", 0.06, 0);
    this.beep(1319, 0.09, "square", 0.06, 0.055);
  }

  playBuy() {
    this.beep(587, 0.06, "triangle", 0.08, 0);
    this.beep(784, 0.06, "triangle", 0.08, 0.06);
    this.beep(1047, 0.1, "triangle", 0.08, 0.12);
  }
}

window.PocketPet = window.PocketPet || {};
window.PocketPet.sound = new RetroSound();
