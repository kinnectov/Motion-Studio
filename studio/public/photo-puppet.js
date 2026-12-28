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

  function medianColor(samples, fallback = '#eab696') {
    if (!samples.length) return fallback;
    const rs = samples.map((c) => c[0]).sort((a, b) => a - b);
    const gs = samples.map((c) => c[1]).sort((a, b) => a - b);
    const bs = samples.map((c) => c[2]).sort((a, b) => a - b);
    const m = Math.floor(samples.length / 2);
    return rgbToHex(rs[m], gs[m], bs[m]);
  }

  function removeBackground(imgData, w, h, threshold = 24, enabled = true) {
    const d = imgData.data;
    const total = w * h;
    const mask = new Uint8Array(total);

    if (!enabled) {
      for (let i = 0; i < total; i++) mask[i] = d[i * 4 + 3] > 28 ? 1 : 0;
      return mask;
    }

    // Respect existing transparent PNG alpha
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

    for (let i = 0; i < total; i++) {
      if (isBg[i]) {
        d[i * 4 + 3] = 0;
        mask[i] = 0;
      } else {
        mask[i] = d[i * 4 + 3] > 28 ? 1 : 0;
      }
    }

    // Soft 1px edge feathering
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

  function findRuns(mask, w, y, xLo, xHi) {
    const runs = [];
    let start = -1;
    for (let x = xLo; x <= xHi; x++) {
      if (mask[y * w + x]) {
        if (start < 0) start = x;
      } else if (start >= 0) {
        runs.push({ start, end: x - 1, len: x - start, center: (start + x - 1) / 2 });
        start = -1;
      }
    }
    if (start >= 0) {
      runs.push({ start, end: xHi, len: xHi - start + 1, center: (start + xHi) / 2 });
    }
    return runs;
  }

  function medianNum(arr, fallback) {
    if (!arr.length) return fallback;
    const s = [...arr].sort((a, b) => a - b);
    return s[Math.floor(s.length / 2)];
  }

  /**
   * Sample local cheek skin around the mouth position so speaking overlay blends naturally
   * without touching the rest of the original photo!
   */
  function sampleMouthCheekColor(data, w, h, mx, my, fallback = '#eab696') {
    const cols = [];
    const offsets = [
      [-18, -6], [-14, -10], [18, -6], [14, -10],
      [-20, 2], [20, 2], [0, -14],
    ];
    offsets.forEach(([ox, oy]) => {
      const px = clamp(Math.round(mx + ox), 0, w - 1);
      const py = clamp(Math.round(my + oy), 0, h - 1);
      const o = (py * w + px) * 4;
      if (data[o + 3] > 180) {
        const r = data[o];
        const g = data[o + 1];
        const b = data[o + 2];
        const luma = 0.3 * r + 0.59 * g + 0.11 * b;
        if (luma > 55 && luma < 248) cols.push([r, g, b]);
      }
    });
    return medianColor(cols, fallback);
  }

  /**
   * Clean Real-Person Photo Cutout & Arm-Layer Splitter (NO cartoon stickman edits!).
   * Produces:
   * - photoFullDataUrl: untouched background-removed person
   * - photoBodyDataUrl: person torso/head/legs with real arms cleanly separated (no double arms!)
   * - photoLeftArmDataUrl / photoRightArmDataUrl: REAL photo arm cutouts pivoting at shoulders
   */
  function analyzePhoto(img, opts = {}) {
    const threshold = clamp(Number(opts.threshold ?? 24), 6, 95);
    const removeBg = opts.removeBg !== false;
    const moveArms = opts.moveArms !== false;
    const moveMouth = opts.moveMouth !== false;
    const mouthYFrac = clamp(Number(opts.mouthYFrac ?? 0.145), 0.04, 0.30);
    const mouthXOffset = clamp(Number(opts.mouthXOffset ?? 0), -0.15, 0.15);
    const mouthScale = clamp(Number(opts.mouthScale ?? 1.0), 0.5, 2.0);
    const torsoSplitMult = clamp(Number(opts.torsoSplitMult ?? 1.0), 0.65, 1.45);

    const maxDim = 560;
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

    // Tight foreground bounding box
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
    if (fgTotal < w * h * 0.01 || maxY <= minY + 12 || maxX <= minX + 8) {
      minX = 0; minY = 0; maxX = w - 1; maxY = h - 1;
      mask.fill(1);
    }

    const bw = maxX - minX + 1;
    const bh = maxY - minY + 1;

    // Normalize untouched person onto 400x500 canvas (feet at y=476)
    const fullCanvas = document.createElement('canvas');
    fullCanvas.width = 400;
    fullCanvas.height = 500;
    const fctx = fullCanvas.getContext('2d', { willReadFrequently: true });
    const fitH = 440;
    const fitW = 368;
    const bScale = Math.min(fitW / bw, fitH / bh);
    const dw = bw * bScale;
    const dh = bh * bScale;
    const dx = 200 - dw / 2;
    const dy = 476 - dh;
    fctx.drawImage(work, minX, minY, bw, bh, dx, dy, dw, dh);

    const fullData = fctx.getImageData(0, 0, 400, 500);
    const fd = fullData.data;
    const normMask = new Uint8Array(400 * 500);
    for (let i = 0; i < 400 * 500; i++) {
      normMask[i] = fd[i * 4 + 3] > 35 ? 1 : 0;
    }

    // Measure normalized head center & torso core on 400x500 grid
    const headY0 = Math.round(dy + dh * 0.06);
    const headY1 = Math.round(dy + dh * 0.17);
    const headCenters = [];
    for (let y = headY0; y <= headY1; y++) {
      const runs = findRuns(normMask, 400, clamp(y, 0, 499), 0, 399);
      if (runs.length) {
        runs.sort((a, b) => b.len - a.len);
        headCenters.push(runs[0].center);
      }
    }
    const centerX = Math.round(medianNum(headCenters, 200));

    // Measure core torso width across chest/mid-torso (36-52%) so curved belly/hips stay on body!
    const waistY0 = Math.round(dy + dh * 0.36);
    const waistY1 = Math.round(dy + dh * 0.52);
    const coreHalfWidths = [];
    for (let y = waistY0; y <= waistY1; y++) {
      const runs = findRuns(normMask, 400, clamp(y, 0, 499), 0, 399);
      const midRun = runs.find((r) => r.start <= centerX && r.end >= centerX) || runs.sort((a, b) => b.len - a.len)[0];
      if (midRun && midRun.len >= 24) {
        coreHalfWidths.push(midRun.len / 2);
      }
    }
    // Check shoulder span at upper torso (24-28%)
    const shY0 = Math.round(dy + dh * 0.24);
    const shY1 = Math.round(dy + dh * 0.30);
    let maxSpanLeft = 0;
    let maxSpanRight = 0;
    for (let y = shY0; y <= shY1; y++) {
      const runs = findRuns(normMask, 400, clamp(y, 0, 499), 0, 399);
      if (!runs.length) continue;
      maxSpanLeft = Math.max(maxSpanLeft, centerX - runs[0].start);
      maxSpanRight = Math.max(maxSpanRight, runs[runs.length - 1].end - centerX);
    }

    const rawTorsoHalf = medianNum(coreHalfWidths, Math.max(38, Math.min(maxSpanLeft, maxSpanRight) * 0.64));
    const torsoHalfW = clamp(rawTorsoHalf * torsoSplitMult, 34, 96);
    const shoulderY = clamp(Math.round(dy + dh * 0.265), 80, 290);
    const armTopY = clamp(Math.round(dy + dh * 0.20), 60, shoulderY);
    const armBotY = clamp(Math.round(dy + dh * 0.66), shoulderY + 60, 460);

    // Build exact real-pixel layers: Body (arms removed cleanly) + Left Arm + Right Arm!
    const bodyData = new ImageData(new Uint8ClampedArray(fd), 400, 500);
    const lArmData = new ImageData(400, 500);
    const rArmData = new ImageData(400, 500);
    let lArmPixels = 0;
    let rArmPixels = 0;

    // Track actual shoulder pivot centers at shoulderY
    const lPivotX = clamp(Math.round(centerX - torsoHalfW * 0.90), 40, centerX - 24);
    const rPivotX = clamp(Math.round(centerX + torsoHalfW * 0.90), centerX + 24, 360);
    const lPivotY = shoulderY + 12;
    const rPivotY = shoulderY + 12;

    if (moveArms) {
      for (let y = armTopY; y <= armBotY; y++) {
        if (y < 0 || y >= 500) continue;
        const runs = findRuns(normMask, 400, y, 0, 399);
        if (!runs.length) continue;

        // Identify the central torso run containing centerX
        const midRun = runs.find((r) => r.start - 4 <= centerX && r.end + 4 >= centerX);
        // Taper split slightly inward below shoulders for clean armpit cut
        const yProg = (y - armTopY) / Math.max(1, armBotY - armTopY);
        const splitHalf = torsoHalfW * (yProg < 0.16 ? 1.12 - yProg * 0.7 : 0.96);
        const cutL = Math.round(centerX - splitHalf);
        const cutR = Math.round(centerX + splitHalf);

        for (let x = 0; x < 400; x++) {
          const idx = y * 400 + x;
          if (!normMask[idx]) continue;
          const o = idx * 4;

          let side = null; // 'L' | 'R'
          if (midRun) {
            if (x < midRun.start && x < centerX - 18) side = 'L';
            else if (x > midRun.end && x > centerX + 18) side = 'R';
          }
          if (!side && yProg >= 0.08) {
            if (x < cutL) side = 'L';
            else if (x > cutR) side = 'R';
          }

          if (side === 'L') {
            lArmData.data[o] = fd[o];
            lArmData.data[o + 1] = fd[o + 1];
            lArmData.data[o + 2] = fd[o + 2];
            lArmData.data[o + 3] = fd[o + 3];
            lArmPixels++;
            // Remove from body cleanly (no double arm!)
            bodyData.data[o + 3] = 0;
          } else if (side === 'R') {
            rArmData.data[o] = fd[o];
            rArmData.data[o + 1] = fd[o + 1];
            rArmData.data[o + 2] = fd[o + 2];
            rArmData.data[o + 3] = fd[o + 3];
            rArmPixels++;
            bodyData.data[o + 3] = 0;
          } else {
            // Copy small overlapping shoulder socket cap into arm layer so rotation leaves ZERO gap!
            const dl = Math.hypot(x - lPivotX, y - lPivotY);
            if (dl <= 18 && x <= centerX - 18) {
              lArmData.data[o] = fd[o];
              lArmData.data[o + 1] = fd[o + 1];
              lArmData.data[o + 2] = fd[o + 2];
              lArmData.data[o + 3] = Math.round(fd[o + 3] * clamp(1 - dl / 20, 0.25, 1));
            }
            const dr = Math.hypot(x - rPivotX, y - rPivotY);
            if (dr <= 18 && x >= centerX + 18) {
              rArmData.data[o] = fd[o];
              rArmData.data[o + 1] = fd[o + 1];
              rArmData.data[o + 2] = fd[o + 2];
              rArmData.data[o + 3] = Math.round(fd[o + 3] * clamp(1 - dr / 20, 0.25, 1));
            }
          }
        }
      }
    }

    const bodyCanvas = document.createElement('canvas');
    bodyCanvas.width = 400; bodyCanvas.height = 500;
    bodyCanvas.getContext('2d').putImageData(bodyData, 0, 0);

    const lArmCanvas = document.createElement('canvas');
    lArmCanvas.width = 400; lArmCanvas.height = 500;
    lArmCanvas.getContext('2d').putImageData(lArmData, 0, 0);

    const rArmCanvas = document.createElement('canvas');
    rArmCanvas.width = 400; rArmCanvas.height = 500;
    rArmCanvas.getContext('2d').putImageData(rArmData, 0, 0);

    // Exact mouth coordinates on 400x500 canvas + natural cheek skin sample right beside mouth
    const mouthNormX = Math.round(centerX + mouthXOffset * dh);
    const mouthNormY = Math.round(dy + dh * mouthYFrac);
    const cheekSkin = sampleMouthCheekColor(fd, 400, 500, mouthNormX, mouthNormY, '#eab696');
    const hasSplitArms = moveArms && lArmPixels >= 80 && rArmPixels >= 80;

    return {
      photoFullDataUrl: fullCanvas.toDataURL('image/png'),
      photoBodyDataUrl: hasSplitArms ? bodyCanvas.toDataURL('image/png') : fullCanvas.toDataURL('image/png'),
      photoLeftArmDataUrl: hasSplitArms ? lArmCanvas.toDataURL('image/png') : null,
      photoRightArmDataUrl: hasSplitArms ? rArmCanvas.toDataURL('image/png') : null,
      stats: {
        hasSplitArms,
        lArmPixels,
        rArmPixels,
        fgPercent: Math.round((fgTotal / (w * h)) * 100),
        bodyW: Math.round(dw),
        bodyH: Math.round(dh),
      },
      config: {
        isPhotoStickman: true,
        renderMode: 'real-person',
        moveArms,
        moveMouth,
        hasSplitArms,
        skinColor: cheekSkin,
        bodyColor: cheekSkin,
        accentColor: '#10f59b',
        mouthYFrac,
        mouthXOffset,
        mouthScale,
        torsoSplitMult,
        bodyBuild: {
          centerX,
          footY: 476,
          lPivotX,
          lPivotY,
          rPivotX,
          rPivotY,
          mouthNormX,
          mouthNormY,
          mouthBaseR: clamp(Math.round(dh * 0.036 * mouthScale), 8, 28),
        },
      },
    };
  }

  /**
   * Renders the UNTOUCHED real person from the photo, with natural breathing,
   * real-arm rotation around shoulders (NO cartoon arms / NO extra edits!),
   * and natural lip-sync mouth movement ONLY while talking!
   */
  function drawRealPerson(ctx, cfg, localTime, globalTime, action, assets = {}, speechInfo = {}) {
    const b = cfg.bodyBuild || {};
    const bodyImg = assets?.bodyImg || assets?.fullImg;
    const fullImg = assets?.fullImg || assets?.bodyImg;
    const lArmImg = assets?.leftArmImg;
    const rArmImg = assets?.rightArmImg;
    const baseImg = (cfg.hasSplitArms && lArmImg?.complete && rArmImg?.complete && bodyImg?.complete) ? bodyImg : fullImg;
    if (!baseImg || !baseImg.complete || !baseImg.naturalWidth) return;

    const lvl = speechInfo?.level || 0;
    const vowelPhase = speechInfo?.vowelPhase ?? 0.5;
    const talkOn = cfg.moveMouth !== false && lvl > 0.08;
    const sway = Math.sin(globalTime * 1.9) * 0.012 + lvl * Math.sin(globalTime * 5.2) * 0.008;
    const breath = 1 + Math.sin(globalTime * 2.5) * 0.009;
    const footY = Number(b.footY) || 476;
    const cx = Number(b.centerX) || 200;

    // Gentle vertical bounce only on celebrate / loud syllables
    const jumpY = action === 'celebrate' ? -Math.abs(Math.sin(globalTime * 5.4)) * 16 : -lvl * 3.5 * Math.abs(Math.sin(globalTime * 10));

    ctx.save();
    // Anchor at feet so the person stays firmly grounded!
    ctx.translate(cx, footY + jumpY);
    ctx.rotate(sway);
    ctx.scale(2 - breath, breath);
    ctx.translate(-cx, -footY);

    // 1. REAL photo arms drawn BEHIND torso with shoulder overlap (zero armpit seam on rotation!)
    if (cfg.moveArms !== false && cfg.hasSplitArms && lArmImg?.complete && lArmImg.naturalWidth > 0 && rArmImg?.complete && rArmImg.naturalWidth > 0) {
      let lAng = Math.sin(globalTime * 3.2) * (0.06 + lvl * 0.14);
      let rAng = -Math.sin(globalTime * 3.6 + 0.8) * (0.06 + lvl * 0.14);

      if (action === 'wave') {
        rAng = -0.32 + Math.sin(globalTime * 8.5) * 0.18;
        lAng = 0.05 + Math.sin(globalTime * 2.6) * 0.04;
      } else if (action === 'pointer' || action === 'chalk') {
        rAng = -0.26 + Math.sin(globalTime * 4.5) * 0.10;
        lAng = 0.07 + Math.cos(globalTime * 3.2) * 0.06;
      } else if (action === 'celebrate') {
        lAng = 0.28 + Math.sin(globalTime * 6.5) * 0.14;
        rAng = -0.28 - Math.sin(globalTime * 6.5) * 0.14;
      } else if (action === 'think') {
        rAng = -0.18 + Math.sin(globalTime * 2.2) * 0.05;
        lAng = 0.02;
      }

      const lpx = Number(b.lPivotX) || 140;
      const lpy = Number(b.lPivotY) || 165;
      ctx.save();
      ctx.translate(lpx, lpy);
      ctx.rotate(lAng);
      ctx.translate(-lpx, -lpy);
      ctx.drawImage(lArmImg, 0, 0, 400, 500);
      ctx.restore();

      const rpx = Number(b.rPivotX) || 260;
      const rpy = Number(b.rPivotY) || 165;
      ctx.save();
      ctx.translate(rpx, rpy);
      ctx.rotate(rAng);
      ctx.translate(-rpx, -rpy);
      ctx.drawImage(rArmImg, 0, 0, 400, 500);
      ctx.restore();
    }

    // 2. REAL photo torso, head, legs, clothes — untouched!
    ctx.drawImage(baseImg, 0, 0, 400, 500);

    // 3. Natural animated mouth ONLY when actively talking (exact original face when silent!)
    if (talkOn) {
      const mx = Number(b.mouthNormX) || cx;
      const my = Number(b.mouthNormY) || 105;
      const mr = clamp(Number(b.mouthBaseR) || 13, 8, 28);
      const openW = mr * (0.78 + (1 - vowelPhase * 0.35) * 0.38 * (0.5 + lvl * 0.5));
      const openH = mr * (0.28 + lvl * 0.68 * (0.62 + 0.38 * vowelPhase));
      const skin = cfg.skinColor || '#eab696';

      // Soft feathered cheek-matched skin blend over static closed mouth
      ctx.save();
      const grad = ctx.createRadialGradient(mx, my, openW * 0.3, mx, my, openW * 1.45);
      grad.addColorStop(0, skin);
      grad.addColorStop(0.72, skin);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(mx, my, openW * 1.45, openH * 1.45 + 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Dark natural inner mouth cavity
      ctx.fillStyle = '#2a1216';
      ctx.strokeStyle = 'rgba(130, 52, 58, 0.72)';
      ctx.lineWidth = Math.max(1.5, mr * 0.14);
      ctx.beginPath();
      ctx.ellipse(mx, my, openW, openH, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Subtle upper teeth & tongue on wider vowels
      if (openH > 5) {
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.beginPath();
        ctx.ellipse(mx, my - openH * 0.52, openW * 0.62, Math.max(1.5, openH * 0.2), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#c96b75';
        ctx.beginPath();
        ctx.ellipse(mx, my + openH * 0.42, openW * 0.5, openH * 0.32, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  global.PhotoPuppet = {
    analyzePhoto,
    drawRealPerson,
  };
})(window);
