(function (global) {
  'use strict';

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function easeOutCubic(t) {
    const x = clamp(t, 0, 1);
    return 1 - Math.pow(1 - x, 3);
  }

  function easeInOutCubic(t) {
    const x = clamp(t, 0, 1);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function easeOutBack(t) {
    const x = clamp(t, 0, 1);
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  // Deterministic pseudo-random helper for export-consistent chalk dust / particles
  function hash01(n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  /**
   * 2-bone analytical Inverse Kinematics solver.
   * Keeps elbows & arms naturally bent without stretching!
   */
  function solveIK2Bone(shoulder, target, len1, len2, bendDir = 1) {
    const dx = target[0] - shoulder[0];
    const dy = target[1] - shoulder[1];
    const rawDist = Math.hypot(dx, dy) || 0.001;
    const maxReach = (len1 + len2) * 0.992;
    const minReach = Math.abs(len1 - len2) + 2;
    const d = clamp(rawDist, minReach, maxReach);
    const scale = d / rawDist;
    const tx = shoulder[0] + dx * scale;
    const ty = shoulder[1] + dy * scale;

    const cosA = clamp((len1 * len1 + d * d - len2 * len2) / (2 * len1 * d), -1, 1);
    const angleA = Math.acos(cosA);
    const baseAngle = Math.atan2(ty - shoulder[1], tx - shoulder[0]);
    const elbowAngle = baseAngle + bendDir * angleA;

    return {
      elbow: [shoulder[0] + Math.cos(elbowAngle) * len1, shoulder[1] + Math.sin(elbowAngle) * len1],
      wrist: [tx, ty],
    };
  }

  /**
   * Compute live speech level [0..1] from real uploaded voiceover RMS envelope
   * OR realistic syllable-cadence from scene narration text.
   */
  function computeSpeechLevel(project, scene, localTime, globalTime, duration) {
    if (project?.talkMode === 'off') {
      return { level: 0, isTalking: false, vowelPhase: 0 };
    }

    const env = Array.isArray(project?.lipSyncEnvelope) ? project.lipSyncEnvelope : null;
    if (env && env.length > 4) {
      const rate = Number(project.lipSyncHz) || 30;
      const fIdx = globalTime * rate;
      const i0 = Math.floor(fIdx);
      const i1 = Math.min(env.length - 1, i0 + 1);
      if (i0 >= 0 && i0 < env.length) {
        const frac = fIdx - i0;
        const v0 = Number(env[i0]) / 100;
        const v1 = Number(env[i1]) / 100;
        const raw = v0 + (v1 - v0) * frac;
        const level = clamp((raw - 0.05) * 1.38, 0, 1);
        return {
          level,
          isTalking: level > 0.08,
          vowelPhase: Math.sin(globalTime * 19.5) * 0.5 + 0.5,
        };
      }
    }

    // Fallback: natural syllable cadence derived from narration text
    const text = String(scene?.narration || scene?.title || '').replace(/[\[\]]/g, '').trim();
    if (!text) return { level: 0, isTalking: false, vowelPhase: 0 };
    const startPad = 0.14;
    const endPad = Math.min(0.32, duration * 0.1);
    if (localTime < startPad || localTime > duration - endPad) {
      return { level: 0, isTalking: false, vowelPhase: 0 };
    }

    const words = text.split(/\s+/).filter(Boolean);
    const speakDur = Math.max(0.4, duration - startPad - endPad);
    const p = (localTime - startPad) / speakDur;
    const wi = Math.min(words.length - 1, Math.floor(p * words.length));
    const word = words[wi] || '';
    const wLocal = (p * words.length) - wi;

    // Brief breath pause after punctuation
    const hasPause = /[.,!?;:—]$/.test(word) && wLocal > 0.72;
    const interWordGap = wLocal > 0.9 || wLocal < 0.06;
    if (hasPause || interWordGap) {
      return { level: 0.03, isTalking: false, vowelPhase: 0.2 };
    }

    const sylCount = Math.max(1, (word.match(/[аеёиоуыэюяaeiouy]/gi) || []).length);
    const wave = Math.abs(Math.sin(wLocal * Math.PI * sylCount));
    const emph = 0.65 + 0.35 * Math.sin(globalTime * 4.3 + wi);
    const level = clamp(0.18 + wave * 0.78 * emph, 0, 1);

    return {
      level,
      isTalking: level > 0.12,
      vowelPhase: Math.sin(globalTime * 16.0 + wi * 1.4) * 0.5 + 0.5,
    };
  }

  /* ================================================================
     CHALKBOARD HAND-DRAWN SKETCHES
     ================================================================ */

  function lerpPoints(pts, stepsPerSeg = 6) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[i + 1];
      for (let s = 0; s < stepsPerSeg; s++) {
        const t = s / stepsPerSeg;
        out.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]);
      }
    }
    if (pts.length) out.push(pts[pts.length - 1]);
    return out;
  }

  function arcPoints(cx, cy, rx, ry, a0, a1, steps = 28) {
    const out = [];
    for (let i = 0; i <= steps; i++) {
      const a = a0 + ((a1 - a0) * i) / steps;
      out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
    return out;
  }

  function getNormalizedSketch(sketchId) {
    switch (sketchId) {
      case 'bulb':
        return [
          { color: 'accent', w: 6, points: arcPoints(0.5, 0.38, 0.145, 0.185, Math.PI * 0.72, Math.PI * 2.28, 30) },
          { color: 'main', w: 5, points: [[0.41, 0.54], [0.43, 0.65], [0.57, 0.65], [0.59, 0.54]] },
          { color: 'main', w: 5, points: [[0.43, 0.71], [0.57, 0.71]] },
          { color: 'main', w: 5, points: [[0.46, 0.77], [0.54, 0.77]] },
          // Filament
          { color: 'accent', w: 4, points: [[0.47, 0.60], [0.47, 0.44], [0.50, 0.40], [0.53, 0.44], [0.53, 0.60]] },
          // Idea rays
          { color: 'accent', w: 4.5, points: [[0.50, 0.10], [0.50, 0.16]] },
          { color: 'accent', w: 4.5, points: [[0.29, 0.22], [0.34, 0.27]] },
          { color: 'accent', w: 4.5, points: [[0.71, 0.22], [0.66, 0.27]] },
          { color: 'accent', w: 4.5, points: [[0.23, 0.41], [0.30, 0.41]] },
          { color: 'accent', w: 4.5, points: [[0.77, 0.41], [0.70, 0.41]] },
        ];
      case 'rocket':
        return [
          { color: 'main', w: 6, points: [[0.42, 0.62], [0.42, 0.34], [0.50, 0.14], [0.58, 0.34], [0.58, 0.62], [0.42, 0.62]] },
          { color: 'accent', w: 5, points: [[0.42, 0.50], [0.32, 0.64], [0.42, 0.62]] },
          { color: 'accent', w: 5, points: [[0.58, 0.50], [0.68, 0.64], [0.58, 0.62]] },
          { color: 'accent', w: 4.5, points: arcPoints(0.50, 0.38, 0.045, 0.055, 0, Math.PI * 2, 20) },
          // Exhaust flame
          { color: 'accent', w: 5, points: [[0.45, 0.65], [0.48, 0.80], [0.50, 0.72], [0.52, 0.83], [0.55, 0.65]] },
        ];
      case 'steps':
        return [
          { color: 'main', w: 6, points: [[0.14, 0.76], [0.34, 0.76], [0.34, 0.56], [0.54, 0.56], [0.54, 0.36], [0.76, 0.36]] },
          // Flag pole & flag
          { color: 'accent', w: 5, points: [[0.70, 0.36], [0.70, 0.13]] },
          { color: 'accent', w: 5, points: [[0.70, 0.14], [0.85, 0.19], [0.70, 0.25]] },
          // Rising dashed arc
          { color: 'accent', w: 4.5, points: [[0.18, 0.58], [0.30, 0.44], [0.48, 0.31], [0.64, 0.22]] },
        ];
      case 'target':
        return [
          { color: 'main', w: 5.5, points: arcPoints(0.47, 0.50, 0.21, 0.27, 0, Math.PI * 2, 30) },
          { color: 'main', w: 4.5, points: arcPoints(0.47, 0.50, 0.13, 0.17, 0, Math.PI * 2, 26) },
          { color: 'accent', w: 5.5, points: arcPoints(0.47, 0.50, 0.055, 0.072, 0, Math.PI * 2, 20) },
          // Arrow hitting center
          { color: 'accent', w: 6, points: [[0.82, 0.20], [0.49, 0.48]] },
          { color: 'accent', w: 5, points: [[0.72, 0.19], [0.82, 0.20], [0.80, 0.30]] },
          { color: 'accent', w: 4.5, points: [[0.56, 0.48], [0.49, 0.48], [0.51, 0.40]] },
        ];
      case 'flow':
        return [
          { color: 'main', w: 5, points: [[0.09, 0.38], [0.30, 0.38], [0.30, 0.62], [0.09, 0.62], [0.09, 0.38]] },
          { color: 'accent', w: 5, points: [[0.32, 0.50], [0.38, 0.50], [0.35, 0.44], [0.38, 0.50], [0.35, 0.56]] },
          { color: 'main', w: 5, points: [[0.40, 0.38], [0.60, 0.38], [0.60, 0.62], [0.40, 0.62], [0.40, 0.38]] },
          { color: 'accent', w: 5, points: [[0.62, 0.50], [0.68, 0.50], [0.65, 0.44], [0.68, 0.50], [0.65, 0.56]] },
          { color: 'accent', w: 6, points: [[0.70, 0.34], [0.92, 0.34], [0.92, 0.66], [0.70, 0.66], [0.70, 0.34]] },
          // Checkmark inside final box
          { color: 'accent', w: 6, points: [[0.75, 0.51], [0.80, 0.58], [0.88, 0.43]] },
        ];
      case 'heart': {
        const pts = [];
        for (let i = 0; i <= 34; i++) {
          const t = (i / 34) * Math.PI * 2;
          const hx = 16 * Math.pow(Math.sin(t), 3);
          const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
          pts.push([0.5 + hx * 0.014, 0.52 + hy * 0.018]);
        }
        return [
          { color: 'accent', w: 6.5, points: pts },
          { color: 'main', w: 4, points: [[0.20, 0.28], [0.25, 0.33]] },
          { color: 'main', w: 4, points: [[0.80, 0.28], [0.75, 0.33]] },
          { color: 'main', w: 4, points: [[0.50, 0.14], [0.50, 0.20]] },
        ];
      }
      case 'custom':
        return [
          { color: 'accent', w: 6, points: [[0.14, 0.66], [0.35, 0.64], [0.62, 0.67], [0.86, 0.63]] },
          { color: 'accent', w: 4.5, points: [[0.18, 0.72], [0.46, 0.70], [0.78, 0.72]] },
          { color: 'main', w: 4.5, points: arcPoints(0.5, 0.43, 0.36, 0.20, 0.1, Math.PI * 2.08, 36) },
        ];
      case 'growth':
      default:
        return [
          // Axes
          { color: 'main', w: 5, points: [[0.14, 0.18], [0.14, 0.76], [0.88, 0.76]] },
          // Rising chalk line
          { color: 'accent', w: 7, points: [[0.18, 0.69], [0.32, 0.64], [0.46, 0.55], [0.60, 0.42], [0.73, 0.27], [0.82, 0.19]] },
          // Arrow head
          { color: 'accent', w: 6.5, points: [[0.73, 0.20], [0.82, 0.19], [0.81, 0.30]] },
          // Highlight circle around peak
          { color: 'accent', w: 4, points: arcPoints(0.81, 0.21, 0.085, 0.105, 0, Math.PI * 2.05, 22) },
        ];
    }
  }

  function strokeChalkPath(ctx, pts, color, width) {
    if (!pts || pts.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // Soft powdery outer halo
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = width + 4;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();

    // Main chalk body
    ctx.globalAlpha = 0.94;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      const jx = (hash01(i * 3.1) - 0.5) * 1.4;
      const jy = (hash01(i * 5.7) - 0.5) * 1.4;
      ctx.lineTo(pts[i][0] + jx, pts[i][1] + jy);
    }
    ctx.stroke();
    ctx.restore();
  }

  function sampleSketch(paths, boardBox, drawProgress, mainColor, accentColor) {
    const absPaths = paths.map((p) => ({
      color: p.color === 'accent' ? accentColor : mainColor,
      w: p.w,
      pts: lerpPoints(
        p.points.map(([nx, ny]) => [boardBox.x + nx * boardBox.w, boardBox.y + ny * boardBox.h]),
        5
      ),
    }));

    let totalSegs = 0;
    absPaths.forEach((p) => (totalSegs += Math.max(0, p.pts.length - 1)));
    const targetSeg = clamp(drawProgress, 0, 1) * totalSegs;

    let acc = 0;
    let tipX = null;
    let tipY = null;
    let activeColor = mainColor;
    const partial = [];

    for (const p of absPaths) {
      const segs = Math.max(0, p.pts.length - 1);
      if (acc >= targetSeg) break;
      if (acc + segs <= targetSeg) {
        partial.push(p);
        tipX = p.pts[p.pts.length - 1][0];
        tipY = p.pts[p.pts.length - 1][1];
        activeColor = p.color;
      } else {
        const rem = targetSeg - acc;
        const idx = Math.floor(rem);
        const frac = rem - idx;
        const cutPts = p.pts.slice(0, idx + 1);
        const a = p.pts[idx];
        const b = p.pts[Math.min(p.pts.length - 1, idx + 1)];
        tipX = a[0] + (b[0] - a[0]) * frac;
        tipY = a[1] + (b[1] - a[1]) * frac;
        cutPts.push([tipX, tipY]);
        partial.push({ ...p, pts: cutPts });
        activeColor = p.color;
      }
      acc += segs;
    }

    return {
      drawnPaths: partial,
      tipX,
      tipY,
      activeColor,
      isDrawing: drawProgress > 0.01 && drawProgress < 0.995,
    };
  }

  function drawChalkDust(ctx, tipX, tipY, localTime, color, count = 9) {
    if (tipX == null || tipY == null) return;
    ctx.save();
    for (let i = 0; i < count; i++) {
      const phase = (localTime * 4.5 + i * 0.27) % 1;
      const vx = (hash01(Math.floor(localTime * 12) + i * 7.3) - 0.5) * 46;
      const vy = 10 + hash01(Math.floor(localTime * 12) + i * 11.1) * 44;
      const px = tipX + vx * phase;
      const py = tipY + vy * phase;
      const r = (1 - phase) * (2.5 + (i % 3) * 1.4);
      ctx.globalAlpha = (1 - phase) * 0.65;
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : color;
      ctx.beginPath();
      ctx.arc(px, py, Math.max(0.5, r), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Draws a textured dark slate chalkboard with animated progressive chalk sketch!
   * Returns chalk tip canvas coordinates so the stickman physically draws it.
   */
  function drawChalkboardBlock(ctx, box, scene, localTime, duration, theme, u, drawRichText, fontDisplay, fontMono) {
    const { x, y, w, h } = box;
    const d = scene.data || {};
    const mainChalk = d.chalkColor || '#f8fafc';
    const accentChalk = d.accentChalk || (theme.isLight ? '#6ee7b7' : theme.accent);
    const frameW = Math.max(12, Math.round(u * 0.018));
    const rad = Math.round(u * 0.028);

    // Outer wooden chalkboard frame
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.48)';
    ctx.shadowBlur = 42;
    ctx.shadowOffsetY = 16;
    const frameGrad = ctx.createLinearGradient(x, y, x + w, y + h);
    frameGrad.addColorStop(0, '#6d4c3d');
    frameGrad.addColorStop(0.5, '#52382c');
    frameGrad.addColorStop(1, '#3d2920');
    ctx.fillStyle = frameGrad;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, rad);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Inner slate surface
    const sx = x + frameW;
    const sy = y + frameW;
    const sw = w - frameW * 2;
    const sh = h - frameW * 2 - Math.round(frameW * 0.6);

    const slate = ctx.createRadialGradient(sx + sw * 0.5, sy + sh * 0.45, 20, sx + sw * 0.5, sy + sh * 0.5, Math.max(sw, sh) * 0.72);
    slate.addColorStop(0, '#1e352f');
    slate.addColorStop(1, '#11211d');
    ctx.fillStyle = slate;
    ctx.beginPath();
    ctx.roundRect(sx, sy, sw, sh, Math.max(6, rad - 8));
    ctx.fill();

    // Faint wiped-chalk smudges for real texture
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(sx, sy, sw, sh, Math.max(6, rad - 8));
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,0.025)';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.ellipse(sx + sw * (0.18 + i * 0.14), sy + sh * (0.3 + (i % 3) * 0.22), sw * 0.22, sh * 0.12, 0.2 * i, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Chalk ledge & spare chalk sticks + eraser
    const ledgeY = sy + sh;
    ctx.fillStyle = '#472f24';
    ctx.beginPath();
    ctx.roundRect(x - 6, ledgeY, w + 12, Math.round(frameW * 1.15), 6);
    ctx.fill();
    // Spare chalks
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(sx + 28, ledgeY - 8, 34, 8);
    ctx.fillStyle = accentChalk;
    ctx.fillRect(sx + 70, ledgeY - 8, 28, 8);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(sx + 106, ledgeY - 8, 24, 8);
    // Felt eraser
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(sx + sw - 92, ledgeY - 14, 58, 10);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(sx + sw - 92, ledgeY - 5, 58, 5);
    ctx.restore();

    // Chalk header text inside board
    const pad = Math.round(Math.min(sw, sh) * 0.065);
    let cy = sy + pad;
    ctx.save();
    if (scene.pill) {
      ctx.font = `700 ${Math.round(u * 0.02)}px ${fontMono}`;
      ctx.fillStyle = accentChalk;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`• ${scene.pill}`, sx + pad, cy);
      cy += Math.round(u * 0.032);
    }
    const tFs = Math.round(Math.min(sw * 0.056, u * 0.04));
    ctx.font = `800 ${tFs}px ${fontDisplay}`;
    ctx.fillStyle = mainChalk;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const cleanTitle = String(scene.title || '').replace(/[\[\]]/g, '');
    const titleMaxW = d.highlightText && (d.sketch || 'growth') !== 'custom' ? sw - pad * 2 - Math.round(u * 0.21) : sw - pad * 2;
    ctx.fillText(cleanTitle, sx + pad, cy, Math.max(120, titleMaxW));
    cy += Math.round(tFs * 1.38);
    ctx.restore();

    // Sketch area inside chalkboard
    const noteSpace = d.note || d.highlightText ? Math.round(u * 0.068) : 10;
    const drawBox = {
      x: sx + pad,
      y: cy,
      w: sw - pad * 2,
      h: Math.max(100, sy + sh - cy - noteSpace - pad * 0.5),
    };

    const drawStart = 0.25;
    const drawDur = Math.max(1.2, Math.min(2.6, duration * 0.58));
    const drawProgress = clamp((localTime - drawStart) / drawDur, 0, 1);

    const sketchPaths = getNormalizedSketch(d.sketch || 'growth');
    const sample = sampleSketch(sketchPaths, drawBox, drawProgress, mainChalk, accentChalk);

    sample.drawnPaths.forEach((p) => strokeChalkPath(ctx, p.pts, p.color, p.w));

    // If custom sketch, draw the note right in the middle circle
    if ((d.sketch || 'growth') === 'custom' && d.note && drawProgress > 0.2) {
      ctx.save();
      ctx.globalAlpha = easeOutCubic((drawProgress - 0.2) / 0.4);
      ctx.font = `800 ${Math.round(Math.min(drawBox.w * 0.07, u * 0.042))}px ${fontDisplay}`;
      ctx.fillStyle = mainChalk;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(d.note, drawBox.x + drawBox.w / 2, drawBox.y + drawBox.h * 0.44, drawBox.w * 0.65);
      ctx.restore();
    }

    // Highlight stat & note fading in after/during sketch
    if (d.highlightText && (d.sketch || 'growth') !== 'custom' && drawProgress > 0.65) {
      const pop = easeOutBack((drawProgress - 0.65) / 0.35);
      ctx.save();
      ctx.globalAlpha = clamp(pop, 0, 1);
      ctx.font = `900 ${Math.round(u * 0.048)}px ${fontDisplay}`;
      ctx.fillStyle = accentChalk;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText(d.highlightText, sx + sw - pad, sy + pad + 2);
      ctx.restore();
    }

    if (d.note && (d.sketch || 'growth') !== 'custom' && drawProgress > 0.45) {
      const alpha = easeOutCubic((drawProgress - 0.45) / 0.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = `700 ${Math.round(u * 0.025)}px ${fontDisplay}`;
      ctx.fillStyle = mainChalk;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(d.note, sx + sw / 2, sy + sh - pad * 0.65, sw - pad * 2);
      ctx.restore();
    }

    if (sample.isDrawing) {
      drawChalkDust(ctx, sample.tipX, sample.tipY, localTime, sample.activeColor, 10);
    }

    return {
      tipCanvasX: sample.tipX,
      tipCanvasY: sample.tipY,
      isDrawing: sample.isDrawing,
      drawProgress,
      activeColor: sample.activeColor,
    };
  }

  /* ================================================================
     LIVE ARTICULATED STICKMAN RENDERER (WITH LIP-SYNC & PROPS)
     ================================================================ */

  function strokeLimb(ctx, points, width, color, outlineColor) {
    if (outlineColor) {
      ctx.save();
      ctx.strokeStyle = outlineColor;
      ctx.lineWidth = width + 3.5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(points[0][0], points[0][1]);
      for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
      ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.stroke();
    ctx.restore();
  }

  function drawAnimatedFace(ctx, cfg, hx, hy, hr, speechInfo, globalTime, action) {
    const eyeY = hy - hr * 0.14;
    const eyeOffX = hr * 0.34;
    const expr = cfg.expression || 'smile';
    const pupilCol = '#0f172a';

    // Auto blinking every ~3.2s
    const blinkCycle = (globalTime + 0.7) % 3.2;
    const isBlinking = blinkCycle > 3.06;

    ctx.save();
    if (isBlinking) {
      ctx.strokeStyle = pupilCol;
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      [-eyeOffX, eyeOffX].forEach((ox) => {
        ctx.beginPath();
        ctx.moveTo(hx + ox - 7, eyeY);
        ctx.lineTo(hx + ox + 7, eyeY);
        ctx.stroke();
      });
    } else if (expr === 'wink') {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = 'rgba(15,23,42,0.45)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(hx - eyeOffX, eyeY, 8.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pupilCol;
      ctx.beginPath();
      ctx.arc(hx - eyeOffX, eyeY, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = cfg.accentColor;
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hx + eyeOffX - 7, eyeY);
      ctx.quadraticCurveTo(hx + eyeOffX, eyeY - 6, hx + eyeOffX + 7, eyeY);
      ctx.stroke();
    } else if (expr === 'happy' || action === 'celebrate') {
      ctx.strokeStyle = pupilCol;
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      [-eyeOffX, eyeOffX].forEach((ox) => {
        ctx.beginPath();
        ctx.arc(hx + ox, eyeY + 3, 7, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      });
    } else {
      const lookX = action === 'chalk' ? 2.2 : action === 'pointer' ? Math.sin(globalTime * 1.4) * 2 : Math.sin(globalTime * 1.1) * 1.4;
      const lookY = action === 'chalk' ? -2.8 : action === 'pointer' ? -2.0 : 0;
      [-eyeOffX, eyeOffX].forEach((ox) => {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = 'rgba(15,23,42,0.45)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(hx + ox, eyeY, expr === 'surprised' ? 9.5 : 8.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = pupilCol;
        ctx.beginPath();
        ctx.arc(hx + ox + lookX, eyeY + lookY, expr === 'surprised' ? 3.8 : 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(hx + ox + lookX - 1.5, eyeY + lookY - 1.8, 1.8, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Expressive eyebrows on loud words or focused/think mood
    const browLift = speechInfo.level * 4;
    if (expr === 'focused' || action === 'think' || speechInfo.level > 0.55) {
      ctx.strokeStyle = cfg.accentColor;
      ctx.lineWidth = 3.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (action === 'think') {
        ctx.moveTo(hx - eyeOffX - 7, eyeY - 12);
        ctx.lineTo(hx - eyeOffX + 6, eyeY - 12);
        ctx.moveTo(hx + eyeOffX - 6, eyeY - 15);
        ctx.quadraticCurveTo(hx + eyeOffX, eyeY - 19, hx + eyeOffX + 7, eyeY - 14);
      } else if (expr === 'focused') {
        ctx.moveTo(hx - eyeOffX - 8, eyeY - 12 - browLift * 0.4);
        ctx.lineTo(hx - eyeOffX + 7, eyeY - 7);
        ctx.moveTo(hx + eyeOffX + 8, eyeY - 12 - browLift * 0.4);
        ctx.lineTo(hx + eyeOffX - 7, eyeY - 7);
      } else {
        ctx.moveTo(hx - eyeOffX - 6, eyeY - 13 - browLift);
        ctx.lineTo(hx - eyeOffX + 6, eyeY - 14 - browLift);
        ctx.moveTo(hx + eyeOffX - 6, eyeY - 14 - browLift);
        ctx.lineTo(hx + eyeOffX + 6, eyeY - 13 - browLift);
      }
      ctx.stroke();
    }

    // LIVE LIP-SYNC MOUTH!
    const my = hy + hr * 0.36;
    const talkLvl = speechInfo.level || 0;
    ctx.strokeStyle = cfg.accentColor;
    ctx.fillStyle = cfg.accentColor;
    ctx.lineCap = 'round';

    if (talkLvl > 0.08) {
      // Smooth talking mouth shape driven by real voiceover amplitude & vowel cadence!
      const openH = 4 + talkLvl * 14 * (0.65 + 0.35 * speechInfo.vowelPhase);
      const openW = 10 + (1 - speechInfo.vowelPhase * 0.42) * 11 * (0.5 + talkLvl * 0.5);

      ctx.save();
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = cfg.accentColor;
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.ellipse(hx, my, openW, openH, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tiny bright tongue on wide open vowels
      if (openH > 8) {
        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.ellipse(hx, my + openH * 0.42, openW * 0.52, openH * 0.35, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else {
      ctx.lineWidth = 6;
      if (expr === 'smile' || expr === 'happy' || expr === 'wink') {
        ctx.beginPath();
        ctx.arc(hx, my - 8, expr === 'happy' ? 15 : 13, Math.PI * 0.2, Math.PI * 0.8);
        ctx.stroke();
      } else if (expr === 'surprised') {
        ctx.beginPath();
        ctx.ellipse(hx, my, 8, 10, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (expr === 'smirk') {
        ctx.beginPath();
        ctx.moveTo(hx - 12, my + 2);
        ctx.quadraticCurveTo(hx + 2, my + 4, hx + 14, my - 5);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(hx - 13, my);
        ctx.lineTo(hx + 13, my);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawAccessoryLite(ctx, cfg, hx, hy, hr, shoulderY) {
    const acc = cfg.accessory || 'none';
    if (acc === 'none') return;
    ctx.save();
    if (acc === 'glasses' || acc === 'sunglasses') {
      const eyeY = hy - hr * 0.14;
      ctx.strokeStyle = cfg.accentColor;
      ctx.lineWidth = 4.2;
      ctx.fillStyle = acc === 'sunglasses' ? 'rgba(15, 23, 42, 0.9)' : 'rgba(255,255,255,0.12)';
      [-17, 17].forEach((ox) => {
        ctx.beginPath();
        ctx.roundRect(hx + ox - 12, eyeY - 9, 24, 17, 5);
        ctx.fill();
        ctx.stroke();
      });
      ctx.beginPath();
      ctx.moveTo(hx - 5, eyeY - 1);
      ctx.lineTo(hx + 5, eyeY - 1);
      ctx.stroke();
    } else if (acc === 'cap') {
      ctx.fillStyle = cfg.accentColor;
      ctx.strokeStyle = cfg.outlineColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(hx, hy - hr * 0.35, hr * 1.04, Math.PI, 0, false);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(hx - hr * 0.15, hy - hr * 0.44, hr * 1.38, 12, 6);
      ctx.fill();
      ctx.stroke();
    } else if (acc === 'beanie') {
      ctx.fillStyle = cfg.accentColor;
      ctx.strokeStyle = cfg.outlineColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(hx, hy - hr * 0.32, hr * 1.08, Math.PI, 0, false);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(hx - hr * 1.12, hy - hr * 0.46, hr * 2.24, 16, 8);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(hx, hy - hr * 1.46, 10, 0, Math.PI * 2);
      ctx.fill();
    } else if (acc === 'santa-hat') {
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = 'rgba(15,23,42,0.35)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(hx - hr * 1.05, hy - hr * 0.44);
      ctx.quadraticCurveTo(hx - 10, hy - hr * 1.9, hx + hr * 1.25, hy - hr * 1.05);
      ctx.quadraticCurveTo(hx + hr * 0.65, hy - hr * 1.15, hx + hr * 1.05, hy - hr * 0.44);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(hx - hr * 1.15, hy - hr * 0.56, hr * 2.3, 20, 10);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(hx + hr * 1.25, hy - hr * 1.02, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (acc === 'scarf') {
      ctx.fillStyle = '#ef4444';
      ctx.strokeStyle = 'rgba(15,23,42,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(hx - 28, shoulderY - 12, 56, 18, 9);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(hx + 8, shoulderY, 16, 46, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.fillRect(hx + 8, shoulderY + 34, 16, 6);
    } else if (acc === 'headphones') {
      ctx.strokeStyle = cfg.accentColor;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(hx, hy - 2, hr * 1.18, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
      ctx.fillStyle = cfg.accentColor;
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.roundRect(hx + dir * hr * 1.18 - 9, hy - 18, 18, 36, 7);
        ctx.fill();
      });
    } else if (acc === 'crown') {
      const cy = hy - hr * 1.02;
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2.5;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(hx - 28, cy + 4);
      ctx.lineTo(hx - 32, cy - 26);
      ctx.lineTo(hx - 12, cy - 10);
      ctx.lineTo(hx, cy - 32);
      ctx.lineTo(hx + 12, cy - 10);
      ctx.lineTo(hx + 32, cy - 26);
      ctx.lineTo(hx + 28, cy + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (acc === 'tie') {
      ctx.fillStyle = cfg.accentColor;
      ctx.strokeStyle = cfg.outlineColor;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(hx - 9, shoulderY + 6);
      ctx.lineTo(hx + 9, shoulderY + 6);
      ctx.lineTo(hx + 6, shoulderY + 20);
      ctx.lineTo(hx + 13, shoulderY + 72);
      ctx.lineTo(hx, shoulderY + 90);
      ctx.lineTo(hx - 13, shoulderY + 72);
      ctx.lineTo(hx - 6, shoulderY + 20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (acc === 'bowtie') {
      ctx.fillStyle = cfg.accentColor;
      ctx.strokeStyle = cfg.outlineColor;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(hx, shoulderY + 12);
      ctx.lineTo(hx - 22, shoulderY + 1);
      ctx.lineTo(hx - 22, shoulderY + 23);
      ctx.closePath();
      ctx.moveTo(hx, shoulderY + 12);
      ctx.lineTo(hx + 22, shoulderY + 1);
      ctx.lineTo(hx + 22, shoulderY + 23);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(hx, shoulderY + 12, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function resolveStickmanAction(scene) {
    const a = scene?.stickmanAction || 'auto';
    if (a !== 'auto') return a;
    if (scene?.type === 'chalkboard') return 'chalk';
    if (scene?.type === 'hero' || scene?.type === 'notification') return 'wave';
    if (scene?.type === 'gauge' || scene?.type === 'alert' || scene?.type === 'poll' || scene?.type === 'myth-fact') return 'think';
    if (['chart', 'metric', 'diagram', 'vs', 'before-after', 'timeline', 'progress', 'donut', 'bars', 'funnel', 'checklist', 'kpi-grid', 'calendar', 'code', 'phone', 'roadmap', 'pricing'].includes(scene?.type)) return 'pointer';
    if (['equation', 'podium', 'rating', 'cta'].includes(scene?.type)) return 'celebrate';
    return 'talk';
  }

  function drawChalkStickProp(ctx, handX, handY, color, angle = -0.75) {
    ctx.save();
    ctx.translate(handX, handY);
    ctx.rotate(angle);
    ctx.fillStyle = color || '#f8fafc';
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-4, -36, 11, 38, 4);
    ctx.fill();
    ctx.stroke();
    // Bright tip
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(1.5, -35, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPointerStickProp(ctx, handX, handY, angle, accentColor) {
    ctx.save();
    ctx.translate(handX, handY);
    ctx.rotate(angle);
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(148, 0);
    ctx.stroke();
    ctx.fillStyle = accentColor;
    ctx.shadowColor = accentColor;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(150, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSpeechArcs(ctx, hx, hy, hr, speechInfo, color, globalTime) {
    if (speechInfo.level < 0.34) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    const pulse = (globalTime * 5.2) % 1;
    for (let i = 0; i < 2; i++) {
      const p = (pulse + i * 0.5) % 1;
      ctx.globalAlpha = (1 - p) * speechInfo.level * 0.8;
      ctx.lineWidth = 4;
      const r = hr + 16 + p * 30;
      ctx.beginPath();
      ctx.arc(hx + 8, hy + 2, r, -0.42, 0.42);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Main animated stickman renderer with 2-bone IK, breathing, blink, audio-reactive lip-sync,
   * chalk drawing hand-tracking, pointer baton, waving, thinking, and celebrating!
   */
  function drawLiveStickman(ctx, rect, scene, localTime, globalTime, duration, rawCfg, theme, speechInfo, chalkInfo, blockBox, stickmanAssets = null) {
    const cfg = {
      bodyColor: rawCfg?.bodyColor || '#f4f6ff',
      accentColor: rawCfg?.accentColor || '#6366f1',
      outlineColor: rawCfg?.outlineColor || 'rgba(15, 23, 42, 0.42)',
      thickness: rawCfg?.thickness || 'normal',
      headStyle: rawCfg?.headStyle || 'solid',
      expression: rawCfg?.expression || 'smile',
      outfit: rawCfg?.isPhotoStickman ? 'none' : (rawCfg?.outfit || (theme?.isNewYear ? 'santa' : 'none')),
      outfitColor: rawCfg?.outfitColor || '#3b82f6',
      accessory: rawCfg?.isPhotoStickman ? 'none' : (rawCfg?.accessory && rawCfg.accessory !== 'none' ? rawCfg.accessory : (theme?.isNewYear ? 'santa-hat' : 'none')),
      shoes: rawCfg?.shoes !== false,
      glow: Boolean(rawCfg?.glow),
      isPhotoStickman: Boolean(rawCfg?.isPhotoStickman),
      renderMode: rawCfg?.renderMode || 'photo-vector',
      usePhotoHead: rawCfg?.usePhotoHead !== false,
      skinColor: rawCfg?.skinColor || rawCfg?.bodyColor || '#f1c2a2',
      hairColor: rawCfg?.hairColor || '#27272a',
      pantsColor: rawCfg?.pantsColor || '#1e293b',
      shoeColor: rawCfg?.shoeColor || '#f8fafc',
      mouthYFrac: rawCfg?.mouthYFrac ?? 0.73,
      bodyBuild: rawCfg?.bodyBuild || null,
    };

    const action = resolveStickmanAction(scene);
    const sw = cfg.thickness === 'thin' ? 11 : cfg.thickness === 'chunky' ? 20 : 15;
    const entry = easeOutBack(localTime / 0.5);
    const lvl = speechInfo?.level || 0;

    // Fit 400x500 virtual rig inside rect
    const baseScale = Math.min(rect.w / 400, rect.h / 500) * 0.96;
    const homeCenterX = rect.x + rect.w / 2;
    let rigCenterX = homeCenterX;
    const rigCenterY = rect.y + rect.h / 2;

    // Grounded weight shift while leaning/walking to draw on chalkboard
    let targetWorldHand = null;
    if (action === 'chalk' && chalkInfo && chalkInfo.isDrawing && chalkInfo.tipCanvasX != null) {
      const boardOffset = clamp((chalkInfo.tipCanvasX - homeCenterX) * 0.46, -rect.w * 0.30, rect.w * 0.30);
      rigCenterX += boardOffset;
      targetWorldHand = [chalkInfo.tipCanvasX, chalkInfo.tipCanvasY];
    }

    // Fixed Stickman Physics: anticipation crouch -> parabolic jump -> damped landing squash!
    let jumpY = 0;
    let squashX = 1;
    let squashY = 1;
    if (action === 'celebrate') {
      const cycle = (globalTime * 1.45) % 1;
      if (cycle < 0.14) {
        const c = Math.sin((cycle / 0.14) * Math.PI);
        jumpY = c * 10;
        squashX = 1 + c * 0.08;
        squashY = 1 - c * 0.08;
      } else if (cycle < 0.72) {
        const u = (cycle - 0.14) / 0.58;
        const arc = 4 * u * (1 - u);
        jumpY = -arc * 24;
        squashX = 1 - arc * 0.04;
        squashY = 1 + arc * 0.05;
      } else {
        const u = (cycle - 0.72) / 0.28;
        const damp = Math.exp(-u * 6.5) * Math.sin(u * Math.PI * 2);
        jumpY = Math.max(0, damp * 6);
        squashX = 1 + Math.max(0, damp) * 0.11;
        squashY = 1 - Math.max(0, damp) * 0.11;
      }
    }

    const breathY = Math.sin(globalTime * 2.6) * 3.2;
    const speakBob = -lvl * 7 * Math.abs(Math.sin(globalTime * 11.2));
    const swayX = Math.sin(globalTime * 1.8) * 5.0 + lvl * Math.sin(globalTime * 5.2) * 3.2;
    const dynSway = -swayX * 0.45 - Math.cos(globalTime * 1.8) * 2.2 - (action === 'celebrate' ? jumpY * 0.08 : 0);
    const groundY = 456;

    ctx.save();
    // Backdrop stage glow (ensures pale stickmen pop sharply on BOTH dark & light presets!)
    const gcx = rigCenterX;
    const gcy = rigCenterY;
    if (theme.isLight) {
      const haloR = Math.min(rect.w, rect.h) * 0.49;
      ctx.fillStyle = theme.stickmanBackdrop;
      ctx.shadowColor = 'rgba(15, 23, 42, 0.25)';
      ctx.shadowBlur = 32;
      ctx.beginPath();
      ctx.arc(gcx, gcy + rect.h * 0.03, haloR * clamp(entry, 0, 1.05), 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = theme.stickmanBorder;
      ctx.lineWidth = 4;
      ctx.stroke();
    } else {
      const rad = ctx.createRadialGradient(gcx, gcy, 0, gcx, gcy, Math.max(rect.w, rect.h) * 0.56);
      rad.addColorStop(0, theme.stickmanBackdrop);
      rad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rad;
      ctx.fillRect(gcx - rect.w * 0.8, gcy - rect.h * 0.8, rect.w * 1.6, rect.h * 1.6);
    }

    // Ground ellipse shadow anchored at exact foot contact plane
    const footWorldY = Math.min(rect.y + rect.h * 0.96, rigCenterY + (groundY - 250) * baseScale + 12 * baseScale);
    const airFactor = action === 'celebrate' ? clamp(1 + jumpY / 58, 0.55, 1.1) : 1;
    ctx.fillStyle = theme.isLight ? 'rgba(0,0,0,0.22)' : 'rgba(0,0,0,0.40)';
    ctx.beginPath();
    ctx.ellipse(gcx, footWorldY, rect.w * 0.21 * airFactor, rect.h * 0.023 * airFactor, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pivot from foot contact plane so planted feet NEVER sink or float!
    const pivotScale = baseScale * clamp(entry, 0.05, 1.12);
    ctx.translate(rigCenterX, footWorldY);
    ctx.scale(pivotScale * squashX, pivotScale * squashY);
    ctx.translate(-200, -(groundY + 12));

    if (cfg.glow) {
      ctx.shadowColor = cfg.accentColor;
      ctx.shadowBlur = 14;
    }

    // Convert world target back into virtual 400x500 rig coords
    const toLocal = (wx, wy) => [
      (wx - rigCenterX) / ((pivotScale * squashX) || 1) + 200,
      (wy - footWorldY) / ((pivotScale * squashY) || 1) + (groundY + 12),
    ];

    const hipY = clamp(290 + breathY * 0.45 + jumpY, 240, 326);
    const hip = [200 + swayX * 0.62, hipY];
    const shoulder = [200 + swayX, hipY - 134 + breathY * 0.45 + speakBob];
    const headBaseY = shoulder[1] - 58 + speakBob * 0.2;
    const hx = shoulder[0] + swayX * 0.2;
    const hy = headBaseY;
    const hr = 42;
    const headTilt =
      action === 'think'
        ? 0.09 + Math.sin(globalTime * 1.8) * 0.03
        : action === 'chalk'
        ? 0.04 + Math.sin(globalTime * 2.6) * 0.02
        : Math.sin(globalTime * 2.1) * 0.026 + lvl * Math.sin(globalTime * 9.0) * 0.048;

    // Analytical 2-bone LEG IK: feet locked onto groundY with zero stretching!
    const thighLen = 88;
    const shinLen = 88;
    const walking = action === 'chalk' && chalkInfo?.isDrawing;
    const stepWave = walking ? Math.sin(globalTime * 10.5) : 0;
    const lLift = walking ? Math.max(0, stepWave) * 14 : 0;
    const rLift = walking ? Math.max(0, -stepWave) * 14 : 0;
    const footAirY = action === 'celebrate' && jumpY < -2 ? jumpY * 0.72 : 0;

    const lFootTarget = [156 + (walking ? stepWave * 10 : 0), groundY - lLift + footAirY];
    const rFootTarget = [244 - (walking ? stepWave * 10 : 0), groundY - rLift + footAirY];

    const lLegIK = solveIK2Bone(hip, lFootTarget, thighLen, shinLen, -1);
    const rLegIK = solveIK2Bone(hip, rFootTarget, thighLen, shinLen, 1);
    const lKnee = lLegIK.elbow;
    const lFoot = lLegIK.wrist;
    const rKnee = rLegIK.elbow;
    const rFoot = rLegIK.wrist;

    // Arms targets (IK-driven!)
    const armLen1 = 72;
    const armLen2 = 72;
    const gesture = Math.sin(globalTime * 5.2) * (14 + lvl * 28);
    const gesture2 = Math.cos(globalTime * 4.4) * (12 + lvl * 24);

    let lTarget = [126 - lvl * 18, 250 + gesture2 * 0.7 + jumpY];
    let rTarget = [274 + lvl * 18, 240 + gesture * 0.8 + jumpY];
    let lBend = -1; // left elbow bends outward-left (down/out)
    let rBend = 1;  // right elbow bends outward-right (down/out)
    let showChalk = false;
    let pointerHand = null; // null | 'left' | 'right'
    let pointerAngle = -0.35;

    // Push any wrist target strictly outside the head circle so arms NEVER cross the face!
    const avoidHead = (pt, side) => {
      const minDist = hr + 34;
      const dx = pt[0] - hx;
      const dy = pt[1] - hy;
      const dist = Math.hypot(dx, dy);
      if (dist < minDist) {
        return [side === 'right' ? Math.max(pt[0], hx + minDist) : Math.min(pt[0], hx - minDist), pt[1]];
      }
      return pt;
    };

    if (action === 'chalk') {
      showChalk = true;
      if (targetWorldHand) {
        const localTip = toLocal(targetWorldHand[0], targetWorldHand[1]);
        rTarget = avoidHead([clamp(localTip[0], hx + hr + 28, 360), clamp(localTip[1] + 24, -15, 220)], 'right');
        lTarget = [118 - lvl * 10, 248 + Math.sin(globalTime * 3.8) * 14];
        rBend = 1;
        lBend = -1;
      } else {
        rTarget = [312 + Math.sin(globalTime * 4.2) * 18, 166 + gesture * 0.7];
        lTarget = [100 - lvl * 14, 198 - gesture2 * 0.6];
        rBend = 1;
        lBend = -1;
      }
    } else if (action === 'pointer') {
      // Ambidextrous SMART arm selection: left hand points left, right hand points right!
      // Completely eliminates the arm-crossing-face bug from the screenshot!
      const aimX = blockBox ? blockBox.x + blockBox.w * (0.5 + 0.24 * Math.sin(globalTime * 1.4)) : rigCenterX + 180;
      const aimY = blockBox ? blockBox.y + blockBox.h * (0.42 + 0.16 * Math.cos(globalTime * 1.9)) : rigCenterY - 120;
      const lAim = toLocal(aimX, aimY);
      if (lAim[0] < shoulder[0] - 8) {
        pointerHand = 'left';
        pointerAngle = Math.atan2(lAim[1] - (shoulder[1] + 26), lAim[0] - (shoulder[0] - 92));
        lTarget = avoidHead([shoulder[0] - 98, shoulder[1] - 10 + Math.sin(globalTime * 2.1) * 8], 'left');
        rTarget = [282 + lvl * 12, 236 + gesture * 0.6];
        lBend = -1;
        rBend = 1;
      } else {
        pointerHand = 'right';
        pointerAngle = Math.atan2(lAim[1] - (shoulder[1] + 26), lAim[0] - (shoulder[0] + 92));
        rTarget = avoidHead([shoulder[0] + 98, shoulder[1] - 10 + Math.sin(globalTime * 2.1) * 8], 'right');
        lTarget = [118 - lvl * 12, 236 + gesture2 * 0.6];
        rBend = 1;
        lBend = -1;
      }
    } else if (action === 'wave') {
      const waveSwing = Math.sin(globalTime * 8.5) * 28;
      rTarget = avoidHead([314 + waveSwing, 82 + Math.abs(waveSwing) * 0.25], 'right');
      lTarget = [122 - lvl * 10, 250 + Math.sin(globalTime * 3.2) * 10];
      rBend = 1;
      lBend = -1;
    } else if (action === 'think') {
      rTarget = [hx + 34, hy + 46 + Math.sin(globalTime * 2.5) * 3];
      lTarget = [164, 240];
      rBend = 1;
      lBend = -1;
    } else if (action === 'celebrate') {
      const pump = Math.sin(globalTime * 9.0) * 16;
      lTarget = avoidHead([94 - pump * 0.5, 68 + pump + jumpY], 'left');
      rTarget = avoidHead([306 + pump * 0.5, 68 - pump + jumpY], 'right');
      lBend = -1;
      rBend = 1;
    } else {
      lTarget = [104 - lvl * 24, 198 - gesture2 * 0.9 - lvl * 16];
      rTarget = [296 + lvl * 24, 194 + gesture * 0.9 - lvl * 18];
      lBend = -1;
      rBend = 1;
    }

    const lIK = solveIK2Bone(shoulder, lTarget, armLen1, armLen2, lBend);
    const rIK = solveIK2Bone(shoulder, rTarget, armLen1, armLen2, rBend);

    const lLegPts = [hip, lKnee, lFoot];
    const rLegPts = [hip, rKnee, rFoot];
    const lArmPts = [shoulder, lIK.elbow, lIK.wrist];
    const rArmPts = [shoulder, rIK.elbow, rIK.wrist];
    const spinePts = [[hx, hy + hr - 2], shoulder, hip];

    // PHOTO-BASED PROPORTIONAL STICKMAN OR CUTOUT PUPPET!
    if (cfg.isPhotoStickman && global.PhotoPuppet) {
      const blinkCycle = (globalTime + 0.7) % 3.2;
      const isBlinking = blinkCycle > 3.06;
      const lookX = action === 'chalk' ? 2.2 : action === 'pointer' ? Math.sin(globalTime * 1.4) * 2 : Math.sin(globalTime * 1.1) * 1.4;
      const lookY = action === 'chalk' ? -2.4 : action === 'pointer' ? -1.8 : 0;
      const drawPropsFn = (lw, rw) => {
        if (showChalk) {
          drawChalkStickProp(ctx, rw[0], rw[1], chalkInfo?.activeColor || '#f8fafc', targetWorldHand ? -0.25 : -0.65);
        } else if (pointerHand === 'left') {
          drawPointerStickProp(ctx, lw[0], lw[1], pointerAngle, cfg.accentColor);
        } else if (pointerHand === 'right') {
          drawPointerStickProp(ctx, rw[0], rw[1], pointerAngle, cfg.accentColor);
        }
      };
      const photoOpts = {
        speechLevel: speechInfo?.level || 0,
        vowelPhase: speechInfo?.vowelPhase ?? 0.5,
        isBlinking,
        lookX,
        lookY,
        onDrawProps: drawPropsFn,
      };
      if (cfg.renderMode === 'photo-cutout') {
        global.PhotoPuppet.drawPhotoCutoutPuppet(ctx, cfg, shoulder, hip, lArmPts, rArmPts, hx, hy, stickmanAssets || {}, photoOpts);
      } else {
        global.PhotoPuppet.drawProportionalBody(ctx, cfg, shoulder, hip, lArmPts, rArmPts, lLegPts, rLegPts, hx, hy, hr, headTilt, stickmanAssets || {}, photoOpts);
      }
      drawSpeechArcs(ctx, hx + hr * 0.92, hy, hr * 0.36, speechInfo, cfg.accentColor, globalTime);
      if (action === 'think') {
        ctx.save();
        ctx.font = `900 44px 'Montserrat', 'Segoe UI', sans-serif`;
        ctx.fillStyle = cfg.accentColor;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', hx + 72, hy - 44 + Math.sin(globalTime * 4.5) * 6);
        ctx.restore();
      }
      if (action === 'celebrate') {
        ctx.save();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + globalTime * 1.4;
          const r = 88 + 14 * Math.sin(globalTime * 6 + i);
          ctx.fillStyle = i % 2 === 0 ? cfg.accentColor : '#fde047';
          ctx.beginPath();
          ctx.arc(hx + Math.cos(a) * r, hy - 12 + Math.sin(a) * r * 0.65, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
      return;
    }

    // 2-PASS SEAMLESS VECTOR RIG (outline pass -> fill pass: zero ugly internal joint seams!)
    const strokeRaw = (pts, w, col) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.stroke();
    };
    if (cfg.outlineColor) {
      strokeRaw(lLegPts, sw + 4, cfg.outlineColor);
      strokeRaw(rLegPts, sw + 4, cfg.outlineColor);
      strokeRaw(spinePts, sw + 4, cfg.outlineColor);
      strokeRaw(lArmPts, sw + 4, cfg.outlineColor);
      strokeRaw(rArmPts, sw + 4, cfg.outlineColor);
    }
    strokeRaw(lLegPts, sw, cfg.bodyColor);
    strokeRaw(rLegPts, sw, cfg.bodyColor);
    strokeRaw(spinePts, sw, cfg.bodyColor);
    strokeRaw(lArmPts, sw, cfg.bodyColor);
    strokeRaw(rArmPts, sw, cfg.bodyColor);

    // Wardrobe / Outfit!
    if (global.StickmanGen && global.StickmanGen.drawOutfit) {
      global.StickmanGen.drawOutfit(ctx, cfg, shoulder, hip, sw, lArmPts, rArmPts);
    }

    if (cfg.shoes) {
      ctx.save();
      [lFoot, rFoot].forEach(([fx, fy], idx) => {
        const dir = idx === 0 ? -6 : 6;
        ctx.fillStyle = cfg.accentColor;
        ctx.strokeStyle = cfg.outlineColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(fx + dir, fy + 4, 16, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(fx + dir - 13, fy + 9, 26, 4.5, 2);
        ctx.fill();
      });
      ctx.restore();
    }

    // Props attached to the active hand!
    if (showChalk) {
      drawChalkStickProp(ctx, rIK.wrist[0], rIK.wrist[1], chalkInfo?.activeColor || '#f8fafc', targetWorldHand ? -0.25 : -0.65);
    } else if (pointerHand === 'left') {
      drawPointerStickProp(ctx, lIK.wrist[0], lIK.wrist[1], pointerAngle, cfg.accentColor);
    } else if (pointerHand === 'right') {
      drawPointerStickProp(ctx, rIK.wrist[0], rIK.wrist[1], pointerAngle, cfg.accentColor);
    }

    // Hands
    const handR = Math.max(9, sw * 0.62);
    [lIK.wrist, rIK.wrist].forEach(([wx, wy]) => {
      ctx.save();
      ctx.fillStyle = cfg.accentColor;
      ctx.strokeStyle = cfg.outlineColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(wx, wy, handR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // Head + animated face + accessories (ALWAYS filled & drawn LAST so arms NEVER cover face!)
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(headTilt);
    ctx.translate(-hx, -hy);

    ctx.fillStyle = cfg.headStyle === 'ring' ? '#eef2ff' : cfg.bodyColor;
    ctx.strokeStyle = cfg.headStyle === 'ring' ? cfg.bodyColor : cfg.outlineColor;
    ctx.lineWidth = cfg.headStyle === 'ring' ? sw * 0.72 : 3;
    ctx.beginPath();
    ctx.arc(hx, hy, hr + 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawAnimatedFace(ctx, cfg, hx, hy, hr, speechInfo, globalTime, action);
    if (cfg.expression === 'happy' || action === 'celebrate') {
      ctx.save();
      ctx.fillStyle = 'rgba(251, 113, 133, 0.32)';
      ctx.beginPath();
      ctx.ellipse(hx - hr * 0.52, hy + hr * 0.16, 8, 5, 0, 0, Math.PI * 2);
      ctx.ellipse(hx + hr * 0.52, hy + hr * 0.16, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (global.StickmanGen && global.StickmanGen.drawAccessory) {
      global.StickmanGen.drawAccessory(ctx, cfg, hx, hy, hr, shoulder[1], dynSway);
    } else {
      drawAccessoryLite(ctx, cfg, hx, hy, hr, shoulder[1]);
    }
    ctx.restore();

    // Animated sound-wave arcs while actively talking!
    drawSpeechArcs(ctx, hx + hr * 0.85, hy, hr * 0.35, speechInfo, cfg.accentColor, globalTime);

    // Floating thinking "?" bubble
    if (action === 'think') {
      ctx.save();
      const qBob = Math.sin(globalTime * 4.5) * 6;
      ctx.font = `900 44px 'Montserrat', 'Segoe UI', sans-serif`;
      ctx.fillStyle = cfg.accentColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', hx + 68, hy - 42 + qBob);
      ctx.restore();
    }

    // Sparkles when celebrating
    if (action === 'celebrate') {
      ctx.save();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + globalTime * 1.4;
        const r = 82 + 16 * Math.sin(globalTime * 6 + i);
        ctx.fillStyle = i % 2 === 0 ? cfg.accentColor : '#fde047';
        ctx.beginPath();
        ctx.arc(hx + Math.cos(a) * r, hy - 10 + Math.sin(a) * r * 0.65, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  global.LiveStickman = {
    computeSpeechLevel,
    drawChalkboardBlock,
    drawLiveStickman,
    resolveStickmanAction,
  };
})(window);
