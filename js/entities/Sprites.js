// Renderer procedurale vivo con supporto zero-config AssetLoader (fallback automatico se l'immagine non esiste)
let activeAssets = null;
export function setAssetLoader(loader) { activeAssets = loader; }

function tryDrawExternal(ctx, key, x, y, w, h, t, moving = false) {
  if (!activeAssets) return false;
  const img = activeAssets.get(key);
  if (!img) return false;
  const bob = moving ? Math.abs(Math.sin(t * 11)) * 4.5 : Math.sin(t * 2.8) * 1.4;
  ctx.save();
  ctx.drawImage(img, x - w / 2, y - h - bob, w, h);
  ctx.restore();
  return true;
}

function drawShadow(ctx, x, y, rx, ry, alpha = 0.35) {
  ctx.save();
  ctx.fillStyle = `rgba(26, 34, 20, ${alpha})`;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEyes(ctx, x, y, spread, radius, t, color = '#222831', angry = false) {
  const blink = Math.sin(t * 0.9) > 0.975;
  ctx.save();
  ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = Math.max(1.5, radius * 0.45);
  [-1, 1].forEach((dir) => {
    const ex = x + dir * spread;
    if (blink) { ctx.beginPath(); ctx.moveTo(ex - radius, y); ctx.lineTo(ex + radius, y); ctx.stroke(); }
    else {
      ctx.beginPath(); ctx.arc(ex, y, radius, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(ex - radius * 0.28, y - radius * 0.28, radius * 0.34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = color;
    }
    if (angry) { ctx.beginPath(); ctx.moveTo(ex - dir * radius * 1.1, y - radius * 1.4); ctx.lineTo(ex + dir * radius * 1.0, y - radius * 0.85); ctx.stroke(); }
  });
  ctx.restore();
}

export function drawHero(ctx, x, y, t, moving = false, facing = 'down', hasStilo = false, scale = 1, drawFeetShadow = true) {
  const bob = moving ? Math.abs(Math.sin(t * 11)) * 4.5 : Math.sin(t * 2.8) * 1.4;
  const squashX = moving ? 1 + Math.sin(t * 11) * 0.055 : 1 + Math.sin(t * 2.8) * 0.025;
  const squashY = 1 / squashX;
  const swing = moving ? Math.sin(t * 11) * 6 : 0;
  if (drawFeetShadow) drawShadow(ctx, x, y + 6 * scale, 15 * scale, 6.5 * scale, 0.35);
  if (tryDrawExternal(ctx, 'player', x, y + 4 * scale, 44 * scale, 54 * scale, t, moving)) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(scale * squashX, scale * squashY);
  ctx.fillStyle = '#5c4033'; ctx.beginPath(); ctx.ellipse(-6, 3 + swing * 0.35, 5, 3.6, 0, 0, Math.PI * 2); ctx.ellipse(6, 3 - swing * 0.35, 5, 3.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.translate(0, -bob);
  ctx.fillStyle = '#4e8a5c'; ctx.strokeStyle = '#2d4d35'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(-12, -22, 24, 23, 9); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#8b5e34'; ctx.fillRect(-11.5, -8, 23, 4.5); ctx.fillStyle = '#e5be67'; ctx.fillRect(-3, -8.5, 6, 5.5);
  ctx.fillStyle = '#f2e8cf'; ctx.beginPath(); ctx.roundRect(-10, -24, 20, 7, 4); ctx.fill();
  if (hasStilo) {
    ctx.save(); ctx.translate(14, -14); ctx.rotate(-0.45 + Math.sin(t * 3) * 0.08);
    ctx.fillStyle = '#d4af37'; ctx.fillRect(-2, -10, 4, 16);
    ctx.fillStyle = '#7bf2ff'; ctx.beginPath(); ctx.arc(0, -12, 3.6, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  ctx.fillStyle = '#f4cfa6'; ctx.strokeStyle = '#8c6244'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, -34, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#5a3d2b'; ctx.beginPath(); ctx.arc(0, -37, 13.5, Math.PI, Math.PI * 2);
  ctx.lineTo(13, -32); ctx.lineTo(8, -36); ctx.lineTo(2, -31); ctx.lineTo(-4, -36); ctx.lineTo(-10, -32); ctx.lineTo(-13.5, -35); ctx.closePath(); ctx.fill();
  if (facing !== 'up') drawEyes(ctx, facing === 'left' ? -3 : facing === 'right' ? 3 : 0, -33, 4.4, 2.1, t, '#24302d');
  ctx.restore();
}

export function drawLyra(ctx, x, y, t, moving = false, scale = 1) {
  const bob = moving ? Math.abs(Math.sin(t * 10)) * 4 : Math.sin(t * 2.4) * 1.6;
  drawShadow(ctx, x, y + 6 * scale, 15 * scale, 6.5 * scale, 0.35);
  if (tryDrawExternal(ctx, 'lyra', x, y + 4 * scale, 44 * scale, 54 * scale, t, moving)) return;
  ctx.save(); ctx.translate(x, y - bob); ctx.scale(scale, scale);
  ctx.fillStyle = '#334d7a'; ctx.strokeStyle = '#1d2d4a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-14, 2); ctx.lineTo(-10, -24); ctx.lineTo(10, -24); ctx.lineTo(14, 2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#f2c96b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-12.5, -2); ctx.lineTo(12.5, -2); ctx.stroke();
  ctx.strokeStyle = '#6c3c4c'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(8, -32); ctx.quadraticCurveTo(16 + Math.sin(t * 3) * 2.5, -22, 13 + Math.sin(t * 3) * 3.5, -13); ctx.stroke();
  ctx.save(); ctx.translate(-14, -15); ctx.rotate(0.45);
  ctx.fillStyle = '#f2c96b'; ctx.fillRect(-2, -13, 4, 20);
  ctx.fillStyle = '#9ff5ff'; ctx.beginPath(); ctx.arc(0, -15, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#f6d5b2'; ctx.strokeStyle = '#8c6244'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, -35, 12.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#753f52'; ctx.beginPath(); ctx.arc(0, -38, 13.4, Math.PI * 0.95, Math.PI * 2.05); ctx.lineTo(12, -31); ctx.quadraticCurveTo(4, -39, -2, -34); ctx.quadraticCurveTo(-8, -39, -12, -31); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#f2c96b'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(0, -40, 11.5, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  drawEyes(ctx, 0, -34, 4.3, 2.2, t + 1.1, '#26344f');
  ctx.restore();
}

export function drawBully(ctx, x, y, t, variant = 0, moving = false, scale = 1) {
  const bob = moving ? Math.abs(Math.sin(t * 12)) * 4.5 : Math.sin(t * 3 + variant) * 1.4;
  drawShadow(ctx, x, y + 6 * scale, 14 * scale, 6 * scale, 0.35);
  if (tryDrawExternal(ctx, variant === 0 ? 'bulla_1' : 'bulla_2', x, y + 4 * scale, 42 * scale, 52 * scale, t, moving)) return;
  const robe = variant === 0 ? '#8c3b5b' : variant === 1 ? '#6e3b8c' : '#9c4c3f';
  ctx.save(); ctx.translate(x, y - bob); ctx.scale(scale, scale);
  ctx.fillStyle = robe; ctx.strokeStyle = '#331c28'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(-12, -22, 24, 23, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f2caa2'; ctx.beginPath(); ctx.arc(0, -34, 12.2, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#7a543c'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = variant === 0 ? '#3a2335' : variant === 1 ? '#b88b4a' : '#2e2b33'; ctx.beginPath(); ctx.arc(0, -38, 12.8, Math.PI, Math.PI * 2); ctx.lineTo(13, -31); ctx.lineTo(-13, -31); ctx.closePath(); ctx.fill();
  drawEyes(ctx, 0, -33, 4.1, 2, t + variant, '#2a1820', true);
  ctx.restore();
}

export function drawSpirit(ctx, species, x, y, t, opts = {}) {
  const scale = opts.scale || 1;
  const inShell = Boolean(opts.inShell);
  const stunned = Boolean(opts.stunned);
  const bob = stunned ? Math.sin(t * 22) * 1.5 : Math.sin(t * 4.2) * 3;
  const squash = stunned ? 1 : 1 + Math.sin(t * 4.2) * 0.06;
  const extKey = { scintilla: 'scintilla', muschietto: 'spirit_muschietto', fiammetto: 'spirit_fiammetto', golem_quarzo: 'spirit_golem', cervo_cristallo: 'boss_cervo' }[species];
  if (extKey && activeAssets && activeAssets.has(extKey)) {
    const sz = species === 'cervo_cristallo' ? 78 * scale : 52 * scale;
    drawShadow(ctx, x, y + 8 * scale, 20 * scale, 8 * scale, 0.35);
    if (tryDrawExternal(ctx, extKey, x, y + 4 * scale, sz, sz, t, true)) { if (stunned) drawStunStars(ctx, x, y - sz + 8, t); return; }
  }
  if (species === 'scintilla') {
    drawShadow(ctx, x, y + 6 * scale, 14 * scale, 6 * scale, 0.35);
    ctx.save(); ctx.translate(x, y - bob * 0.8); ctx.scale(scale, scale);
    const glow = ctx.createRadialGradient(-16, -12, 2, -16, -12, 26); glow.addColorStop(0, 'rgba(255,224,122,0.55)'); glow.addColorStop(1, 'rgba(255,143,63,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(-16, -12, 26, 0, Math.PI * 2); ctx.fill();
    const wag = Math.sin(t * 7) * 4;
    ctx.strokeStyle = '#ff8f3f'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-6, -4); ctx.quadraticCurveTo(-18, -8 + wag, -16, -18 + wag); ctx.stroke();
    ctx.fillStyle = '#ffe07a'; ctx.beginPath(); ctx.arc(-16, -18 + wag, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff8f3f'; ctx.strokeStyle = '#8c3b15'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(0, -6, 12 * squash, 9 / squash, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(6, -14, 9.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    [[-1, -21], [10, -22]].forEach(([ex, ey]) => { ctx.beginPath(); ctx.moveTo(ex - 4, ey + 6); ctx.lineTo(ex, ey - 5); ctx.lineTo(ex + 5, ey + 6); ctx.closePath(); ctx.fill(); ctx.stroke(); });
    ctx.fillStyle = '#fff2cf'; ctx.beginPath(); ctx.ellipse(9, -11, 5.5, 3.8, 0, 0, Math.PI * 2); ctx.fill();
    drawEyes(ctx, 8, -15, 3.2, 1.8, t, '#3a1f10'); ctx.restore(); return;
  }
  if (species === 'muschietto') {
    drawShadow(ctx, x, y + 7 * scale, 16 * scale, 7 * scale, 0.35);
    ctx.save(); ctx.translate(x, y - bob); ctx.scale(scale * squash, scale / squash);
    if (inShell) {
      ctx.fillStyle = '#53684a'; ctx.strokeStyle = '#2d3b27'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(0, -11, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#a4d97c'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(0, -11, 12, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    } else {
      ctx.fillStyle = '#58a85c'; ctx.strokeStyle = '#29572d'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, -11, 16, 13.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#c8efa0'; ctx.beginPath(); ctx.ellipse(0, -6, 9, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.translate(0, -24); ctx.rotate(Math.sin(t * 5.2) * 0.18);
      ctx.fillStyle = '#7ad46b'; ctx.strokeStyle = '#2d5c29'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(-6, -4, 7, 3.8, -0.55, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(6, -5, 7, 3.8, 0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
      drawEyes(ctx, 0, -13, 5.2, 2.5, t, '#1f331e', opts.angry);
    }
    if (stunned) drawStunStars(ctx, 0, -34, t); ctx.restore(); return;
  }
  if (species === 'fiammetto') {
    drawShadow(ctx, x, y + 7 * scale, 15 * scale, 6.5 * scale, 0.35);
    ctx.save(); ctx.translate(x, y - bob * 1.2); ctx.scale(scale, scale);
    const aura = ctx.createRadialGradient(0, -14, 4, 0, -14, 30); aura.addColorStop(0, 'rgba(255,209,102,0.55)'); aura.addColorStop(1, 'rgba(232,90,46,0)');
    ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(0, -14, 30, 0, Math.PI * 2); ctx.fill();
    const flick = Math.sin(t * 14) * 3.5;
    ctx.fillStyle = '#e85a2e'; ctx.strokeStyle = '#7d2110'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-14, -6); ctx.quadraticCurveTo(-18, -22, -6, -24 + flick * 0.4); ctx.quadraticCurveTo(0, -38 + flick, 8, -23 - flick * 0.3); ctx.quadraticCurveTo(18, -20, 14, -6); ctx.quadraticCurveTo(0, 6, -14, -6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.ellipse(0, -10, 9.5, 9, 0, 0, Math.PI * 2); ctx.fill();
    drawEyes(ctx, 0, -11, 4.8, 2.4, t + 0.6, '#40180d', opts.angry);
    if (stunned) drawStunStars(ctx, 0, -38, t); ctx.restore(); return;
  }
  if (species === 'golem_quarzo') {
    const heavyBob = stunned ? Math.sin(t * 20) * 1.4 : Math.sin(t * 2.1) * 2;
    drawShadow(ctx, x, y + 10 * scale, 26 * scale, 10 * scale, 0.35);
    ctx.save(); ctx.translate(x, y - heavyBob); ctx.scale(scale, scale);
    ctx.fillStyle = '#8ee3f5'; ctx.strokeStyle = '#336578'; ctx.lineWidth = 1.8;
    [[-16, -28, -0.38], [16, -27, 0.35], [0, -38, 0.02]].forEach(([cx, cy, ang]) => {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang); ctx.beginPath(); ctx.moveTo(-6, 8); ctx.lineTo(0, -13); ctx.lineTo(6, 8); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    });
    ctx.fillStyle = '#7b8fa1'; ctx.strokeStyle = '#34414f'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(-22, -4); ctx.lineTo(-26, -20); ctx.lineTo(-14, -34); ctx.lineTo(14, -34); ctx.lineTo(26, -20); ctx.lineTo(22, -4); ctx.lineTo(10, 4); ctx.lineTo(-10, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = opts.charging ? '#ffe07a' : '#8ee3f5'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-8, -10); ctx.lineTo(0, -2); ctx.lineTo(8, -10); ctx.moveTo(0, -14); ctx.lineTo(0, -2); ctx.stroke();
    ctx.fillStyle = opts.charging ? '#ffcb5b' : '#b7f5ff'; ctx.beginPath(); ctx.roundRect(-11, -24, 7, 4.5, 2); ctx.roundRect(4, -24, 7, 4.5, 2); ctx.fill();
    if (stunned) drawStunStars(ctx, 0, -52, t); ctx.restore(); return;
  }
  if (species === 'cervo_cristallo') {
    const floatBob = stunned ? Math.sin(t * 20) * 1.5 : Math.sin(t * 2.8) * 3.5;
    drawShadow(ctx, x, y + 12 * scale, 30 * scale, 11 * scale, 0.35);
    ctx.save(); ctx.translate(x, y - floatBob); ctx.scale(scale, scale);
    const aura = ctx.createRadialGradient(0, -24, 6, 0, -24, 48); aura.addColorStop(0, opts.charging ? 'rgba(255,110,199,0.65)' : 'rgba(138,79,255,0.45)'); aura.addColorStop(1, 'rgba(138,79,255,0)');
    ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(0, -24, 48, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#53407d'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    [-12, -4, 4, 12].forEach((lx, i) => { ctx.beginPath(); ctx.moveTo(lx, -8); ctx.lineTo(lx + Math.sin(t * 5 + i) * 3, 8); ctx.stroke(); });
    ctx.fillStyle = '#6f5aa8'; ctx.strokeStyle = '#2d1c4f'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(0, -14, 21, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-6, -22); ctx.lineTo(0, -40); ctx.lineTo(10, -22); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#9e8be0'; ctx.beginPath(); ctx.ellipse(4, -39, 10, 7.5, -0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = opts.charging ? '#ff8ae2' : '#8ee3f5'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(0, -44); ctx.lineTo(-14, -60); ctx.lineTo(-22, -55); ctx.moveTo(-9, -54); ctx.lineTo(-6, -67); ctx.moveTo(6, -45); ctx.lineTo(20, -61); ctx.lineTo(27, -54); ctx.moveTo(14, -54); ctx.lineTo(13, -68); ctx.stroke();
    ctx.fillStyle = opts.charging ? '#ffe07a' : '#d26bff'; ctx.beginPath(); ctx.arc(0, -14, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#b9f5ff'; ctx.beginPath(); ctx.arc(7, -40, 2.3, 0, Math.PI * 2); ctx.fill();
    if (stunned) drawStunStars(ctx, 0, -68, t); ctx.restore();
  }
}

function drawStunStars(ctx, x, y, t) {
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const a = t * 6 + (i * Math.PI * 2) / 3;
    ctx.fillStyle = '#ffe07a'; ctx.strokeStyle = '#9e6b14'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * 18, y + Math.sin(a) * 6, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

export function drawPortrait(canvas, portraitId, t = 0) {
  const ctx = canvas.getContext('2d'); const w = canvas.width; const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  const bg = ctx.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#f7eed4'); bg.addColorStop(1, '#dfd0ad');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  const extKey = { hero: 'portrait_player', lyra: 'portrait_lyra', bulla_1: 'portrait_bulla', bulla_2: 'portrait_bulla' }[portraitId];
  if (extKey && activeAssets && activeAssets.has(extKey)) { ctx.drawImage(activeAssets.get(extKey), 0, 0, w, h); return; }
  if (portraitId === 'hero') drawHero(ctx, w / 2, h - 6, t, false, 'down', false, 1.55);
  else if (portraitId === 'lyra') drawLyra(ctx, w / 2, h - 6, t, false, 1.55);
  else if (portraitId === 'bulla_1') drawBully(ctx, w / 2, h - 6, t, 0, false, 1.55);
  else if (portraitId === 'bulla_2') drawBully(ctx, w / 2, h - 6, t, 1, false, 1.55);
  else if (portraitId === 'scintilla') drawSpirit(ctx, 'scintilla', w / 2, h - 18, t, { scale: 1.9 });
  else if (portraitId === 'muschietto') drawSpirit(ctx, 'muschietto', w / 2, h - 14, t, { scale: 1.75 });
}