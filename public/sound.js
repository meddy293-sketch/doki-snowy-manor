// Web Audio API 程序化手游音效与哥特八音盒氛围音引擎 v2.0
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.bgmTimer = null;
  }

  init() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    if (!this.enabled) {
      this.stopAmbience();
    } else {
      this.init();
      this.startAmbience();
    }
    return this.enabled;
  }

  tone(freq, duration = 0.12, type = "sine", vol = 0.12, slideTo = null, delay = 0) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playTap() {
    this.tone(540, 0.045, "triangle", 0.065, 710);
  }

  playStep() {
    this.tone(125 + Math.random() * 25, 0.04, "sine", 0.03, 78);
  }

  playDoor() {
    this.tone(210, 0.15, "sawtooth", 0.04, 150, 0);
    this.tone(330, 0.13, "triangle", 0.06, 260, 0.07);
  }

  playProbUp(combo = 1) {
    const boost = Math.min(1.5, 1 + (combo - 1) * 0.08);
    this.tone(523.25 * boost, 0.1, "triangle", 0.11, null, 0);
    this.tone(659.25 * boost, 0.11, "triangle", 0.12, null, 0.065);
    this.tone(783.99 * boost, 0.17, "triangle", 0.13, null, 0.13);
  }

  playProbDown() {
    this.tone(370, 0.14, "sawtooth", 0.08, 275, 0);
    this.tone(277, 0.22, "sawtooth", 0.08, 190, 0.11);
  }

  playLoot() {
    this.tone(587.33, 0.09, "sine", 0.12, null, 0);
    this.tone(880, 0.12, "sine", 0.13, null, 0.065);
    this.tone(1174.66, 0.22, "triangle", 0.14, null, 0.13);
  }

  playClueChime() {
    this.playLoot();
  }

  playSabotageAlert() {
    this.playAlert();
  }

  playCaughtImpact() {
    this.playObjection();
  }

  playCardDraw() {
    this.tone(392, 0.08, "sine", 0.1, 587, 0);
    this.tone(659.25, 0.12, "triangle", 0.11, 987.77, 0.06);
    this.tone(1318.5, 0.2, "sine", 0.1, null, 0.12);
  }

  playObjection() {
    // 逆转对峙高燃重音和弦
    this.tone(220, 0.26, "sawtooth", 0.13, 215, 0);
    this.tone(440, 0.24, "triangle", 0.14, null, 0.02);
    this.tone(659.25, 0.28, "triangle", 0.14, 880, 0.05);
  }

  playBribe() {
    this.tone(1318.5, 0.07, "sine", 0.11, null, 0);
    this.tone(1760, 0.18, "sine", 0.12, null, 0.06);
  }

  playBlackout() {
    this.tone(440, 0.36, "sawtooth", 0.13, 52, 0);
    this.tone(180, 0.42, "square", 0.08, 40, 0.05);
  }

  playAlert() {
    this.tone(740, 0.1, "square", 0.09, 790, 0);
    this.tone(740, 0.14, "square", 0.1, 840, 0.12);
  }

  playDiceTick() {
    this.tone(620 + Math.random() * 360, 0.032, "triangle", 0.07);
  }

  playFanfare(win = true) {
    if (win) {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this.tone(f, 0.2, "triangle", 0.13, null, i * 0.08);
      });
    } else {
      [392, 369.99, 349.23, 261.63].forEach((f, i) => {
        this.tone(f, i === 3 ? 0.4 : 0.16, "sawtooth", 0.09, i === 3 ? 175 : null, i * 0.14);
      });
    }
  }

  playEmojiPop() {
    this.tone(430 + Math.random() * 330, 0.08, "sine", 0.09, 790);
  }

  startBgm() {
    this.startAmbience();
  }

  setBlackoutMuffle(muffled) {
    this.muffled = Boolean(muffled);
  }

  startAmbience() {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx || this.bgmTimer) return;

    const notes = [261.63, 311.13, 392.0, 466.16, 392.0, 311.13, 293.66, 349.23];
    let idx = 0;
    this.bgmTimer = setInterval(() => {
      if (!this.enabled || !this.ctx) return;
      const f = notes[idx % notes.length];
      idx += 1;
      const vol = this.muffled ? 0.011 : 0.024;
      this.tone(this.muffled ? f * 0.5 : f, 0.35, "sine", vol);
      if (idx % 4 === 1) {
        this.tone(f / 2, 0.55, "triangle", vol * 0.8);
      }
    }, 680);
  }

  stopAmbience() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const sound = new SoundEngine();
export const SFX = sound;
