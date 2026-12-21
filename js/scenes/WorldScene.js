import { drawHero, drawLyra, drawBully, drawSpirit } from '../entities/Sprites.js';
export class WorldScene {
  constructor(app) {
    this.app = app; this.map = null; this.time = 0; this.camera = { x: 0, y: 0 }; this.target = null; this.keys = new Set();
    this.stepTimer = 0; this.facing = 'down'; this.moving = false; this.portalCooldown = 0; this.particles = []; this.dustParticles = [];
    this.breadcrumbs = []; this.followers = []; this.state = 'idle'; this.wildEntities = []; this.cutsceneActors = null; this.cutsceneLocked = false; this.slashEffect = null; this.lastTriggeredObstacle = null;
  }
  async loadMap(mapId, spawnOverride = null, allowCutscene = true) {
    this.map = await this.app.loader.loadMap(mapId); const save = this.app.save; save.zone = mapId;
    if (spawnOverride) { save.position.x = spawnOverride.x; save.position.y = spawnOverride.y; }
    else if (save.position.x < 30 || save.position.y < 30) { save.position.x = this.map.spawn.x; save.position.y = this.map.spawn.y; }
    this.target = null; this.portalCooldown = 0.7; this.lastTriggeredObstacle = null; this.dustParticles = []; this.breadcrumbs = [{ x: save.position.x, y: save.position.y }];
    this.initParticles(); this.initWildSpirits(); this.syncFollowers(true); this.app.updateHUD();
    if (allowCutscene && mapId === 'villaggio_piazza' && !save.flags.tutorial_completato) this.setupIntroCutscene();
    else { this.cutsceneActors = null; this.cutsceneLocked = false; }
  }
  initParticles() {
    this.particles = []; const count = this.map.ambientParticles === 'fireflies' ? 28 : 22;
    for (let i = 0; i < count; i++) this.particles.push({ x: Math.random() * this.map.width, y: Math.random() * this.map.height, vx: (Math.random() - 0.5) * 18, vy: (Math.random() - 0.5) * 12, r: this.map.ambientParticles === 'fireflies' ? 2.6 + Math.random() * 2 : 2 + Math.random() * 2, phase: Math.random() * Math.PI * 2 });
  }
  initWildSpirits() { this.wildEntities = (this.map.wildSpirits || []).filter((s) => !this.app.save.capturedSpiritIds.includes(s.id)).map((s) => ({ ...s, homeX: s.x, homeY: s.y, x: s.x, y: s.y, phase: Math.random() * Math.PI * 2 })); }
  syncFollowers(snap = false) {
    const px = this.app.save.position.x, py = this.app.save.position.y, list = this.app.save.companions || [];
    while (this.followers.length < list.length) { const i = this.followers.length; this.followers.push({ species: list[i], x: px - (i + 1) * 32, y: py + 12 }); }
    this.followers.length = list.length;
    list.forEach((sp, i) => { this.followers[i].species = sp; if (snap) { this.followers[i].x = px - (i + 1) * 34; this.followers[i].y = py + 14; } });
  }
  setupIntroCutscene() {
    this.cutsceneLocked = true; this.app.save.position.x = 640; this.app.save.position.y = 590; this.facing = 'up';
    this.cutsceneActors = {
      phase: 'bulle_dialog',
      bulle: [{ x: 585, y: 535, v: 0, moving: false }, { x: 695, y: 535, v: 1, moving: false }, { x: 640, y: 512, v: 2, moving: false }],
      lyra: { x: 920, y: 570, visible: false, moving: false },
      muschietto: { x: 640, y: 665, visible: true, calmed: false },
      scintilla: { x: 660, y: 502, visible: false }
    };
    this.app.dialogue.start(this.app.story.sequences.intro_bulle, () => { this.cutsceneActors.phase = 'lyra_walk'; this.cutsceneActors.lyra.visible = true; this.cutsceneActors.lyra.moving = true; });
  }
  runAfterTutorial() {
    if (!this.cutsceneActors) return;
    this.cutsceneActors.phase = 'post_tutorial'; this.cutsceneActors.muschietto.calmed = true; this.cutsceneActors.scintilla.visible = true;
    this.app.dialogue.start(this.app.story.sequences.post_tutorial, () => {
      this.app.save.flags.intro_vista = true; this.app.save.flags.tutorial_completato = true; this.app.save.flags.has_stilo = true;
      if (!this.app.save.companions.includes('scintilla')) this.app.save.companions.unshift('scintilla');
      this.app.persist(); this.cutsceneActors = null; this.cutsceneLocked = false; this.syncFollowers(true);
      this.app.showToast('Scintilla si è unita a te! Raggiungi il Santuario a nord.'); this.app.updateHUD();
    });
  }
  interactWithNpc(npc) {
    if (npc.action === 'upgrade_stilo') {
      this.app.dialogue.start(this.app.story.sequences[npc.dialogueId] || [], () => {
        if ((this.app.save.fragments || 0) >= 2) {
          this.app.save.fragments -= 2; this.app.save.stiloLevel = (this.app.save.stiloLevel || 1) + 1; this.app.save.stiloMaxHp = (this.app.save.stiloMaxHp || 100) + 25; this.app.save.trailMaxLen = (this.app.save.trailMaxLen || 95) + 20;
          this.app.audio.playUpgrade(); this.app.persist(); this.app.updateHUD();
          this.app.showToast(`Stilo Lv.${this.app.save.stiloLevel}! HP max ${this.app.save.stiloMaxHp}, scia potenziata.`);
        } else this.app.showToast(`Stilo ricaricato! (${this.app.save.fragments || 0}/2 frammenti per potenziare)`);
      });
      return;
    }
    this.app.dialogue.start(this.app.story.sequences[npc.dialogueId] || []);
  }
  onKeyDown(code) { this.keys.add(code); }
  onKeyUp(code) { this.keys.delete(code); }
  onPointerDown(sx, sy) {
    if (this.cutsceneLocked || this.app.dialogue.active || !this.map) return;
    const wx = sx + this.camera.x, wy = sy + this.camera.y;
    for (const w of this.wildEntities) if (Math.hypot(wx - w.x, wy - w.y) < 38) { this.app.startCapture(w.species, w.id, false); return; }
    for (const npc of this.map.npcs || []) {
      if (npc.showAfterFlag && !this.app.save.flags[npc.showAfterFlag]) continue;
      if (Math.hypot(wx - npc.x, wy - npc.y) < 46 && Math.hypot(this.app.save.position.x - npc.x, this.app.save.position.y - npc.y) < 130) { this.interactWithNpc(npc); return; }
    }
    this.target = { x: Math.max(36, Math.min(this.map.width - 36, wx)), y: Math.max(46, Math.min(this.map.height - 32, wy)) };
  }
  onPointerMove(sx, sy) { if (this.cutsceneLocked || this.app.dialogue.active || !this.map) return; this.target = { x: Math.max(36, Math.min(this.map.width - 36, sx + this.camera.x)), y: Math.max(46, Math.min(this.map.height - 32, sy + this.camera.y)) }; }
  update(dt, viewW, viewH) {
    this.time += dt; if (!this.map) return;
    if (this.portalCooldown > 0) this.portalCooldown -= dt;
    if (this.slashEffect) { this.slashEffect.t += dt; if (this.slashEffect.t >= 0.45) this.slashEffect = null; }
    for (const pt of this.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt + Math.sin(this.time * 1.4 + pt.phase) * 4 * dt; if (pt.x < 0) pt.x = this.map.width; if (pt.x > this.map.width) pt.x = 0; if (pt.y < 0) pt.y = this.map.height; if (pt.y > this.map.height) pt.y = 0; }
    for (let i = this.dustParticles.length - 1; i >= 0; i--) { const d = this.dustParticles[i]; d.life -= dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.life <= 0) this.dustParticles.splice(i, 1); }
    if (this.cutsceneActors) this.updateCutscene(dt);
    else if (!this.app.dialogue.active) { this.updatePlayerMovement(dt); this.updateWildSpirits(dt); this.checkPortalsAndInteractions(); }
    this.updateFollowers(dt);
    const cx = this.map.width <= viewW ? -(viewW - this.map.width) / 2 : Math.max(0, Math.min(this.map.width - viewW, this.app.save.position.x - viewW / 2));
    const cy = this.map.height <= viewH ? -(viewH - this.map.height) / 2 : Math.max(0, Math.min(this.map.height - viewH, this.app.save.position.y - viewH / 2));
    const lerp = 1 - Math.pow(1 - 0.12, dt * 60); this.camera.x += (cx - this.camera.x) * lerp; this.camera.y += (cy - this.camera.y) * lerp;
  }
  updateCutscene(dt) {
    const cs = this.cutsceneActors;
    if (cs.phase === 'lyra_walk') {
      cs.lyra.x -= 190 * dt;
      if (cs.lyra.x <= 740) { cs.lyra.x = 740; cs.lyra.moving = false; cs.phase = 'lyra_dialog'; this.app.dialogue.start(this.app.story.sequences.arrivo_lyra, () => { cs.phase = 'bulle_flee'; }); }
    } else if (cs.phase === 'bulle_flee') {
      let off = 0; cs.bulle.forEach((b, i) => { b.moving = true; b.x -= (240 + i * 25) * dt; b.y -= (90 + i * 15) * dt; if (b.x < -60) off++; });
      if (off === cs.bulle.length) { cs.phase = 'tutorial_battle'; this.app.save.flags.has_stilo = true; this.app.startCapture('muschietto', 'tutorial_muschietto', true); }
    }
  }
  updatePlayerMovement(dt) {
    const pos = this.app.save.position; let dx = 0, dy = 0;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) dy -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) dy += 1;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) dx -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) dx += 1;
    if (dx !== 0 || dy !== 0) { this.target = null; const l = Math.hypot(dx, dy); dx /= l; dy /= l; }
    else if (this.target) { const tx = this.target.x - pos.x, ty = this.target.y - pos.y, d = Math.hypot(tx, ty); if (d > 8) { dx = tx / d; dy = ty / d; } else this.target = null; }
    this.moving = dx !== 0 || dy !== 0; this.state = this.moving ? 'walk' : 'idle';
    if (!this.moving) return;
    if (Math.abs(dx) > Math.abs(dy)) this.facing = dx > 0 ? 'right' : 'left'; else this.facing = dy > 0 ? 'down' : 'up';
    const nx = pos.x + dx * 210 * dt, ny = pos.y + dy * 210 * dt;
    if (!this.collides(nx, pos.y)) pos.x = nx; if (!this.collides(pos.x, ny)) pos.y = ny;
    pos.x = Math.max(28, Math.min(this.map.width - 28, pos.x)); pos.y = Math.max(42, Math.min(this.map.height - 26, pos.y));
    const head = this.breadcrumbs[0];
    if (!head || Math.hypot(pos.x - head.x, pos.y - head.y) >= 36) { this.breadcrumbs.unshift({ x: pos.x, y: pos.y }); if (this.breadcrumbs.length > 24) this.breadcrumbs.pop(); }
    this.stepTimer += dt;
    if (this.stepTimer > 0.22) {
      this.stepTimer = 0; this.app.audio.playStep();
      for (let i = 0; i < 2; i++) this.dustParticles.push({ x: pos.x + (Math.random() - 0.5) * 14, y: pos.y + 5, vx: -dx * 24 + (Math.random() - 0.5) * 12, vy: -8 - Math.random() * 10, r: 3 + Math.random() * 2.5, life: 0.32, maxLife: 0.32 });
    }
  }
  collides(x, y) {
    const fw = 11, fh = 12;
    for (const p of this.map.props || []) {
      if (!p.solid) continue;
      if (p.type === 'fountain' && Math.hypot(x - p.x, y - (p.y + 4)) < p.r + fw - 6) return true;
      if (p.type === 'house' && x + fw > p.x - p.w / 2 + 4 && x - fw < p.x + p.w / 2 - 4 && y > p.y + p.h / 2 - 38 && y - fh < p.y + p.h / 2) return true;
      if (p.type === 'tree' && Math.hypot(x - p.x, y - (p.y + 16)) < 16 * (p.scale || 1)) return true;
      if ((p.type === 'ruin_pillar' || p.type === 'obelisk') && Math.hypot(x - p.x, y - (p.y + 8)) < (p.type === 'obelisk' ? 32 : 18)) return true;
      if (p.type === 'fence' && Math.abs(x - p.x) < p.w / 2 + fw && Math.abs(y - p.y) < 12) return true;
    }
    for (const obs of this.map.obstacles || []) {
      if (this.app.save.clearedObstacles.includes(obs.id)) continue;
      if (Math.abs(x - obs.x) < obs.w / 2 + fw && Math.abs(y - obs.y) < obs.h / 2 + fh * 0.5) {
        if (this.lastTriggeredObstacle !== obs.id) { this.lastTriggeredObstacle = obs.id; this.tryClearObstacle(obs); }
        return true;
      }
    }
    return false;
  }
  tryClearObstacle(obs) {
    this.target = null;
    if (this.app.save.companions.includes(obs.requiredSpirit)) {
      this.app.audio.playCut(); this.slashEffect = { x: obs.x, y: obs.y, t: 0 };
      this.app.save.clearedObstacles.push(obs.id); this.app.persist();
      this.app.dialogue.start(this.app.story.sequences[obs.dialogueCleared] || [], () => this.app.showToast('Sentiero libero verso l\'Avamposto!'));
    } else this.app.dialogue.start(this.app.story.sequences[obs.dialogueLocked] || [], () => setTimeout(() => { this.lastTriggeredObstacle = null; }, 700));
  }
  updateWildSpirits(dt) { for (const w of this.wildEntities) { w.phase += dt * 1.4; w.x = w.homeX + Math.sin(w.phase) * w.patrolRadius; w.y = w.homeY + Math.cos(w.phase * 1.5) * (w.patrolRadius * 0.45); } }
  updateFollowers(dt) {
    const smooth = 1 - Math.pow(1 - 0.16, dt * 60);
    for (let i = 0; i < this.followers.length; i++) {
      const f = this.followers[i], c = this.breadcrumbs[i];
      const tx = c ? c.x : this.app.save.position.x - (i + 1) * 36, ty = c ? c.y : this.app.save.position.y + 12;
      f.x += (tx - f.x) * smooth; f.y += (ty - f.y) * smooth;
    }
  }
  checkPortalsAndInteractions() {
    const pos = this.app.save.position;
    for (const w of this.wildEntities) {
      if (Math.hypot(pos.x - w.x, pos.y - w.y) < 38) {
        this.target = null;
        if (w.preDialogue && !this.app.save.flags.boss_intro_vista) {
          this.app.save.flags.boss_intro_vista = true; this.app.audio.playBossRoar();
          this.app.dialogue.start(this.app.story.sequences[w.preDialogue] || [], () => this.app.startCapture(w.species, w.id, false));
        } else this.app.startCapture(w.species, w.id, false);
        return;
      }
    }
    if (this.portalCooldown <= 0) {
      for (const p of this.map.portals || []) {
        if (Math.abs(pos.x - p.x) < p.w / 2 && Math.abs(pos.y - p.y) < p.h / 2) {
          if (p.requiresFlag && !this.app.save.flags[p.requiresFlag]) { this.target = null; this.portalCooldown = 1.1; this.app.dialogue.start(this.app.story.sequences[p.lockedDialogue] || []); return; }
          this.app.audio.playPortal(); this.app.transitionToMap(p.targetMap, { x: p.targetX, y: p.targetY }); return;
        }
      }
    }
  }
  render(ctx, viewW, viewH) {
    if (!this.map) return;
    ctx.fillStyle = this.map.theme === 'forest' ? '#2c4c36' : this.map.theme === 'sanctuary' ? '#363d4a' : '#659656';
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.save(); ctx.translate(-Math.round(this.camera.x), -Math.round(this.camera.y));
    const g = ctx.createLinearGradient(0, 0, 0, this.map.height);
    if (this.map.theme === 'forest') { g.addColorStop(0, '#4f7f52'); g.addColorStop(1, '#3f6c47'); }
    else if (this.map.theme === 'sanctuary') { g.addColorStop(0, '#5a6375'); g.addColorStop(1, '#46525c'); }
    else if (this.map.theme === 'outpost') { g.addColorStop(0, '#7eb06a'); g.addColorStop(1, '#669959'); }
    else { g.addColorStop(0, '#8ec26d'); g.addColorStop(1, '#76ad5a'); }
    ctx.fillStyle = g; ctx.fillRect(0, 0, this.map.width, this.map.height);
    for (const p of this.map.paths || []) {
      ctx.fillStyle = p.color;
      if (p.shape === 'circle') { ctx.beginPath(); ctx.ellipse(p.x + p.w / 2, p.y + p.h / 2, p.w / 2, p.h / 2, 0, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.beginPath(); ctx.roundRect(p.x, p.y, p.w, p.h, 24); ctx.fill(); }
    }
    for (const portal of this.map.portals || []) {
      const unlocked = !portal.requiresFlag || this.app.save.flags[portal.requiresFlag];
      ctx.save(); ctx.font = '700 13px system-ui, sans-serif';
      const rx = Math.max(portal.w / 2, ctx.measureText(portal.label).width / 2 + 18);
      ctx.fillStyle = unlocked ? `rgba(242,201,107,${0.4 + Math.sin(this.time * 4) * 0.14})` : 'rgba(115,130,128,0.55)';
      ctx.beginPath(); ctx.ellipse(portal.x, portal.y, rx, portal.h / 2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = unlocked ? '#ffe591' : '#d5dfdd'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = '#fffaf0'; ctx.textAlign = 'center'; ctx.fillText(portal.label, portal.x, portal.y + 4.5); ctx.restore();
    }
    const drawables = [], above = [];
    for (const prop of this.map.props || []) {
      if (prop.type === 'tree') { drawables.push({ y: prop.y + 18, draw: () => this.drawTreeTrunk(ctx, prop) }); above.push(() => this.drawTreeCanopy(ctx, prop)); }
      else if (prop.type === 'house') { drawables.push({ y: prop.y + prop.h / 2, draw: () => this.drawHouseBody(ctx, prop) }); above.push(() => this.drawHouseRoof(ctx, prop)); }
      else drawables.push({ y: prop.y, draw: () => this.drawProp(ctx, prop) });
    }
    for (const obs of this.map.obstacles || []) if (!this.app.save.clearedObstacles.includes(obs.id)) drawables.push({ y: obs.y + 10, draw: () => this.drawBrambles(ctx, obs) });
    for (const npc of this.map.npcs || []) { if (npc.showAfterFlag && !this.app.save.flags[npc.showAfterFlag]) continue; drawables.push({ y: npc.y, draw: () => { drawLyra(ctx, npc.x, npc.y, this.time, false, 1); this.drawNameTag(ctx, npc.x, npc.y - 54, npc.name, '#334d7a'); } }); }
    for (const w of this.wildEntities) drawables.push({ y: w.y, draw: () => { drawSpirit(ctx, w.species, w.x, w.y, this.time + w.phase, { scale: 1.05 }); this.drawNameTag(ctx, w.x, w.y - (w.species === 'cervo_cristallo' ? 76 : w.species === 'golem_quarzo' ? 62 : 42), this.app.spirits[w.species]?.name || w.species, w.species === 'cervo_cristallo' ? '#5e2ca5' : '#3b5d3f'); } });
    for (const f of this.followers) drawables.push({ y: f.y, draw: () => drawSpirit(ctx, f.species, f.x, f.y, this.time, { scale: 0.92 }) });
    if (this.cutsceneActors) {
      const cs = this.cutsceneActors;
      cs.bulle.forEach((b) => drawables.push({ y: b.y, draw: () => drawBully(ctx, b.x, b.y, this.time, b.v, b.moving, 1) }));
      if (cs.lyra.visible) drawables.push({ y: cs.lyra.y, draw: () => drawLyra(ctx, cs.lyra.x, cs.lyra.y, this.time, cs.lyra.moving, 1) });
      if (cs.muschietto.visible) drawables.push({ y: cs.muschietto.y, draw: () => drawSpirit(ctx, 'muschietto', cs.muschietto.x, cs.muschietto.y, this.time, { angry: !cs.muschietto.calmed, scale: 1.05 }) });
      if (cs.scintilla.visible) drawables.push({ y: cs.scintilla.y, draw: () => drawSpirit(ctx, 'scintilla', cs.scintilla.x, cs.scintilla.y, this.time, { scale: 1 }) });
    }
    drawables.push({ y: this.app.save.position.y, draw: () => drawHero(ctx, this.app.save.position.x, this.app.save.position.y, this.time, this.moving, this.facing, Boolean(this.app.save.flags.has_stilo), 1) });
    for (const d of this.dustParticles) { const a = Math.max(0, d.life / d.maxLife); ctx.fillStyle = `rgba(225,212,180,${a * 0.65})`; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill(); }
    drawables.sort((a, b) => a.y - b.y); drawables.forEach((d) => d.draw());
    above.forEach((fn) => fn());
    if (this.slashEffect) { const p = this.slashEffect.t / 0.45; ctx.strokeStyle = `rgba(210,255,160,${1 - p})`; ctx.lineWidth = 7 * (1 - p) + 2; ctx.beginPath(); ctx.moveTo(this.slashEffect.x - 52, this.slashEffect.y - 26 + p * 18); ctx.lineTo(this.slashEffect.x + 52, this.slashEffect.y + 24 - p * 18); ctx.stroke(); }
    for (const pt of this.particles) { const a = 0.45 + Math.sin(this.time * 3 + pt.phase) * 0.35; ctx.fillStyle = this.map.ambientParticles === 'fireflies' ? `rgba(255,238,128,${a})` : `rgba(255,249,210,${a * 0.7})`; ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  drawNameTag(ctx, x, y, text, color) {
    ctx.save(); ctx.font = '700 12px system-ui, sans-serif'; const w = ctx.measureText(text).width + 14;
    ctx.fillStyle = color; ctx.globalAlpha = 0.88; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 10, w, 20, 10); ctx.fill();
    ctx.globalAlpha = 1; ctx.fillStyle = '#fff9e6'; ctx.textAlign = 'center'; ctx.fillText(text, x, y + 4); ctx.restore();
  }
  drawBrambles(ctx, obs) {
    ctx.save(); ctx.translate(obs.x, obs.y);
    ctx.strokeStyle = '#3b4d2b'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-obs.w / 2 + 8, 8); ctx.quadraticCurveTo(-20, -18, 22, 6); ctx.quadraticCurveTo(44, -14, obs.w / 2 - 8, 8); ctx.stroke();
    for (let i = -2; i <= 2; i++) { ctx.fillStyle = i % 2 === 0 ? '#4e6338' : '#3d522a'; ctx.beginPath(); ctx.arc(i * 22, (i % 2) * 5, 16, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#ffe591'; ctx.font = '700 11px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Rovi (Serve Taglio)', 0, -24); ctx.restore();
  }
  drawProp(ctx, p) {
    ctx.save(); ctx.translate(p.x, p.y);
    if (p.type === 'fountain') {
      ctx.fillStyle = 'rgba(26,34,20,0.35)'; ctx.beginPath(); ctx.ellipse(0, 12, p.r + 6, p.r * 0.72, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#dcd4c4'; ctx.strokeStyle = '#8b8375'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * 0.7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#6ec6e6'; ctx.beginPath(); ctx.ellipse(0, -3, p.r - 10, p.r * 0.54, 0, 0, Math.PI * 2); ctx.fill();
      const rip = 12 + ((this.time * 22) % 30); ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, 1 - rip / 42)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, -4, rip, rip * 0.55, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ece6d8'; ctx.beginPath(); ctx.roundRect(-12, -28, 24, 28, 6); ctx.fill();
      ctx.fillStyle = '#9ff5ff'; ctx.beginPath(); ctx.arc(0, -28 + Math.sin(this.time * 4) * 2, 7, 0, Math.PI * 2); ctx.fill();
    } else if (p.type === 'bush') {
      ctx.scale(p.scale || 1, p.scale || 1); ctx.fillStyle = '#4e8a45'; ctx.beginPath(); ctx.arc(-10, 0, 14, 0, Math.PI * 2); ctx.arc(10, 0, 14, 0, Math.PI * 2); ctx.arc(0, -8, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#73b85a'; ctx.beginPath(); ctx.arc(-4, -10, 9, 0, Math.PI * 2); ctx.fill();
    } else if (p.type === 'flowers') {
      [[-10, -4, '#ffd166'], [6, 4, '#fff5d6'], [12, -8, '#f28482'], [-4, 8, '#ffd166']].forEach(([fx, fy, c]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(fx, fy, 4.2, 0, Math.PI * 2); ctx.fill(); });
    } else if (p.type === 'signpost') {
      ctx.fillStyle = '#6e472b'; ctx.fillRect(-4, -18, 8, 26); ctx.fillStyle = '#c49a6c'; ctx.strokeStyle = '#5e3d24'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(-24, -28, 48, 18, 4); ctx.fill(); ctx.stroke();
    } else if (p.type === 'fence') {
      ctx.fillStyle = '#8b5e34'; ctx.fillRect(-p.w / 2, -6, p.w, 6); ctx.fillRect(-p.w / 2, -16, p.w, 6); ctx.fillRect(-p.w / 2 + 4, -20, 8, 24); ctx.fillRect(p.w / 2 - 12, -20, 8, 24);
    } else if (p.type === 'ruin_pillar') {
      ctx.fillStyle = '#b9c4c9'; ctx.strokeStyle = '#66757d'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(-14, -42, 28, 50, 5); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#8ee3f5'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(0, -8); ctx.stroke();
    } else if (p.type === 'obelisk') {
      const ext = this.app.assets.get('obelisk_corrupted'), purified = Boolean(this.app.save.flags.boss_sconfitto);
      ctx.fillStyle = 'rgba(20,22,30,0.35)'; ctx.beginPath(); ctx.ellipse(0, 18, 42, 16, 0, 0, Math.PI * 2); ctx.fill();
      const gl = ctx.createRadialGradient(0, -36, 8, 0, -36, 76); gl.addColorStop(0, purified ? 'rgba(142,227,245,0.65)' : 'rgba(162,78,255,0.62)'); gl.addColorStop(1, 'rgba(162,78,255,0)');
      ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, -36, 76, 0, Math.PI * 2); ctx.fill();
      if (ext) ctx.drawImage(ext, -48, -110, 96, 128);
      else {
        ctx.fillStyle = purified ? '#cddfe6' : '#534a66'; ctx.strokeStyle = purified ? '#5a99ad' : '#2a1d3d'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-24, 14); ctx.lineTo(-16, -72); ctx.lineTo(0, -104); ctx.lineTo(16, -72); ctx.lineTo(24, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
        const pulse = 0.65 + Math.sin(this.time * 4) * 0.3; ctx.strokeStyle = purified ? `rgba(142,240,255,${pulse})` : `rgba(218,120,255,${pulse})`; ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(0, -76); ctx.lineTo(0, -8); ctx.moveTo(-10, -48); ctx.lineTo(0, -38); ctx.lineTo(10, -48); ctx.stroke();
      }
    }
    ctx.restore();
  }
  drawTreeTrunk(ctx, p) { ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.scale || 1, p.scale || 1); ctx.fillStyle = 'rgba(26,34,20,0.35)'; ctx.beginPath(); ctx.ellipse(0, 22, 30, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#6e472b'; ctx.fillRect(-9, -6, 18, 28); ctx.restore(); }
  drawTreeCanopy(ctx, p) {
    const ext = this.app.assets.get('tree_canopy'), sway = Math.sin(this.time * 1.4 + p.x * 0.02) * 2.5;
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.scale || 1, p.scale || 1);
    if (ext) ctx.drawImage(ext, -44 + sway * 0.5, -66, 88, 74);
    else { ctx.fillStyle = this.map.theme === 'forest' ? '#386641' : '#4a8c4a'; ctx.beginPath(); ctx.arc(sway, -22, 34, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = this.map.theme === 'forest' ? '#528c56' : '#6db35d'; ctx.beginPath(); ctx.arc(-10 + sway, -30, 22, 0, Math.PI * 2); ctx.arc(12 + sway, -28, 20, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  drawHouseBody(ctx, p) {
    const ext = this.app.assets.get('house_village');
    if (ext) { ctx.save(); ctx.translate(p.x, p.y); ctx.drawImage(ext, -p.w / 2 - 12, -p.h / 2 - 36, p.w + 24, p.h + 44); ctx.restore(); return; }
    ctx.save(); ctx.translate(p.x, p.y);
    ctx.fillStyle = 'rgba(26,34,20,0.35)'; ctx.beginPath(); ctx.roundRect(-p.w / 2 + 6, p.h / 2 - 12, p.w, 28, 12); ctx.fill();
    ctx.fillStyle = p.wall; ctx.strokeStyle = '#8b7960'; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(-p.w / 2, -p.h / 2 + 24, p.w, p.h - 24, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7d4f2c'; ctx.beginPath(); ctx.roundRect(-20, p.h / 2 - 44, 40, 44, [16, 16, 0, 0]); ctx.fill();
    ctx.fillStyle = '#ffe599'; ctx.strokeStyle = '#7d4f2c'; ctx.lineWidth = 2.5;
    [-p.w * 0.3, p.w * 0.3].forEach((wx) => { ctx.fillRect(wx - 15, p.h / 2 - 58, 30, 24); ctx.strokeRect(wx - 15, p.h / 2 - 58, 30, 24); });
    ctx.restore();
  }
  drawHouseRoof(ctx, p) {
    if (this.app.assets.has('house_village')) return;
    ctx.save(); ctx.translate(p.x, p.y); ctx.fillStyle = p.roof; ctx.strokeStyle = '#4e2f24'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-p.w / 2 - 16, -p.h / 2 + 30); ctx.lineTo(0, -p.h / 2 - 30); ctx.lineTo(p.w / 2 + 16, -p.h / 2 + 30); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }
}