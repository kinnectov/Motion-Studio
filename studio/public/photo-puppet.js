(function (global) {
  'use strict';

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function rgbDist(r1, g1, b1, r2, g2, b2) {
    const dr = r1 - r2;
    const dg = g1 - g2;
    const db = b1 - b2;
    return Math.sqrt(0.30 * dr * dr + 0.59 * dg * dg + 0.11 * db * db);
  }

  function rgbToHex(r, g, b) {
    const h = (n) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
    return `#${h(r)}${h(g)}${h(b)}`;
  }

  function hexToRgb(hex) {
    const s = String(hex || '#888888').replace('#', '').trim();
    if (s.length === 3) {
      return [parseInt(s[0] + s[0], 16) || 128, parseInt(s[1] + s[1], 16) || 128, parseInt(s[2] + s[2], 16) || 128];
    }
    const n = parseInt(s, 16);
    if (!Number.isFinite(n)) return [128, 128, 128];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function brightenHex(hex, amt = 38) {
    const [r, g, b] = hexToRgb(hex);
    return rgbToHex(r + amt, g + amt, b + amt);
  }

  function medianColor(samples, fallback = '#f1f5f9') {
    if (!samples.length) return fallback;
    const rs = samples.map((c) => c[0]).sort((a, b) => a - b);
    const gs = samples.map((c) => c[1]).sort((a, b) => a - b);
    const bs = samples.map((c) => c[2]).sort((a, b) => a - b);
    const m = Math.floor(samples.length / 2);
    return rgbToHex(rs[m], gs[m], bs[m]);
  }

  /**
   * Remove background via border-seeded flood-fill with adaptive perceptual tolerance.
   * Respects existing PNG alpha transparency when present.
   */
  function removeBackground(imgData, w, h, threshold = 38, enabled = true) {
    const d = imgData.data;
    const total = w * h;
    const mask = new Uint8Array(total); // 1 = foreground, 0 = background

    if (!enabled) {
      for (let i = 0; i < total; i++) mask[i] = d[i * 4 + 3] > 28 ? 1 : 0;
      return mask;
    }

    // Check if image already has transparent background around borders
    let borderTotal = 0;
    let borderTransparent = 0;
    for (let x = 0; x < w; x += 2) {
      borderTotal += 2;
      if (d[x * 4 + 3] < 40) borderTransparent++;
      if (d[((h - 1) * w + x) * 4 + 3] < 40) borderTransparent++;
    }
    for (let y = 0; y < h; y += 2) {
      borderTotal += 2;
      if (d[(y * w) * 4 + 3] < 40) borderTransparent++;
      if (d[(y * w + (w - 1)) * 4 + 3] < 40) borderTransparent++;
    }
    if (borderTransparent / Math.max(1, borderTotal) > 0.22) {
      for (let i = 0; i < total; i++) mask[i] = d[i * 4 + 3] > 42 ? 1 : 0;
      return mask;
    }

    // Build compact palette of border background colors (handles gradients / two-tone backdrops)
    const palette = [];
    const addSeed = (r, g, b) => {
      for (let k = 0; k < palette.length; k++) {
        if (rgbDist(r, g, b, palette[k][0], palette[k][1], palette[k][2]) < 18) return;
      }
      if (palette.length < 10) palette.push([r, g, b]);
    };
    const stepX = Math.max(1, Math.floor(w / 32));
    const stepY = Math.max(1, Math.floor(h / 32));
    for (let x = 0; x < w; x += stepX) {
      const iT = x * 4;
      addSeed(d[iT], d[iT + 1], d[iT + 2]);
      const iB = ((h - 1) * w + x) * 4;
      addSeed(d[iB], d[iB + 1], d[iB + 2]);
    }
    for (let y = 0; y < h; y += stepY) {
      const iL = (y * w) * 4;
      addSeed(d[iL], d[iL + 1], d[iL + 2]);
      const iR = (y * w + (w - 1)) * 4;
      addSeed(d[iR], d[iR + 1], d[iR + 2]);
    }

    const pixelSat = (r, g, b) => Math.max(r, g, b) - Math.min(r, g, b);
    const minDistToBg = (r, g, b) => {
      let best = 999;
      let bestSatDiff = 999;
      const s = pixelSat(r, g, b);
      for (let k = 0; k < palette.length; k++) {
        const p = palette[k];
        const dist = rgbDist(r, g, b, p[0], p[1], p[2]);
        if (dist < best) {
          best = dist;
          bestSatDiff = Math.abs(s - pixelSat(p[0], p[1], p[2]));
        }
      }
      return { dist: best, satDiff: bestSatDiff };
    };

    const visited = new Uint8Array(total);
    const isBg = new Uint8Array(total);
    const queue = new Int32Array(total);
    let qh = 0;
    let qt = 0;

    const tryEnqueue = (idx) => {
      if (visited[idx]) return;
      const o = idx * 4;
      const m = minDistToBg(d[o], d[o + 1], d[o + 2]);
      if (d[o + 3] < 40 || (m.dist <= threshold && m.satDiff <= Math.max(18, threshold * 0.9))) {
        visited[idx] = 1;
        isBg[idx] = 1;
        queue[qt++] = idx;
      }
    };

    for (let x = 0; x < w; x++) {
      tryEnqueue(x);
      tryEnqueue((h - 1) * w + x);
    }
    for (let y = 1; y < h - 1; y++) {
      tryEnqueue(y * w);
      tryEnqueue(y * w + (w - 1));
    }

    while (qh < qt) {
      const idx = queue[qh++];
      const x = idx % w;
      const y = (idx - x) / w;
      const o0 = idx * 4;
      const r0 = d[o0];
      const g0 = d[o0 + 1];
      const b0 = d[o0 + 2];

      const checkN = (nIdx) => {
        if (visited[nIdx]) return;
        const o = nIdx * 4;
        if (d[o + 3] < 40) {
          visited[nIdx] = 1;
          isBg[nIdx] = 1;
          queue[qt++] = nIdx;
          return;
        }
        const m = minDistToBg(d[o], d[o + 1], d[o + 2]);
        const lDist = rgbDist(d[o], d[o + 1], d[o + 2], r0, g0, b0);
        // Strict saturation guard so light neutral backgrounds NEVER bleed into warm skin or faces!
        const directMatch = m.dist <= threshold && m.satDiff <= Math.max(18, threshold * 0.95);
        const smoothGrad = m.dist <= threshold * 1.18 && m.satDiff <= 10 && lDist <= 7;
        if (directMatch || smoothGrad) {
          visited[nIdx] = 1;
          isBg[nIdx] = 1;
          queue[qt++] = nIdx;
        }
      };

      if (x > 0) checkN(idx - 1);
      if (x < w - 1) checkN(idx + 1);
      if (y > 0) checkN(idx - w);
      if (y < h - 1) checkN(idx + w);
    }

    // Apply mask + gentle 1px edge feathering to remove halos
    for (let i = 0; i < total; i++) {
      if (isBg[i]) {
        d[i * 4 + 3] = 0;
        mask[i] = 0;
      } else {
        mask[i] = d[i * 4 + 3] > 28 ? 1 : 0;
      }
    }

    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        if (!mask[idx]) continue;
        if (!mask[idx - 1] || !mask[idx + 1] || !mask[idx - w] || !mask[idx + w]) {
          const o = idx * 4;
          const m = minDistToBg(d[o], d[o + 1], d[o + 2]);
          if (m.dist < threshold * 1.25 && m.satDiff <= 16) {
            d[o + 3] = Math.round(d[o + 3] * clamp((m.dist - threshold * 0.6) / (threshold * 0.65), 0.35, 0.94));
          }
        }
      }
    }

    return mask;
  }

  /**
   * Measure the longest continuous horizontal foreground run inside [y, xLo..xHi].
   * Separates real torso width from arms held out to the sides!
   */
  function longestRun(mask, w, y, xLo, xHi) {
    let bestLen = 0;
    let bestStart = xLo;
    let curLen = 0;
    let curStart = xLo;
    for (let x = xLo; x <= xHi; x++) {
      if (mask[y * w + x]) {
        if (curLen === 0) curStart = x;
        curLen++;
        if (curLen > bestLen) {
          bestLen = curLen;
          bestStart = curStart;
        }
      } else {
        curLen = 0;
      }
    }
    return { len: bestLen, start: bestStart, end: bestStart + bestLen, center: bestStart + bestLen / 2 };
  }

  function rowSpan(mask, w, y, xLo, xHi) {
    let minX = -1;
    let maxX = -1;
    for (let x = xLo; x <= xHi; x++) {
      if (mask[y * w + x]) {
        if (minX < 0) minX = x;
        maxX = x;
      }
    }
    return minX >= 0 ? { len: maxX - minX + 1, start: minX, end: maxX, center: (minX + maxX) / 2 } : { len: 0, start: xLo, end: xLo, center: (xLo + xHi) / 2 };
  }

  function medianNum(arr, fallback) {
    if (!arr.length) return fallback;
    const s = [...arr].sort((a, b) => a - b);
    return s[Math.floor(s.length / 2)];
  }

  /**
   * Full client-side photo -> chunky/proportional stickman analyzer.
   * Returns cutout body PNG, cropped head/face PNG, auto-measured body build, and real colors.
   */
  function analyzePhoto(img, opts = {}) {
    const threshold = clamp(Number(opts.threshold ?? 24), 6, 95);
    const removeBg = opts.removeBg !== false;
    const volumeMult = clamp(Number(opts.volumeMult ?? 1.0), 0.7, 2.0);
    const mouthYFrac = clamp(Number(opts.mouthYFrac ?? 0.73), 0.45, 0.90);

    // Work at max 480px height/width for crisp & snappy BFS segmentation
    const maxDim = 480;
    const srcW = img.naturalWidth || img.width || 400;
    const srcH = img.naturalHeight || img.height || 500;
    const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
    const w = Math.max(40, Math.round(srcW * scale));
    const h = Math.max(40, Math.round(srcH * scale));

    const work = document.createElement('canvas');
    work.width = w;
    work.height = h;
    const wctx = work.getContext('2d', { willReadFrequently: true });
    wctx.drawImage(img, 0, 0, w, h);

    const imgData = wctx.getImageData(0, 0, w, h);
    const mask = removeBackground(imgData, w, h, threshold, removeBg);
    wctx.putImageData(imgData, 0, 0);

    // Find tight bounding box ignoring tiny single-pixel border noise
    const rowCounts = new Int32Array(h);
    let minX = w;
    let maxX = 0;
    let minY = h;
    let maxY = 0;
    let fgTotal = 0;
    for (let y = 0; y < h; y++) {
      let rc = 0;
      for (let x = 0; x < w; x++) {
        if (mask[y * w + x]) rc++;
      }
      rowCounts[y] = rc;
      if (rc >= 2) {
        fgTotal += rc;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        for (let x = 0; x < w; x++) {
          if (mask[y * w + x]) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
          }
        }
      }
    }

    // Fallback if image was completely wiped out by too-aggressive threshold
    if (fgTotal < w * h * 0.01 || maxY <= minY + 12 || maxX <= minX + 8) {
      minX = 0;
      minY = 0;
      maxX = w - 1;
      maxY = h - 1;
      for (let i = 0; i < w * h; i++) mask[i] = 1;
    }

    const bw = maxX - minX + 1;
    const bh = maxY - minY + 1;
    const d = imgData.data;

    // Sample body-zone widths (normalized to foreground height `bh`)
    const sampleZoneRuns = (y0f, y1f, useSpan = false) => {
      const vals = [];
      const centers = [];
      const y0 = minY + Math.floor(bh * y0f);
      const y1 = minY + Math.floor(bh * y1f);
      for (let y = y0; y <= y1; y++) {
        const res = useSpan ? rowSpan(mask, w, y, minX, maxX) : longestRun(mask, w, y, minX, maxX);
        if (res.len >= 3) {
          vals.push(res.len / bh);
          centers.push(res.center);
        }
      }
      return { widthFrac: medianNum(vals, 0.22), center: medianNum(centers, (minX + maxX) / 2) };
    };

    const headBand = sampleZoneRuns(0.04, 0.17, false);
    const upperHeadBand = sampleZoneRuns(0.01, 0.06, false);
    const neckBand = sampleZoneRuns(0.16, 0.21, false);
    const shoulderBand = sampleZoneRuns(0.22, 0.30, true);
    const chestBand = sampleZoneRuns(0.30, 0.44, false);
    const waistBand = sampleZoneRuns(0.44, 0.57, false);

    // Measure individual leg thickness (search left half and right half separately!)
    const midX = Math.round(waistBand.center);
    const legWidths = [];
    for (let y = minY + Math.floor(bh * 0.65); y <= minY + Math.floor(bh * 0.87); y++) {
      const lr = longestRun(mask, w, y, minX, Math.max(minX, midX));
      const rr = longestRun(mask, w, y, Math.min(maxX, midX), maxX);
      if (lr.len >= 3) legWidths.push(lr.len / bh);
      if (rr.len >= 3) legWidths.push(rr.len / bh);
    }
    const legFrac = medianNum(legWidths, Math.max(0.065, waistBand.widthFrac * 0.38));

    // Sample dominant RGB colors from interior pixels of each zone (filtering pupils/glare for skin!)
    const sampleZoneColors = (y0f, y1f, xPadFrac = 0.22, sideMode = 'center', filterMode = null) => {
      const cols = [];
      const y0 = minY + Math.floor(bh * y0f);
      const y1 = minY + Math.floor(bh * y1f);
      const stepY = Math.max(1, Math.floor((y1 - y0) / 18));
      for (let y = y0; y <= y1; y += stepY) {
        const span = sideMode === 'run' ? longestRun(mask, w, y, minX, maxX) : rowSpan(mask, w, y, minX, maxX);
        if (span.len < 4) continue;
        const xs = Math.floor(span.start + span.len * xPadFrac);
        const xe = Math.ceil(span.end - span.len * xPadFrac);
        const stepX = Math.max(1, Math.floor((xe - xs) / 16));
        for (let x = xs; x <= xe; x += stepX) {
          const idx = y * w + x;
          if (!mask[idx]) continue;
          const o = idx * 4;
          if (d[o + 3] < 180) continue;
          const r = d[o];
          const g = d[o + 1];
          const b = d[o + 2];
          if (filterMode === 'skin') {
            const luma = 0.3 * r + 0.59 * g + 0.11 * b;
            // Ignore dark eye pupils, brows, mouth interior & pure glare
            if (luma < 72 || luma > 246) continue;
          }
          cols.push([r, g, b]);
        }
      }
      return cols;
    };

    const hairColor = medianColor(sampleZoneColors(0.015, 0.065, 0.26, 'run'), '#27272a');
    const skinRaw = sampleZoneColors(0.08, 0.175, 0.22, 'run', 'skin');
    const skinColor = medianColor(skinRaw.length ? skinRaw : sampleZoneColors(0.08, 0.175, 0.22, 'run'), '#f1c2a2');
    const topColor = medianColor(sampleZoneColors(0.28, 0.48, 0.22, 'run'), '#3b82f6');
    const pantsColor = medianColor(sampleZoneColors(0.64, 0.84, 0.18, 'span'), '#1e293b');
    const shoeColor = medianColor(sampleZoneColors(0.935, 0.992, 0.14, 'span'), '#f8fafc');
    const accentColor = brightenHex(topColor, 46);

    // Map real human/photo proportions into our 400x500 virtual rig!
    const rawChestW = chestBand.widthFrac * 235;
    const rawWaistW = waistBand.widthFrac * 225;
    const rawShoulderW = Math.min(shoulderBand.widthFrac * 200, Math.max(rawChestW * 1.15, 62));

    const waistHalfW = clamp(Math.max(rawWaistW, 34) * volumeMult, 36, 98);
    const chestHalfW = clamp(Math.max(rawChestW, 38) * volumeMult, 40, 96);
    const shoulderHalfW = clamp(Math.max(rawShoulderW * volumeMult, waistHalfW * 0.84), 44, 96);
    const bellyCurve = clamp((waistHalfW / Math.max(1, shoulderHalfW) - 0.72) * 1.8, 0, 1);
    const armThickness = clamp((20 + chestHalfW * 0.28) * Math.sqrt(volumeMult), 20, 44);
    const legThickness = clamp((legFrac * 340 + waistHalfW * 0.18) * Math.sqrt(volumeMult), 24, 52);
    const headRadius = clamp((headBand.widthFrac * 290 + 18) * (0.9 + 0.1 * volumeMult), 44, 62);

    // Build normalized 400x500 cutout body PNG (feet grounded at y=468)
    const bodyCanvas = document.createElement('canvas');
    bodyCanvas.width = 400;
    bodyCanvas.height = 500;
    const bctx = bodyCanvas.getContext('2d');
    const fitH = 424;
    const fitW = 360;
    const bScale = Math.min(fitW / bw, fitH / bh);
    const dw = bw * bScale;
    const dh = bh * bScale;
    const dx = 200 - dw / 2;
    const dy = 468 - dh;
    bctx.drawImage(work, minX, minY, bw, bh, dx, dy, dw, dh);

    // Build cropped 220x220 head/face cutout centered cleanly around the photo head!
    const headCanvas = document.createElement('canvas');
    headCanvas.width = 220;
    headCanvas.height = 220;
    const hctx = headCanvas.getContext('2d');
    const headBoxSize = Math.max(bh * 0.225, headBand.widthFrac * bh * 1.38, 44);
    const headCX = headBand.center || (minX + bw / 2);
    const headTopY = Math.max(0, minY - headBoxSize * 0.06);
    const hsx = clamp(headCX - headBoxSize / 2, 0, Math.max(0, w - headBoxSize));
    const hsy = clamp(headTopY, 0, Math.max(0, h - headBoxSize));
    const hSize = Math.min(headBoxSize, w - hsx, h - hsy);
    hctx.drawImage(work, hsx, hsy, hSize, hSize, 0, 0, 220, 220);

    // Normalize landmark coordinates on the 400x500 body canvas for cutout mode
    const headNormY = dy + (bh * 0.11) * bScale;
    const mouthNormX = 200 + ((headCX - (minX + bw / 2)) * bScale);
    const mouthNormY = dy + (bh * (0.11 + (mouthYFrac - 0.5) * 0.17)) * bScale;
    const shoulderNormY = dy + (bh * 0.25) * bScale;

    let buildLabel = 'Обычное';
    if (waistHalfW >= 68 || shoulderHalfW >= 78) buildLabel = 'Крепкое / плотное';
    else if (shoulderHalfW >= 62 || chestHalfW >= 58) buildLabel = 'Атлетичное';
    else if (waistHalfW <= 44) buildLabel = 'Стройное';

    return {
      photoBodyDataUrl: bodyCanvas.toDataURL('image/png'),
      photoHeadDataUrl: headCanvas.toDataURL('image/png'),
      stats: {
        buildLabel,
        bodyRatio: Number((waistHalfW / 44).toFixed(2)),
        shoulderPx: Math.round(shoulderHalfW * 2),
        waistPx: Math.round(waistHalfW * 2),
        armPx: Math.round(armThickness),
        legPx: Math.round(legThickness),
        fgPercent: Math.round((fgTotal / (w * h)) * 100),
      },
      config: {
        isPhotoStickman: true,
        renderMode: opts.renderMode === 'photo-cutout' ? 'photo-cutout' : 'photo-vector',
        usePhotoHead: opts.usePhotoHead !== false,
        bodyColor: skinColor,
        skinColor,
        hairColor,
        accentColor,
        outfitColor: topColor,
        pantsColor,
        shoeColor,
        outlineColor: 'rgba(15, 23, 42, 0.5)',
        thickness: 'chunky',
        headStyle: 'solid',
        expression: 'smile',
        outfit: 'none',
        accessory: 'none',
        shoes: true,
        glow: false,
        mouthYFrac,
        bodyBuild: {
          shoulderHalfW: Math.round(shoulderHalfW),
          chestHalfW: Math.round(chestHalfW),
          waistHalfW: Math.round(waistHalfW),
          bellyCurve: Number(bellyCurve.toFixed(2)),
          armThickness: Math.round(armThickness),
          legThickness: Math.round(legThickness),
          headRadius: Math.round(headRadius),
          headNormX: Math.round(mouthNormX),
          headNormY: Math.round(headNormY),
          mouthNormX: Math.round(mouthNormX),
          mouthNormY: Math.round(mouthNormY),
          shoulderNormY: Math.round(shoulderNormY),
          photoShoulderSpan: Math.round(clamp(rawShoulderW * bScale, 42, 118)),
        },
      },
    };
  }

  /**
   * Draw chunky proportional vector torso, limbs, pants, sleeves, shoes & photo/stylized head
   * shared by both StickmanGen (8 static poses) and LiveStickman (full IK animation + lip-sync!).
   */
  function drawProportionalBody(ctx, cfg, shoulder, hip, lArmPts, rArmPts, lLegPts, rLegPts, hx, hy, hr, headTilt, assets = {}, opts = {}) {
    const b = cfg.bodyBuild || {
      shoulderHalfW: 60,
      chestHalfW: 62,
      waistHalfW: 62,
      bellyCurve: 0.4,
      armThickness: 28,
      legThickness: 34,
      headRadius: 48,
    };

    const skin = cfg.skinColor || cfg.bodyColor || '#f1c2a2';
    const topCol = cfg.outfitColor || '#3b82f6';
    const pantsCol = cfg.pantsColor || '#1e293b';
    const shoeCol = cfg.shoeColor || '#f8fafc';
    const hairCol = cfg.hairColor || '#27272a';
    const outline = cfg.outlineColor || 'rgba(15, 23, 42, 0.5)';
    const armW = clamp(Number(b.armThickness) || 28, 18, 46);
    const legW = clamp(Number(b.legThickness) || 34, 22, 54);
    const sw = clamp(Number(b.shoulderHalfW) || 58, 38, 102);
    const cw = clamp(Number(b.chestHalfW) || 60, 38, 104);
    const ww = clamp(Number(b.waistHalfW) || 60, 36, 108);
    const sx = shoulder[0];
    const sy = shoulder[1];
    const hyHip = hip[1];
    const hipX = hip[0];

    const strokeLimb = (pts, width, col) => {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = outline;
      ctx.lineWidth = width + 5;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.stroke();

      ctx.strokeStyle = col;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.stroke();
      ctx.restore();
    };

    // 1. Thick proportional legs in real pants color!
    strokeLimb(lLegPts, legW, pantsCol);
    strokeLimb(rLegPts, legW, pantsCol);

    // Subtle leg highlight for chunky 3D look
    ctx.save();
    ctx.globalAlpha = 0.14;
    ctx.strokeStyle = '#ffffff';
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(4, legW * 0.22);
    [lLegPts, rLegPts].forEach((pts) => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0] - legW * 0.15, pts[0][1]);
      ctx.lineTo(pts[1][0] - legW * 0.15, pts[1][1]);
      ctx.lineTo(pts[2][0] - legW * 0.15, pts[2][1]);
      ctx.stroke();
    });
    ctx.restore();

    // 2. Real sneakers/shoes grounded at feet
    if (cfg.shoes !== false) {
      [lLegPts[2], rLegPts[2]].forEach(([fx, fy], idx) => {
        const dir = idx === 0 ? -8 : 8;
        ctx.save();
        ctx.fillStyle = shoeCol;
        ctx.strokeStyle = outline;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(fx + dir, fy + 4, Math.max(18, legW * 0.62), 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.roundRect(fx + dir - legW * 0.48, fy + 10, legW * 0.96, 5, 2.5);
        ctx.fill();
        ctx.restore();
      });
    }

    // 3. Neck connector (skin tone, proportional!)
    ctx.save();
    ctx.fillStyle = skin;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(sx - 14, hy + hr * 0.55, 28, Math.max(24, sy - (hy + hr * 0.45) + 12), 10);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 4. Arms emerging from wide shoulder sockets (chunky sleeves + forearm skin!)
    const drawThickArm = (pts, side) => {
      const sockX = sx + side * (sw * 0.78);
      const sockY = sy + 6;
      const armPath = [[sockX, sockY], pts[1], pts[2]];
      // Forearm skin
      strokeLimb(armPath, armW * 0.92, skin);
      // Sleeve covering upper arm (~65% down forearm for hoodie/jacket feel)
      const p0 = armPath[0];
      const p1 = armPath[1];
      const p2 = armPath[2];
      const slEnd = [p1[0] + (p2[0] - p1[0]) * 0.52, p1[1] + (p2[1] - p1[1]) * 0.52];
      strokeLimb([p0, p1, slEnd], armW * 1.08, topCol);
      return armPath[2];
    };
    const lWrist = drawThickArm(lArmPts, -1);
    const rWrist = drawThickArm(rArmPts, 1);

    // 5. Rounded volumetric torso matching exact photo build (NOT skinny!)
    ctx.save();
    ctx.fillStyle = topCol;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(sx - sw, sy + 6);
    ctx.quadraticCurveTo(sx, sy - 16, sx + sw, sy + 6);
    ctx.bezierCurveTo(sx + cw * 1.06, sy + (hyHip - sy) * 0.42, hipX + ww * 1.05, hyHip - 24, hipX + ww * 0.9, hyHip + 20);
    ctx.quadraticCurveTo(hipX, hyHip + 36, hipX - ww * 0.9, hyHip + 20);
    ctx.bezierCurveTo(hipX - ww * 1.05, hyHip - 24, sx - cw * 1.06, sy + (hyHip - sy) * 0.42, sx - sw, sy + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Volume shading (left light highlight + right shadow edge)
    ctx.save();
    ctx.clip();
    const grad = ctx.createLinearGradient(sx - ww, sy, sx + ww, sy);
    grad.addColorStop(0, 'rgba(255,255,255,0.18)');
    grad.addColorStop(0.32, 'rgba(255,255,255,0.03)');
    grad.addColorStop(0.75, 'rgba(0,0,0,0.04)');
    grad.addColorStop(1, 'rgba(0,0,0,0.24)');
    ctx.fillStyle = grad;
    ctx.fillRect(sx - 130, sy - 30, 260, hyHip - sy + 80);

    // Waist hem / belt line matching pants!
    ctx.fillStyle = pantsCol;
    ctx.fillRect(hipX - ww - 10, hyHip + 6, (ww + 10) * 2, 34);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(hipX - ww - 10, hyHip + 3, (ww + 10) * 2, 6);
    ctx.restore();

    // Collar neckline
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(sx, sy - 1, 17, 0.12, Math.PI - 0.12);
    ctx.stroke();
    ctx.restore();

    // Optional props callback before hands/head
    if (opts.onDrawProps) opts.onDrawProps(lWrist, rWrist);

    // 6. Chunky hands in real skin color
    const handR = Math.max(11, armW * 0.44);
    [lWrist, rWrist].forEach(([wx, wy]) => {
      ctx.save();
      ctx.fillStyle = skin;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(wx, wy, handR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // 7. Head: REAL Photo Cutout Face (optional!) OR stylized chunky twin head
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(headTilt || 0);
    ctx.translate(-hx, -hy);

    const headImg = assets?.headImg;
    const usePhotoHead = cfg.usePhotoHead !== false && headImg && headImg.complete && headImg.naturalWidth > 0;
    const effR = clamp(Number(b.headRadius) || hr, 42, 60);

    if (usePhotoHead) {
      // Soft halo/border around cropped real face
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(hx, hy, effR * 0.96, effR * 1.08, 0, 0, Math.PI * 2);
      ctx.fillStyle = skin;
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.drawImage(headImg, hx - effR * 1.05, hy - effR * 1.12, effR * 2.1, effR * 2.24);
      // Softly patch static photo mouth when talking so animated mouth looks super natural!
      if ((opts.speechLevel || 0) > 0.08) {
        const my = hy + effR * (clamp(Number(cfg.mouthYFrac ?? 0.73), 0.45, 0.9) - 0.5) * 1.95;
        ctx.fillStyle = skin;
        ctx.globalAlpha = 0.86;
        ctx.beginPath();
        ctx.ellipse(hx, my, effR * 0.34, effR * 0.19, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.strokeStyle = cfg.accentColor || '#10f59b';
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.restore();

      // Animated live mouth overlaid RIGHT at photo mouth position!
      const my = hy + effR * (clamp(Number(cfg.mouthYFrac ?? 0.73), 0.45, 0.9) - 0.5) * 1.95;
      drawLiveMouth(ctx, hx, my, effR, opts.speechLevel || 0, opts.vowelPhase || 0.5, cfg.accentColor || '#fb7185', true);
    } else {
      // Stylized chunky head matching real skin + hair!
      ctx.fillStyle = skin;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(hx, hy, effR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Hair cap sampled from photo
      ctx.fillStyle = hairCol;
      ctx.beginPath();
      ctx.arc(hx, hy - effR * 0.12, effR * 1.03, Math.PI * 1.02, Math.PI * 1.98);
      ctx.quadraticCurveTo(hx + effR * 0.4, hy - effR * 0.42, hx, hy - effR * 0.5);
      ctx.quadraticCurveTo(hx - effR * 0.4, hy - effR * 0.42, hx - effR * 1.02, hy - effR * 0.12);
      ctx.closePath();
      ctx.fill();

      // Crisp eyes (blink when opts.isBlinking)
      const eyeY = hy - effR * 0.08;
      const eox = effR * 0.33;
      if (opts.isBlinking) {
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        [-eox, eox].forEach((ox) => {
          ctx.beginPath();
          ctx.moveTo(hx + ox - 7, eyeY);
          ctx.lineTo(hx + ox + 7, eyeY);
          ctx.stroke();
        });
      } else {
        [-eox, eox].forEach((ox) => {
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = 'rgba(15,23,42,0.45)';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(hx + ox, eyeY, 8.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(hx + ox + (opts.lookX || 0), eyeY + (opts.lookY || 0), 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(hx + ox - 1.5, eyeY - 1.8, 1.8, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      drawLiveMouth(ctx, hx, hy + effR * 0.40, effR, opts.speechLevel || 0, opts.vowelPhase || 0.5, cfg.accentColor || '#ef4444', false);
    }

    ctx.restore();
    return { lWrist, rWrist };
  }

  function drawLiveMouth(ctx, mx, my, hr, talkLvl, vowelPhase, accentColor, isPhotoOverlay) {
    ctx.save();
    ctx.lineCap = 'round';
    if (talkLvl > 0.08) {
      const sc = isPhotoOverlay ? hr / 52 : hr / 44;
      const openH = (4 + talkLvl * 14 * (0.65 + 0.35 * vowelPhase)) * sc;
      const openW = (10 + (1 - vowelPhase * 0.42) * 10 * (0.5 + talkLvl * 0.5)) * sc;
      ctx.fillStyle = '#1f1014';
      ctx.strokeStyle = isPhotoOverlay ? '#e11d48' : '#0f172a';
      ctx.lineWidth = isPhotoOverlay ? 2.5 : 3.5;
      ctx.beginPath();
      ctx.ellipse(mx, my, openW, openH, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Teeth strip on wide open vowels
      if (openH > 7) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(mx, my - openH * 0.52, openW * 0.62, Math.max(2, openH * 0.22), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.ellipse(mx, my + openH * 0.42, openW * 0.52, openH * 0.34, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (!isPhotoOverlay) {
      ctx.strokeStyle = accentColor || '#0f172a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(mx, my - 7, 13, Math.PI * 0.2, Math.PI * 0.8);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Render full background-removed photo body puppet with moving IK arms + live mouth!
   */
  function drawPhotoCutoutPuppet(ctx, cfg, shoulder, hip, lArmPts, rArmPts, hx, hy, assets = {}, opts = {}) {
    const bodyImg = assets?.bodyImg;
    if (!bodyImg || !bodyImg.complete || !bodyImg.naturalWidth) {
      return drawProportionalBody(ctx, cfg, shoulder, hip, lArmPts, rArmPts, [hip, [166, 372], [156, 456]], [hip, [234, 372], [244, 456]], hx, hy, 48, 0, assets, opts);
    }

    const b = cfg.bodyBuild || {};
    const topCol = cfg.outfitColor || '#3b82f6';
    const skin = cfg.skinColor || '#f1c2a2';
    const armW = clamp(Number(b.armThickness) || 26, 18, 42);
    const shSpan = clamp(Number(b.photoShoulderSpan) || 64, 42, 118);
    const shY = clamp(Number(b.shoulderNormY) || 168, 120, 240);

    // Draw background-removed FULL photo body gently breathing/swaying
    ctx.save();
    ctx.drawImage(bodyImg, 0, 0, 400, 500);
    ctx.restore();

    // Articulated moving IK arms emerging from shoulders!
    const drawArm = (pts, side) => {
      const start = [200 + side * shSpan, shY];
      const path = [start, pts[1], pts[2]];
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(15,23,42,0.45)';
      ctx.lineWidth = armW + 4;
      ctx.beginPath();
      ctx.moveTo(path[0][0], path[0][1]);
      ctx.lineTo(path[1][0], path[1][1]);
      ctx.lineTo(path[2][0], path[2][1]);
      ctx.stroke();

      ctx.strokeStyle = skin;
      ctx.lineWidth = armW * 0.9;
      ctx.stroke();

      const slEnd = [path[1][0] + (path[2][0] - path[1][0]) * 0.45, path[1][1] + (path[2][1] - path[1][1]) * 0.45];
      ctx.strokeStyle = topCol;
      ctx.lineWidth = armW * 1.06;
      ctx.beginPath();
      ctx.moveTo(path[0][0], path[0][1]);
      ctx.lineTo(path[1][0], path[1][1]);
      ctx.lineTo(slEnd[0], slEnd[1]);
      ctx.stroke();

      // Hand
      ctx.fillStyle = skin;
      ctx.strokeStyle = 'rgba(15,23,42,0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(path[2][0], path[2][1], Math.max(10, armW * 0.42), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return path[2];
    };
    const lWrist = drawArm(lArmPts, -1);
    const rWrist = drawArm(rArmPts, 1);

    if (opts.onDrawProps) opts.onDrawProps(lWrist, rWrist);

    // Live animated lip-sync mouth directly on the photo's mouth!
    const mx = Number(b.mouthNormX) || 200;
    const my = Number(b.mouthNormY) || 108;
    if ((opts.speechLevel || 0) > 0.08) {
      ctx.save();
      ctx.fillStyle = skin;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.ellipse(mx, my, 16, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawLiveMouth(ctx, mx, my, 46, opts.speechLevel || 0, opts.vowelPhase || 0.5, cfg.accentColor || '#fb7185', true);
    return { lWrist, rWrist };
  }

  global.PhotoPuppet = {
    analyzePhoto,
    drawProportionalBody,
    drawPhotoCutoutPuppet,
  };
})(window);
