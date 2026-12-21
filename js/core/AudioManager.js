export class AudioManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.buffers = new Map();
    this.lastDrawSound = 0;
    this.audioMap = {
      stylo_draw: 'assets/audio/stylo_draw.mp3',
      loop_complete: 'assets/audio/loop_complete.mp3',
      line_break: 'assets/audio/line_break.mp3',
      spirit_cry_muschietto: 'assets/audio/spirit_cry_muschietto.mp3',
      spirit_cry_fiammetto: 'assets/audio/spirit_cry_fiammetto.mp3',
      spirit_cry_golem: 'assets/audio/spirit_cry_golem.mp3',
      spirit_cry_scintilla: 'assets/audio/spirit_cry_scintilla.mp3',
      boss_roar: 'assets/audio/boss_roar.mp3',
      lyra_1: 'assets/audio/lyra_1.mp3',
      lyra_2: 'assets/audio/lyra_2.mp3',
      lyra_3: 'assets/audio/lyra_3.mp3'
    };
  }
  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }
  toggleMute() { this.muted = !this.muted; return this.muted; }
  async preloadMapped() {
    this.unlock();
    if (!this.ctx) return;
    await Promise.all(Object.entries(this.audioMap).map(async ([key, url]) => {
      try {
        const res = await fetch(url);
        if (!res.ok) return;
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('text/html')) return;
        const buf = await this.ctx.decodeAudioData(await res.arrayBuffer());
        this.buffers.set(key, buf);
      } catch {}
    }));
  }
  playBuffer(key, volume = 0.7) {
    if (this.muted || !this.ctx || !this.buffers.has(key)) return false;
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers.get(key);
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    src.connect(gain);
    gain.connect(this.ctx.destination);
    src.start();
    return true;
  }
  playVoice(key) { this.unlock(); if (key) this.playBuffer(key, 0.85); }
  tone(freq, dur = 0.1, type = 'sine', gainVal = 0.12, endFreq = null, delay = 0) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }
  playDialogueBlip(pitch = 420) { this.unlock(); this.tone(pitch + (Math.random() - 0.5) * 60, 0.045, 'triangle', 0.04, pitch * 1.12); }
  playStep() { this.unlock(); this.tone(130 + Math.random() * 25, 0.05, 'sine', 0.03, 75); }
  playPortal() { this.unlock(); this.tone(330, 0.22, 'sine', 0.09, 660); this.tone(495, 0.28, 'triangle', 0.07, 880, 0.08); }
  playStyloDraw() {
    const now = performance.now();
    if (now - this.lastDrawSound < 110) return;
    this.lastDrawSound = now;
    this.unlock();
    if (this.playBuffer('stylo_draw', 0.25)) return;
    this.tone(540 + Math.random() * 140, 0.045, 'sine', 0.022, 680);
  }
  playLoop(combo = 1) {
    this.unlock();
    if (this.playBuffer('loop_complete', 0.72)) return;
    const base = 392 * Math.pow(1.09, Math.min(combo - 1, 10));
    this.tone(base, 0.14, 'triangle', 0.13, base * 1.25);
    this.tone(base * 1.5, 0.18, 'sine', 0.08, base * 1.5, 0.04);
  }
  playLineBreak() {
    this.unlock();
    if (this.playBuffer('line_break', 0.75)) return;
    this.tone(240, 0.18, 'sawtooth', 0.11, 78);
    this.tone(160, 0.2, 'square', 0.06, 60, 0.04);
  }
  playCaptureWin() { this.unlock(); [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.24, 'triangle', 0.11, f * 1.02, i * 0.085)); }
  playCaptureLose() { this.unlock(); [310, 260, 210].forEach((f, i) => this.tone(f, 0.2, 'sawtooth', 0.07, f * 0.9, i * 0.11)); }
  playStun() { this.unlock(); this.tone(720, 0.16, 'triangle', 0.11, 1280); this.tone(540, 0.22, 'sine', 0.09, 980, 0.07); }
  playCut() { this.unlock(); this.tone(520, 0.1, 'sawtooth', 0.09, 180); this.tone(680, 0.12, 'triangle', 0.08, 220, 0.08); }
  playUpgrade() { this.unlock(); [440, 554.37, 659.25, 880].forEach((f, i) => this.tone(f, 0.18, 'sine', 0.09, f, i * 0.07)); }
  playShockwave() { this.unlock(); this.tone(110, 0.34, 'sine', 0.16, 42); this.tone(175, 0.22, 'triangle', 0.08, 55, 0.03); }
  playDash() { this.unlock(); this.tone(360, 0.15, 'sawtooth', 0.06, 860); }
  playShell() { this.unlock(); this.tone(260, 0.16, 'square', 0.05, 190); }
  playBossRoar() {
    this.unlock();
    if (this.playBuffer('boss_roar', 0.85)) return;
    this.tone(135, 0.5, 'sawtooth', 0.14, 52);
    this.tone(95, 0.58, 'triangle', 0.12, 40, 0.08);
  }
  playCry(species) {
    this.unlock();
    if (species === 'cervo_cristallo') { this.playBossRoar(); return; }
    const key = { scintilla: 'spirit_cry_scintilla', muschietto: 'spirit_cry_muschietto', fiammetto: 'spirit_cry_fiammetto', golem_quarzo: 'spirit_cry_golem' }[species];
    if (key && this.playBuffer(key, 0.72)) return;
    if (species === 'scintilla') { this.tone(640, 0.09, 'triangle', 0.08, 920); this.tone(760, 0.11, 'triangle', 0.07, 1080, 0.09); }
    else if (species === 'muschietto') this.tone(360, 0.12, 'sine', 0.08, 490);
    else if (species === 'fiammetto') this.tone(520, 0.14, 'sawtooth', 0.06, 780);
    else if (species === 'golem_quarzo') this.tone(140, 0.25, 'triangle', 0.12, 95);
  }
}