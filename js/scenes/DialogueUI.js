import { drawPortrait } from '../entities/Sprites.js';
export class DialogueUI {
  constructor(audio) {
    this.audio = audio;
    this.el = document.getElementById('dialogue-overlay');
    this.nameEl = document.getElementById('dialogue-name');
    this.roleEl = document.getElementById('dialogue-role');
    this.textEl = document.getElementById('dialogue-text');
    this.nextBtn = document.getElementById('dialogue-next');
    this.portraitCanvas = document.getElementById('dialogue-portrait');
    this.active = false; this.queue = []; this.current = null; this.charIndex = 0; this.charTimer = 0; this.onComplete = null; this.animTime = 0;
    this.nextBtn.addEventListener('click', () => this.advance());
    this.el.addEventListener('click', (e) => { if (e.target === this.el || e.target.closest('.dialogue-box')) this.advance(); });
  }
  start(lines, onComplete = null) {
    if (!lines || !lines.length) { if (onComplete) onComplete(); return; }
    this.queue = [...lines]; this.onComplete = onComplete; this.active = true; this.el.classList.remove('hidden'); this.showNext();
  }
  showNext() {
    if (!this.queue.length) { this.close(); return; }
    this.current = this.queue.shift();
    this.nameEl.textContent = this.current.speaker || '';
    this.roleEl.textContent = this.current.role || '';
    this.textEl.textContent = ''; this.charIndex = 0; this.charTimer = 0;
    drawPortrait(this.portraitCanvas, this.current.portrait || 'hero', this.animTime);
    if (this.current.voice) this.audio.playVoice(this.current.voice);
    else if (this.current.portrait === 'scintilla') this.audio.playCry('scintilla');
    else if (this.current.portrait === 'muschietto') this.audio.playCry('muschietto');
  }
  advance() {
    if (!this.active || !this.current) return;
    const fullText = this.current.text || '';
    if (this.charIndex < fullText.length) { this.charIndex = fullText.length; this.textEl.textContent = fullText; return; }
    this.audio.playDialogueBlip(520); this.showNext();
  }
  update(dt) {
    this.animTime += dt;
    if (!this.active || !this.current) return;
    drawPortrait(this.portraitCanvas, this.current.portrait || 'hero', this.animTime);
    const fullText = this.current.text || '';
    if (this.charIndex < fullText.length) {
      this.charTimer += dt;
      while (this.charTimer >= 0.022 && this.charIndex < fullText.length) {
        this.charTimer -= 0.022; this.charIndex++;
        if (this.charIndex % 3 === 0 && fullText[this.charIndex - 1] !== ' ') {
          this.audio.playDialogueBlip(this.current.portrait === 'lyra' ? 510 : this.current.portrait?.startsWith('bulla') ? 460 : 380);
        }
      }
      this.textEl.textContent = fullText.slice(0, this.charIndex);
    }
  }
  close() {
    this.active = false; this.current = null; this.queue = []; this.el.classList.add('hidden');
    const cb = this.onComplete; this.onComplete = null; if (cb) cb();
  }
}