import { SaveManager } from './core/SaveManager.js';
import { AudioManager } from './core/AudioManager.js';
import { DataLoader } from './core/DataLoader.js';
import { AssetLoader } from './core/AssetLoader.js';
import { setAssetLoader } from './entities/Sprites.js';
import { DialogueUI } from './scenes/DialogueUI.js';
import { WorldScene } from './scenes/WorldScene.js';
import { CaptureScene } from './scenes/CaptureScene.js';
class AethelgardApp {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.fadeEl = document.getElementById('fade-overlay');
    this.titleScreen = document.getElementById('title-screen');
    this.worldHud = document.getElementById('world-hud');
    this.captureHud = document.getElementById('capture-hud');
    this.toastEl = document.getElementById('toast');
    this.audio = new AudioManager();
    this.loader = new DataLoader();
    this.assets = new AssetLoader();
    setAssetLoader(this.assets);
    this.save = SaveManager.load();
    this.spirits = {}; this.story = null;
    this.dialogue = new DialogueUI(this.audio);
    this.world = new WorldScene(this);
    this.capture = new CaptureScene(this);
    this.mode = 'title';
    this.viewW = window.innerWidth; this.viewH = window.innerHeight;
    this.lastTime = performance.now(); this.pointerActive = false; this.toastTimeout = null;
    this.bindUI(); this.bindInput(); this.resize();
    window.addEventListener('resize', () => this.resize());
  }
  async init() {
    try {
      await this.assets.loadAll();
      this.spirits = await this.loader.loadSpirits();
      this.story = await this.loader.loadStory('cap1');
      if (SaveManager.hasSave()) document.getElementById('btn-continue').classList.remove('hidden');
      requestAnimationFrame((ts) => this.loop(ts));
    } catch (err) { console.error(err); this.showToast('Errore nel caricamento dei dati di gioco.'); }
  }
  bindUI() {
    document.getElementById('btn-play').addEventListener('click', () => { this.audio.unlock(); this.audio.preloadMapped(); this.save = SaveManager.reset(); this.startGame(); });
    document.getElementById('btn-continue').addEventListener('click', () => { this.audio.unlock(); this.audio.preloadMapped(); this.save = SaveManager.load(); this.startGame(); });
    document.getElementById('btn-audio').addEventListener('click', (e) => { e.currentTarget.textContent = this.audio.toggleMute() ? '🔇' : '🔊'; });
    document.getElementById('btn-reset').addEventListener('click', () => { if (confirm('Vuoi ricominciare la partita da capo?')) { this.save = SaveManager.reset(); this.dialogue.close(); this.capture.active = false; this.startGame(); } });
    document.getElementById('btn-scintilla').addEventListener('click', (e) => { e.stopPropagation(); this.capture.triggerScintillaStun(); });
  }
  bindInput() {
    window.addEventListener('keydown', (e) => { this.world.onKeyDown(e.code); if ((e.code === 'Space' || e.code === 'Enter') && this.dialogue.active) { e.preventDefault(); this.dialogue.advance(); } });
    window.addEventListener('keyup', (e) => this.world.onKeyUp(e.code));
    const getPos = (e) => { const r = this.canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    this.canvas.addEventListener('pointerdown', (e) => { if (this.mode === 'title') return; this.audio.unlock(); this.pointerActive = true; const p = getPos(e); if (this.mode === 'capture') this.capture.onPointerDown(p.x, p.y); else if (this.mode === 'world') this.world.onPointerDown(p.x, p.y); });
    window.addEventListener('pointermove', (e) => { if (!this.pointerActive) return; const p = getPos(e); if (this.mode === 'capture') this.capture.onPointerMove(p.x, p.y); else if (this.mode === 'world') this.world.onPointerMove(p.x, p.y); });
    window.addEventListener('pointerup', () => { this.pointerActive = false; if (this.mode === 'capture') this.capture.onPointerUp(); });
    window.addEventListener('pointercancel', () => { this.pointerActive = false; if (this.mode === 'capture') this.capture.onPointerUp(); });
  }
  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewW = window.innerWidth; this.viewH = window.innerHeight;
    this.canvas.width = Math.floor(this.viewW * dpr); this.canvas.height = Math.floor(this.viewH * dpr);
    this.canvas.style.width = `${this.viewW}px`; this.canvas.style.height = `${this.viewH}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  async startGame() { this.titleScreen.classList.add('hidden'); this.mode = 'world'; this.worldHud.classList.remove('hidden'); this.captureHud.classList.add('hidden'); await this.world.loadMap(this.save.zone || 'villaggio_piazza'); this.persist(); }
  async transitionToMap(mapId, spawn) { this.fadeEl.classList.add('visible'); await this.wait(280); await this.world.loadMap(mapId, spawn); this.persist(); await this.wait(100); this.fadeEl.classList.remove('visible'); }
  async startCapture(speciesId, instanceId, isTutorial = false) { this.fadeEl.classList.add('visible'); await this.wait(220); this.mode = 'capture'; this.worldHud.classList.add('hidden'); this.captureHud.classList.remove('hidden'); this.capture.start(speciesId, instanceId, isTutorial, this.viewW, this.viewH); this.fadeEl.classList.remove('visible'); }
  async onCaptureEnd(result, speciesId, instanceId, isTutorial) {
    this.fadeEl.classList.add('visible'); await this.wait(220);
    this.mode = 'world'; this.captureHud.classList.add('hidden'); this.worldHud.classList.remove('hidden');
    if (result === 'win') {
      if (isTutorial) { this.fadeEl.classList.remove('visible'); this.world.runAfterTutorial(); return; }
      if (instanceId && !this.save.capturedSpiritIds.includes(instanceId)) this.save.capturedSpiritIds.push(instanceId);
      if (!this.save.companions.includes(speciesId)) this.save.companions.push(speciesId);
      const reward = this.spirits[speciesId]?.fragmentReward || 1;
      this.save.fragments = (this.save.fragments || 0) + reward;
      this.world.initWildSpirits(); this.world.syncFollowers(false);
      if (speciesId === 'cervo_cristallo') {
        this.save.flags.boss_sconfitto = true; this.persist(); this.updateHUD(); this.fadeEl.classList.remove('visible');
        this.dialogue.start(this.story.sequences.cap1_finale || [], () => this.showToast('Capitolo 1 completato! Grazie per aver giocato ad Aethelgard.'));
        return;
      }
      this.persist(); this.updateHUD();
      const spName = this.spirits[speciesId]?.name || speciesId;
      this.showToast(`${spName} si è unito a te! (+${reward} framm. · ${this.spirits[speciesId]?.mapAbility})`);
    } else if (isTutorial) {
      this.fadeEl.classList.remove('visible'); this.showToast('Riprova: traccia cerchi dorati attorno al Muschietto!'); this.startCapture(speciesId, instanceId, true); return;
    } else { this.showToast('Lo Stilo si è scaricato! Riprova quando vuoi.'); }
    this.fadeEl.classList.remove('visible');
  }
  updateHUD() {
    if (this.world.map) { document.getElementById('zone-name').textContent = this.world.map.name; document.getElementById('zone-subtitle').textContent = this.world.map.subtitle || ''; }
    const strip = document.getElementById('party-strip'); strip.innerHTML = '';
    if (this.save.flags.has_stilo) { const el = document.createElement('div'); el.className = 'party-pill'; el.textContent = `Stilo Lv.${this.save.stiloLevel || 1} · ${this.save.fragments || 0} Framm.`; strip.appendChild(el); }
    for (const id of this.save.companions || []) { const sp = this.spirits[id]; if (!sp) continue; const el = document.createElement('div'); el.className = 'party-pill'; el.textContent = `✦ ${sp.name}${sp.mapAbility ? ` · ${sp.mapAbility}` : ''}`; strip.appendChild(el); }
  }
  updateCaptureUI(d) {
    document.getElementById('cap-name').textContent = d.name; document.getElementById('cap-element').textContent = d.element;
    document.getElementById('cap-hp-text').textContent = `${Math.ceil(d.hp)}/${d.maxHp}`;
    document.getElementById('cap-hp-fill').style.width = `${Math.max(0, (d.hp / d.maxHp) * 100)}%`;
    document.getElementById('cap-loops-text').textContent = `${d.loops} / ${d.required} giri`;
    document.getElementById('cap-loops-fill').style.width = `${Math.min(100, (d.loops / d.required) * 100)}%`;
    const btn = document.getElementById('btn-scintilla'); const sub = document.getElementById('scintilla-sub');
    if (d.hasScintilla) { btn.classList.remove('hidden'); btn.disabled = !d.canStun; sub.textContent = d.cooldown > 0 ? `Ricarica ${Math.ceil(d.cooldown)}s` : 'Stordisce 2s'; }
    else btn.classList.add('hidden');
  }
  showToast(msg) { this.toastEl.textContent = msg; this.toastEl.classList.remove('hidden'); clearTimeout(this.toastTimeout); this.toastTimeout = setTimeout(() => this.toastEl.classList.add('hidden'), 3200); }
  persist() { SaveManager.save(this.save); }
  wait(ms) { return new Promise((r) => setTimeout(r, ms)); }
  loop(now) {
    const dt = Math.min(0.05, (now - this.lastTime) / 1000); this.lastTime = now;
    this.dialogue.update(dt);
    if (this.mode === 'capture') { this.capture.update(dt, this.viewW, this.viewH); this.capture.render(this.ctx, this.viewW, this.viewH); }
    else {
      if (this.mode === 'world') this.world.update(dt, this.viewW, this.viewH);
      else if (!this.world.map && !this._loadingTitleBg) { this._loadingTitleBg = true; this.world.loadMap('villaggio_piazza', null, false).catch(() => {}); }
      else if (this.world.map) { this.world.time += dt; this.world.camera.x = this.world.map.spawn.x - this.viewW / 2; this.world.camera.y = this.world.map.spawn.y - this.viewH / 2 - 40; }
      this.world.render(this.ctx, this.viewW, this.viewH);
    }
    requestAnimationFrame((ts) => this.loop(ts));
  }
}
new AethelgardApp().init();