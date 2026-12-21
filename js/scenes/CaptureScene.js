import { drawSpirit } from '../entities/Sprites.js';
export class CaptureScene {
  constructor(app) {
    this.app = app; this.active = false; this.time = 0; this.isTutorial = false; this.instanceId = null; this.speciesId = 'muschietto'; this.spec = null;
    this.spirit = { x: 0, y: 0, vx: 0, vy: 0, targetX: 0, targetY: 0, hopTimer: 0, hopZ: 0, shellTimer: 0, inShell: false, actionTimer: 1.4, dashDirX: 0, dashDirY: 0, dashing: false, charging: false, chargeTimer: 0, stunTimer: 0 };
    this.loops = 0; this.combo = 0; this.stiloHp = 100; this.stiloMaxHp = 100; this.drawing = false; this.trail = []; this.particles = []; this.hazards = []; this.floaters = [];
    this.flash = 0; this.shake = 0; this.drawCooldown = 0; this.stunCooldown = 0; this.stunMaxCooldown = 7; this.lastW = 400; this.lastH = 700; this.result = null; this.resultTimer = 0;
  }
  start(speciesId, instanceId, isTutorial = false, viewW = 400, viewH = 700) {
    this.active = true; this.speciesId = speciesId; this.instanceId = instanceId; this.isTutorial = isTutorial; this.spec = this.app.spirits[speciesId]; this.lastW = viewW; this.lastH = viewH;
    this.loops = 0; this.combo = 0; this.stiloMaxHp = this.app.save.stiloMaxHp || 100; this.stiloHp = this.stiloMaxHp; this.drawing = false; this.trail = []; this.particles = []; this.hazards = []; this.floaters = [];
    this.flash = 0; this.shake = 0; this.drawCooldown = 0; this.stunCooldown = 0; this.result = null; this.resultTimer = 0;
    this.spirit = { x: viewW / 2, y: viewH * 0.48, vx: 0, vy: 0, targetX: viewW / 2, targetY: viewH * 0.48, hopTimer: 0.9, hopZ: 0, shellTimer: 0, inShell: false, actionTimer: isTutorial ? 3.2 : 1.6, dashDirX: 0, dashDirY: 0, dashing: false, charging: false, chargeTimer: 0, stunTimer: 0 };
    this.app.audio.playCry(speciesId); this.updateCaptureHUD();
  }
  canUseScintilla() { return !this.result && this.app.save.companions.includes('scintilla') && this.stunCooldown <= 0; }
  triggerScintillaStun() {
    if (!this.active || !this.canUseScintilla()) return;
    this.stunCooldown = this.stunMaxCooldown; this.spirit.stunTimer = 2.0; this.spirit.inShell = false; this.spirit.dashing = false; this.spirit.charging = false; this.flash = 0.55;
    this.app.audio.playStun(); this.addFloater(this.spirit.x, this.spirit.y - 54, 'STORDITO! 2s', '#ffe07a'); this.spawnBurst(this.spirit.x, this.spirit.y, '#ffbe55', 18);
    if (navigator.vibrate) navigator.vibrate([25, 35, 25]); this.updateCaptureHUD();
  }
  onPointerDown(x, y) { if (!this.active || this.result || this.drawCooldown > 0) return; this.drawing = true; this.trail = [{ x, y, t: this.time }]; }
  onPointerMove(x, y) {
    if (!this.active || this.result || !this.drawing) return;
    const prev = this.trail[this.trail.length - 1]; if (!prev || Math.hypot(x - prev.x, y - prev.y) < 6) return;
    this.trail.push({ x, y, t: this.time }); const maxLen = this.app.save.trailMaxLen || 95; if (this.trail.length > maxLen) this.trail.shift();
    this.app.audio.playStyloDraw();
    this.particles.push({ x, y, vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 40, life: 0.32, maxLife: 0.32, r: 3 + Math.random() * 2.5, color: '#ffe591' });
    this.checkLoopClosed();
  }
  onPointerUp() { this.drawing = false; this.trail = []; }
  checkLoopClosed() {
    const n = this.trail.length; if (n < 7) return;
    const a1 = this.trail[n - 2]; const a2 = this.trail[n - 1]; const cx = this.spirit.x; const cy = this.spirit.y - 10;
    for (let i = 0; i <= n - 6; i++) {
      if (!this.segmentsIntersect(a1, a2, this.trail[i], this.trail[i + 1])) continue;
      const polygon = this.trail.slice(i + 1, n); if (polygon.length < 4 || this.polygonArea(polygon) < 1200 || !this.pointInPolygon(cx, cy, polygon)) continue;
      this.trail = [a2];
      if (this.spirit.inShell) { this.addFloater(cx, cy - 36, 'GUSCIO!', '#c8efa0'); this.app.audio.playShell(); return; }
      this.loops++; this.combo++; this.flash = 0.45; this.app.audio.playLoop(this.combo); this.spawnBurst(cx, cy, '#ffe07a', 16);
      this.addFloater(cx, cy - 42, `+1 GIRO (${this.loops}/${this.spec.loopsRequired})`, '#ffe591');
      if (navigator.vibrate) navigator.vibrate(25);
      if (this.loops >= this.spec.loopsRequired) {
        this.result = 'win'; this.resultTimer = 1.25; this.drawing = false; this.trail = [];
        this.app.audio.playCaptureWin(); this.spawnBurst(cx, cy, '#a9ffd1', 28); this.addFloater(cx, cy - 58, 'ACCORDO RIUSCITO!', '#a9ffd1');
        if (navigator.vibrate) navigator.vibrate([40, 40, 70]);
      }
      this.updateCaptureHUD(); return;
    }
  }
  segmentsIntersect(p1, p2, p3, p4) {
    const o = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    return (o(p1, p2, p3) > 0) !== (o(p1, p2, p4) > 0) && (o(p3, p4, p1) > 0) !== (o(p3, p4, p2) > 0);
  }
  polygonArea(poly) { let s = 0; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; s += a.x * b.y - b.x * a.y; } return Math.abs(s) * 0.5; }
  pointInPolygon(px, py, poly) {
    let ins = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i].x, yi = poly[i].y, xj = poly[j].x, yj = poly[j].y;
      if ((yi > py !== yj > py) && (px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi)) ins = !ins;
    }
    return ins;
  }
  breakLine(reason = 'LINEA SPEZZATA!') {
    if (!this.drawing || this.result) return;
    this.drawing = false; this.trail = []; this.combo = 0; this.drawCooldown = 0.4; this.shake = 0.35;
    this.stiloHp = Math.max(0, this.stiloHp - (this.isTutorial ? 6 : this.spec.stiloDamage));
    this.app.audio.playLineBreak(); this.spawnBurst(this.spirit.x, this.spirit.y - 10, '#ff6b6b', 18); this.addFloater(this.spirit.x, this.spirit.y - 45, reason, '#ff8787');
    if (navigator.vibrate) navigator.vibrate([60, 30, 60]);
    if (this.stiloHp <= 0) { this.result = 'lose'; this.resultTimer = 1.4; this.app.audio.playCaptureLose(); this.addFloater(this.lastW / 2, this.lastH * 0.4, 'STILO SCARICO!', '#ff8787'); }
    this.updateCaptureHUD();
  }
  update(dt, viewW, viewH) {
    if (!this.active) return; this.time += dt; this.lastW = viewW; this.lastH = viewH;
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 2.2);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 1.4);
    if (this.drawCooldown > 0) this.drawCooldown = Math.max(0, this.drawCooldown - dt);
    if (this.stunCooldown > 0) { this.stunCooldown = Math.max(0, this.stunCooldown - dt); this.updateCaptureHUD(); }
    for (let i = this.particles.length - 1; i >= 0; i--) { const p = this.particles[i]; p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.life <= 0) this.particles.splice(i, 1); }
    for (let i = this.floaters.length - 1; i >= 0; i--) { const f = this.floaters[i]; f.life -= dt; f.y -= 42 * dt; if (f.life <= 0) this.floaters.splice(i, 1); }
    if (this.result) { this.resultTimer -= dt; if (this.resultTimer <= 0) { const res = this.result; this.active = false; this.app.onCaptureEnd(res, this.speciesId, this.instanceId, this.isTutorial); } return; }
    this.updateSpiritBehavior(dt, viewW, viewH); this.updateHazards(dt);
    if (this.drawing && this.trail.length > 2 && this.spirit.stunTimer <= 0) {
      const hr = this.speciesId === 'golem_quarzo' ? 28 : 20;
      for (const p of this.trail) { if (Math.hypot(p.x - this.spirit.x, p.y - (this.spirit.y - 8)) < hr) { this.breakLine('COLPITO!'); break; } }
    }
  }
  updateSpiritBehavior(dt, viewW, viewH) {
    const s = this.spirit, minX = 64, maxX = viewW - 64, minY = Math.max(185, viewH * 0.29), maxY = viewH * 0.72;
    if (s.stunTimer > 0) { s.stunTimer -= dt; s.hopZ = 0; return; }
    s.actionTimer -= dt;
    if (this.speciesId === 'muschietto') {
      if (s.inShell) { s.shellTimer -= dt; if (s.shellTimer <= 0) { s.inShell = false; s.actionTimer = 1.6; } return; }
      if (s.actionTimer <= 0 && !this.isTutorial) { s.inShell = true; s.shellTimer = 1.5; this.app.audio.playShell(); this.addFloater(s.x, s.y - 44, 'GUSCIO!', '#b9e88c'); return; }
      s.hopTimer -= dt;
      if (s.hopTimer <= 0) { s.hopTimer = this.isTutorial ? 1.5 : 1.05; const a = Math.random() * Math.PI * 2, d = this.isTutorial ? 45 : 75; s.targetX = Math.max(minX, Math.min(maxX, s.x + Math.cos(a) * d)); s.targetY = Math.max(minY, Math.min(maxY, s.y + Math.sin(a) * d)); }
      const dx = s.targetX - s.x, dy = s.targetY - s.y, dist = Math.hypot(dx, dy);
      if (dist > 4) { const sp = this.isTutorial ? 58 : this.spec.speed; s.x += (dx / dist) * sp * dt; s.y += (dy / dist) * sp * dt; s.hopZ = Math.abs(Math.sin(this.time * 9)) * 12; } else s.hopZ = 0;
    } else if (this.speciesId === 'fiammetto') {
      if (s.dashing) {
        s.x += s.dashDirX * 320 * dt; s.y += s.dashDirY * 320 * dt;
        if (Math.random() < 0.45) this.hazards.push({ type: 'ember', x: s.x, y: s.y - 6, r: 14, life: 2.3 });
        if (s.x <= minX || s.x >= maxX || s.y <= minY || s.y >= maxY || s.actionTimer <= 0) { s.x = Math.max(minX, Math.min(maxX, s.x)); s.y = Math.max(minY, Math.min(maxY, s.y)); s.dashing = false; s.actionTimer = 1.45; }
      } else if (s.actionTimer <= 0) { const a = Math.random() * Math.PI * 2; s.dashDirX = Math.cos(a); s.dashDirY = Math.sin(a); s.dashing = true; s.actionTimer = 0.72; this.app.audio.playDash(); this.addFloater(s.x, s.y - 46, 'SCATTO!', '#ff9f5a'); }
      else { s.x += Math.sin(this.time * 3.5) * 35 * dt; s.y += Math.cos(this.time * 2.7) * 28 * dt; }
    } else if (this.speciesId === 'golem_quarzo') {
      if (s.charging) {
        s.chargeTimer -= dt;
        if (s.chargeTimer <= 0) { s.charging = false; s.actionTimer = 2.6; this.shake = 0.35; this.app.audio.playShockwave(); this.hazards.push({ type: 'shockwave', x: s.x, y: s.y - 8, r: 22, maxR: 175, life: 0.95 }); this.addFloater(s.x, s.y - 54, "ONDA D'URTO!", '#8ee3f5'); }
      } else if (s.actionTimer <= 0) { s.charging = true; s.chargeTimer = 0.85; }
      else { s.x += Math.sin(this.time * 1.1) * 32 * dt + (viewW / 2 - s.x) * 0.12 * dt; s.y += Math.cos(this.time * 0.9) * 24 * dt + (viewH * 0.48 - s.y) * 0.12 * dt; }
    } else if (this.speciesId === 'cervo_cristallo') {
      if (s.charging) {
        s.chargeTimer -= dt;
        if (s.chargeTimer <= 0) { s.charging = false; s.actionTimer = 1.9; this.shake = 0.42; this.app.audio.playShockwave(); this.hazards.push({ type: 'shockwave', x: s.x, y: s.y - 12, r: 24, maxR: 195, life: 1.05 }); this.addFloater(s.x, s.y - 68, 'ONDA DI CRISTALLO!', '#d29bff'); }
      } else if (s.dashing) {
        s.x += s.dashDirX * 300 * dt; s.y += s.dashDirY * 300 * dt;
        if (Math.random() < 0.35) this.hazards.push({ type: 'ember', x: s.x, y: s.y - 8, r: 13, life: 1.8 });
        if (s.x <= minX || s.x >= maxX || s.y <= minY || s.y >= maxY || s.actionTimer <= 0) { s.x = Math.max(minX, Math.min(maxX, s.x)); s.y = Math.max(minY, Math.min(maxY, s.y)); s.dashing = false; s.actionTimer = 1.4; }
      } else if (s.actionTimer <= 0) {
        if (Math.random() < 0.52) { s.charging = true; s.chargeTimer = 0.78; }
        else { const a = Math.random() * Math.PI * 2; s.dashDirX = Math.cos(a); s.dashDirY = Math.sin(a); s.dashing = true; s.actionTimer = 0.68; this.app.audio.playDash(); this.addFloater(s.x, s.y - 68, 'SCATTO CORROTTO!', '#ff9ef0'); }
      } else { s.x += Math.sin(this.time * 1.6) * 58 * dt + (viewW / 2 - s.x) * 0.1 * dt; s.y += Math.cos(this.time * 1.3) * 34 * dt + (viewH * 0.48 - s.y) * 0.1 * dt; }
    }
  }
  updateHazards(dt) {
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i]; h.life -= dt;
      if (h.type === 'shockwave') {
        h.r += 165 * dt;
        if (this.drawing && this.trail.length > 2) for (const p of this.trail) if (Math.abs(Math.hypot(p.x - h.x, p.y - h.y) - h.r) < 10) { this.breakLine("ONDA D'URTO!"); break; }
      } else if (h.type === 'ember' && this.drawing && this.trail.length > 2) {
        for (const p of this.trail) if (Math.hypot(p.x - h.x, p.y - h.y) < h.r + 5) { this.breakLine('BRACE!'); break; }
      }
      if (h.life <= 0) this.hazards.splice(i, 1);
    }
  }
  spawnBurst(x, y, color, count) {
    for (let i = 0; i < count; i++) { const a = Math.random() * Math.PI * 2, sp = 50 + Math.random() * 140; this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.45 + Math.random() * 0.25, maxLife: 0.7, r: 3 + Math.random() * 3.5, color }); }
  }
  addFloater(x, y, text, color) { this.floaters.push({ x, y, text, color, life: 1.05 }); }
  updateCaptureHUD() { this.app.updateCaptureUI({ name: this.spec?.name || '', element: this.spec?.element || '', loops: this.loops, required: this.spec?.loopsRequired || 4, hp: this.stiloHp, maxHp: this.stiloMaxHp, combo: this.combo, canStun: this.canUseScintilla(), hasScintilla: this.app.save.companions.includes('scintilla'), cooldown: this.stunCooldown }); }
  render(ctx, viewW, viewH) {
    if (!this.active) return;
    ctx.save();
    if (this.shake > 0) ctx.translate((Math.random() - 0.5) * this.shake * 10, (Math.random() - 0.5) * this.shake * 10);
    const bg = ctx.createRadialGradient(viewW / 2, viewH * 0.48, 30, viewW / 2, viewH * 0.48, Math.max(viewW, viewH) * 0.72);
    bg.addColorStop(0, '#f4ebd0'); bg.addColorStop(0.55, '#d5c79e'); bg.addColorStop(1, '#587857'); ctx.fillStyle = bg; ctx.fillRect(0, 0, viewW, viewH);
    ctx.save(); ctx.translate(viewW / 2, viewH * 0.48); ctx.strokeStyle = 'rgba(212,175,55,0.35)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, Math.min(viewW, viewH) * 0.34, 0, Math.PI * 2); ctx.stroke();
    ctx.rotate(this.time * 0.12); ctx.setLineDash([12, 10]); ctx.beginPath(); ctx.arc(0, 0, Math.min(viewW, viewH) * 0.27, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    if (this.isTutorial && this.loops === 0 && !this.result) {
      ctx.save(); const gx = this.spirit.x, gy = this.spirit.y - 8; ctx.strokeStyle = 'rgba(255,224,122,0.85)'; ctx.lineWidth = 4; ctx.setLineDash([10, 8]);
      ctx.beginPath(); ctx.arc(gx, gy, 72, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      const ang = this.time * 3.1; ctx.fillStyle = '#fff5c2'; ctx.beginPath(); ctx.arc(gx + Math.cos(ang) * 72, gy + Math.sin(ang) * 72, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4a3712'; ctx.font = '700 13px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('Traccia un cerchio attorno allo spirito!', gx, gy + 102); ctx.restore();
    }
    for (const h of this.hazards) {
      if (h.type === 'ember') {
        const a = Math.min(1, h.life); ctx.save(); ctx.fillStyle = `rgba(255,110,48,${0.72 * a})`; ctx.beginPath(); ctx.arc(h.x, h.y, h.r + Math.sin(this.time * 16) * 2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = `rgba(255,232,130,${0.85 * a})`; ctx.beginPath(); ctx.arc(h.x, h.y, h.r * 0.5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      } else if (h.type === 'shockwave') { ctx.save(); ctx.strokeStyle = `rgba(115,224,255,${Math.min(1, h.life * 1.4)})`; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
    }
    drawSpirit(ctx, this.speciesId, this.spirit.x, this.spirit.y - this.spirit.hopZ, this.time, { scale: this.speciesId === 'golem_quarzo' ? 1.55 : 1.7, inShell: this.spirit.inShell, stunned: this.spirit.stunTimer > 0, charging: this.spirit.charging, angry: !this.result });
    if (this.trail.length > 1) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const total = this.trail.length - 1;
      for (let i = 0; i < total; i++) {
        const r = (i + 1) / total, p0 = this.trail[i], p1 = this.trail[i + 1];
        ctx.strokeStyle = `rgba(255,200,75,${0.15 + r * 0.45})`; ctx.lineWidth = 4 + r * 13; ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
        ctx.strokeStyle = `rgba(255,245,190,${0.28 + r * 0.72})`; ctx.lineWidth = 2 + r * 5; ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
      }
      ctx.restore();
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const p of this.particles) { const a = Math.max(0, p.life / p.maxLife); ctx.fillStyle = p.color; ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * a + 1, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    ctx.save(); ctx.textAlign = 'center';
    for (const f of this.floaters) { ctx.globalAlpha = Math.min(1, f.life * 1.3); ctx.font = '800 18px system-ui, sans-serif'; ctx.strokeStyle = 'rgba(30,24,14,0.78)'; ctx.lineWidth = 4; ctx.strokeText(f.text, f.x, f.y); ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y); }
    ctx.restore();
    if (this.flash > 0) { ctx.fillStyle = `rgba(255,240,175,${this.flash * 0.45})`; ctx.fillRect(0, 0, viewW, viewH); }
    ctx.restore();
  }
}