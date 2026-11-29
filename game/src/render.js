// Tumbleworks — everything the player sees, drawn on one canvas.
// render.js: sky, ground, river, structures, HUD. Original art, no assets.

import { FLAG, GROUND, SKYLINE_Y, VIEW } from './config.js';
import { MATERIAL } from './config.js';

const PALETTE = {
  skyTop: '#7ec8e3', skyMid: '#a8dcf0', skyLow: '#fde9c8',
  sun: '#ffd76a', cloud: '#ffffff',
  hillFar: '#8fbf7f', hillNear: '#6da35e',
  ground: '#8a6a45', groundTop: '#7cbf5a', dirt: '#6b4f30',
  water: '#3f9fd8', waterDeep: '#2b7cb3',
  skyline: '#e2574c', flag: '#e2574c',
};

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSky(ctx, time, rngDecor) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(0.55, PALETTE.skyMid);
  grad.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Sun with a soft halo.
  const sx = 1080;
  const sy = 110;
  const halo = ctx.createRadialGradient(sx, sy, 10, sx, sy, 120);
  halo.addColorStop(0, 'rgba(255, 215, 106, 0.85)');
  halo.addColorStop(1, 'rgba(255, 215, 106, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sx - 130, sy - 130, 260, 260);
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(sx, sy, 44, 0, Math.PI * 2);
  ctx.fill();

  // Drifting clouds.
  ctx.fillStyle = PALETTE.cloud;
  for (const c of rngDecor.clouds) {
    const cx = ((c.x + time * c.speed) % (VIEW.width + 320)) - 160;
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.ellipse(cx, c.y, 64, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, c.y + 6, 44, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 48, c.y + 8, 40, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Far hills.
  ctx.fillStyle = PALETTE.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, 620);
  ctx.quadraticCurveTo(220, 520, 460, 600);
  ctx.quadraticCurveTo(700, 668, 940, 592);
  ctx.quadraticCurveTo(1120, 540, 1280, 600);
  ctx.lineTo(1280, VIEW.height);
  ctx.lineTo(0, VIEW.height);
  ctx.closePath();
  ctx.fill();
}

function drawGround(ctx, time) {
  // Dirt body.
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, GROUND.bankY, GROUND.leftEnd, VIEW.height - GROUND.bankY);
  ctx.fillRect(GROUND.rightStart, GROUND.bankY, VIEW.width - GROUND.rightStart, VIEW.height - GROUND.bankY);
  ctx.fillRect(GROUND.leftEnd, GROUND.riverBedY, GROUND.rightStart - GROUND.leftEnd, VIEW.height - GROUND.riverBedY);
  // Grass tops.
  ctx.fillStyle = PALETTE.groundTop;
  ctx.fillRect(0, GROUND.bankY, GROUND.leftEnd, 12);
  ctx.fillRect(GROUND.rightStart, GROUND.bankY, VIEW.width - GROUND.rightStart, 12);
  // River water with a moving shimmer.
  const wgrad = ctx.createLinearGradient(0, GROUND.waterY, 0, GROUND.riverBedY);
  wgrad.addColorStop(0, PALETTE.water);
  wgrad.addColorStop(1, PALETTE.waterDeep);
  ctx.fillStyle = wgrad;
  ctx.fillRect(GROUND.leftEnd, GROUND.waterY, GROUND.rightStart - GROUND.leftEnd, GROUND.riverBedY - GROUND.waterY);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    const yy = GROUND.waterY + 8 + i * 12;
    const off = (time * (18 + i * 9)) % 120;
    ctx.beginPath();
    for (let x = GROUND.leftEnd + 6; x < GROUND.rightStart - 6; x += 24) {
      const y = yy + Math.sin((x + off) / 26) * 2.5;
      if (x === GROUND.leftEnd + 6) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  // River banks: little wooden posts + warning stripes.
  ctx.fillStyle = '#5d4126';
  for (const x of [GROUND.leftEnd - 14, GROUND.rightStart + 6]) {
    ctx.fillRect(x, GROUND.bankY - 26, 8, 26);
  }
  // Sky line for the Tower challenge.
  ctx.save();
  ctx.strokeStyle = PALETTE.skyline;
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, SKYLINE_Y);
  ctx.lineTo(VIEW.width, SKYLINE_Y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = PALETTE.skyline;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('SKY LINE — build above this to finish Tower', 14, SKYLINE_Y - 8);
  ctx.restore();
  // Flag on the right bank.
  const fx = FLAG.x;
  const fy = FLAG.y;
  ctx.strokeStyle = '#5d4126';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(fx, fy);
  ctx.lineTo(fx, fy - 96);
  ctx.stroke();
  const wave = Math.sin(time * 5) * 4;
  ctx.fillStyle = PALETTE.flag;
  ctx.beginPath();
  ctx.moveTo(fx, fy - 96);
  ctx.quadraticCurveTo(fx + 26, fy - 92 + wave, fx + 48, fy - 84);
  ctx.lineTo(fx, fy - 66);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillText('FLAG', fx - 6, fy - 104);
}

function drawSticks(ctx, world) {
  for (const s of world.sticks) {
    if (s.dead) continue;
    const mat = MATERIAL[s.type] ?? MATERIAL.wood;
    const { a, b } = s;
    ctx.strokeStyle = mat.color;
    ctx.lineWidth = mat.width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    if (s.type === 'wood') {
      ctx.strokeStyle = mat.dark;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    // Joints.
    ctx.fillStyle = mat.dark;
    ctx.beginPath();
    ctx.arc(a.x, a.y, 3.4, 0, Math.PI * 2);
    ctx.arc(b.x, b.y, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles(ctx, world, time) {
  for (const p of world.particles) {
    if (p.dead) continue;
    if (p.kind === 'wheel') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = '#23272f';
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4a5568';
      ctx.beginPath();
      ctx.arc(0, 0, p.radius - 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d7dee8';
      ctx.lineWidth = 4;
      for (let i = 0; i < 3; i += 1) {
        const a = (i * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * (p.radius - 4), Math.sin(a) * (p.radius - 4));
        ctx.stroke();
      }
      ctx.fillStyle = '#f2c14e';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (p.kind === 'balloon') {
      const bob = Math.sin(time * 2 + p.id) * 3;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + bob, p.radius, p.radius * 1.12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.ellipse(p.x - 6, p.y - 7 + bob, 5, 8, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8f7d33';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y + p.radius + bob);
      ctx.lineTo(p.x, p.y + p.radius + 14 + bob);
      ctx.stroke();
    } else if (p.kind === 'rocket') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.thrustDir + Math.PI / 2);
      if (p.thrust > 0) {
        const fl = 16 + Math.random() * 14;
        const fgrad = ctx.createLinearGradient(0, 10, 0, 10 + fl);
        fgrad.addColorStop(0, '#ffd76a');
        fgrad.addColorStop(1, 'rgba(226, 87, 76, 0)');
        ctx.fillStyle = fgrad;
        ctx.beginPath();
        ctx.moveTo(-6, 10);
        ctx.lineTo(0, 10 + fl);
        ctx.lineTo(6, 10);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#e8edf2';
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.quadraticCurveTo(8, -4, 7, 8);
      ctx.lineTo(-7, 8);
      ctx.quadraticCurveTo(-8, -4, 0, -14);
      ctx.fill();
      ctx.fillStyle = '#e2574c';
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(5, -4);
      ctx.lineTo(-5, -4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#2e3440';
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (p.kind === 'ball') {
      const g = ctx.createRadialGradient(p.x - 5, p.y - 6, 2, p.x, p.y, p.radius);
      g.addColorStop(0, '#c3ccd8');
      g.addColorStop(1, '#5d6b7a');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'anchor') {
      ctx.fillStyle = '#f2c14e';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7d5426';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + 3, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawWind(ctx, world) {
  if (Math.abs(world.wind) < 0.05) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  const dir = Math.sign(world.wind);
  for (let i = 0; i < 5; i += 1) {
    const y = 120 + i * 110;
    const x0 = ((world.time * 260 * dir + i * 260) % 1400 + 1400) % 1400 - 60;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.lineTo(x0 + 60 * dir, y);
    ctx.moveTo(x0 + 44 * dir, y - 8);
    ctx.lineTo(x0 + 60 * dir, y);
    ctx.lineTo(x0 + 44 * dir, y + 8);
    ctx.stroke();
  }
  ctx.restore();
}

/** The placement ghost: what the current tool would put down. */
export function drawGhost(ctx, tool, from, to, angleDeg, valid) {
  if (!from) return;
  ctx.save();
  ctx.globalAlpha = valid ? 0.75 : 0.35;
  ctx.strokeStyle = valid ? '#2f9e44' : '#e2574c';
  ctx.fillStyle = valid ? '#2f9e44' : '#e2574c';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  if (tool === 1 || tool === 8) {
    if (to) {
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(from.x, from.y, 7, 0, Math.PI * 2);
    ctx.stroke();
  } else if (tool === 3) {
    ctx.beginPath();
    ctx.arc(from.x, from.y, 22, 0, Math.PI * 2);
    ctx.stroke();
  } else if (tool === 6) {
    ctx.beginPath();
    ctx.arc(from.x, from.y, 17, 0, Math.PI * 2);
    ctx.stroke();
  } else if (tool === 9) {
    ctx.beginPath();
    ctx.arc(from.x, from.y, 34, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.save();
    ctx.translate(from.x, from.y);
    ctx.rotate((angleDeg * Math.PI) / 180);
    ctx.strokeRect(-22, -22, 44, 44);
    ctx.restore();
  }
  ctx.restore();
}

/** HUD: title, challenge chips with progress bars, part count, hints. */
export function drawHud(ctx, challenges, counts, toolName) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 28, 38, 0.82)';
  roundRect(ctx, 12, 12, 430, 96, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Tumbleworks', 26, 40);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#c9d6e2';
  ctx.fillText('2D verlet physics sandbox — build, break, drive', 26, 60);
  ctx.fillStyle = '#f2c14e';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(`Tool: ${toolName}   Parts: ${counts.parts}   Beams: ${counts.sticks}`, 26, 82);

  // Challenge chips, top right.
  const names = [['Tower', challenges.tower], ['Bridge', challenges.bridge], ['Rover', challenges.rover]];
  let x = VIEW.width - 12 - names.length * 168;
  for (const [name, st] of names) {
    ctx.fillStyle = st.done ? 'rgba(47, 158, 68, 0.92)' : 'rgba(20, 28, 38, 0.82)';
    roundRect(ctx, x, 12, 160, 52, 10);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(`${st.done ? '✓ ' : ''}${name}`, x + 12, 32);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    roundRect(ctx, x + 12, 42, 136, 8, 4);
    ctx.fill();
    ctx.fillStyle = st.done ? '#b6f0c0' : '#f2c14e';
    roundRect(ctx, x + 12, 42, 136 * Math.max(0.03, st.progress), 8, 4);
    ctx.fill();
    x += 168;
  }
  // Bottom hint line.
  ctx.fillStyle = 'rgba(20, 28, 38, 0.72)';
  roundRect(ctx, 12, VIEW.height - 34, 760, 22, 8);
  ctx.fill();
  ctx.fillStyle = '#e8eef4';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('1–9 tools · R rotate · A/D drive · F rocket · Q quake · W wind · C clear', 22, VIEW.height - 19);
  ctx.restore();
}

/** One full frame. `ui` carries the ghost / selection state for interactive play. */
export function render(ctx, world, time, decor, challenges, counts, ui = {}) {
  drawSky(ctx, time, decor);
  drawGround(ctx, time);
  drawSticks(ctx, world);
  drawParticles(ctx, world, time);
  drawWind(ctx, world);
  if (ui.ghost) drawGhost(ctx, ui.tool, ui.ghost.from, ui.ghost.to, ui.angleDeg ?? 0, ui.ghost.valid !== false);
  drawHud(ctx, challenges, counts, ui.toolName ?? '');
}
