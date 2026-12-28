(function (global) {
  'use strict';

  const EXTRA_TYPES = [
    'vs',
    'before-after',
    'quote',
    'timeline',
    'progress',
    'donut',
    'bars',
    'funnel',
    'podium',
    'pros-cons',
    'myth-fact',
    'rating',
    'pricing',
    'alert',
    'poll',
    'checklist',
    'notification',
    'kpi-grid',
    'calendar',
    'code',
    'phone',
    'roadmap',
    'cta',
  ];

  function drawHeader(ctx, scene, innerX, innerY, innerW, u, theme, tHighlight, h, maxLines = 2) {
    let cy = innerY;
    if (scene.pill) {
      const pr = h.drawPill(ctx, scene.pill, innerX, cy, Math.round(u * 0.019), theme);
      cy += pr.h + Math.round(u * 0.018);
    }
    const tFs = Math.round(Math.min(innerW * 0.056, u * 0.04));
    cy += h.drawRichText(ctx, scene.title || '', innerX, cy, innerW, tFs, 800, tFs * 1.15, theme, {
      maxLines,
      highlightProgress: tHighlight,
    });
    cy += Math.round(u * 0.02);
    return cy;
  }

  function softGlowCard(ctx, x, y, w, h, r, fill, stroke, lineW, rr, glowCol = null, glowBlur = 16) {
    ctx.save();
    if (glowCol) {
      ctx.shadowColor = glowCol;
      ctx.shadowBlur = glowBlur;
    }
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineW;
    rr(ctx, x, y, w, h, r);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.stroke();
    ctx.restore();
  }

  function drawExtraBlock(ctx, box, scene, localTime, duration, theme, u, h) {
    const type = scene.type;
    const d = scene.data || {};
    const { rr, drawPill, drawRichText, wrapPlainLines, clamp01, easeOutCubic, easeOutQuint, easeOutBack, FONT_DISPLAY, FONT_MONO } = h;
    const { x, y, w, h: boxH } = box;
    const pad = Math.round(Math.min(w, boxH) * 0.08);
    const innerX = x + pad;
    const innerY = y + pad;
    const innerW = w - pad * 2;
    const innerH = boxH - pad * 2;
    const tHighlight = easeOutCubic((localTime - 0.28) / 0.52);
    const tDetail = easeOutCubic((localTime - 0.14) / 0.48);

    // 1. VS Battle
    if (type === 'vs') {
      const cy = drawHeader(ctx, scene, innerX, innerY, innerW, u, theme, tHighlight, h, 2);
      const areaH = Math.max(120, innerY + innerH - cy);
      const gap = Math.round(u * 0.028);
      const colW = (innerW - gap) / 2;
      const winRight = d.winner !== 'left';
      const pL = easeOutBack((localTime - 0.12) / 0.45);
      const pR = easeOutBack((localTime - 0.26) / 0.45);

      const drawSide = (sx, title, sub, isWin, p, tint) => {
        ctx.save();
        ctx.globalAlpha = clamp01(p);
        const cx = sx + colW / 2;
        const mcy = cy + areaH / 2;
        ctx.translate(cx, mcy);
        ctx.scale(0.9 + 0.1 * p, 0.9 + 0.1 * p);
        softGlowCard(
          ctx,
          -colW / 2,
          -areaH / 2,
          colW,
          areaH,
          Math.round(u * 0.024),
          isWin ? (theme.isLight ? theme.accentSoft : theme.resultBg) : theme.cardBg2,
          isWin ? theme.accent : tint,
          isWin ? 3 : 2,
          rr,
          isWin && !theme.isLight ? theme.accentSoft : null,
          24
        );
        if (isWin) {
          ctx.font = `800 ${Math.round(u * 0.017)}px ${FONT_MONO}`;
          ctx.fillStyle = theme.accent;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('★ ПОБЕДА', 0, -areaH * 0.3);
        }
        ctx.font = `900 ${Math.round(Math.min(colW * 0.115, u * 0.032))}px ${FONT_DISPLAY}`;
        ctx.fillStyle = isWin ? theme.resultText : theme.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const lines = wrapPlainLines(ctx, title || '', colW - 62, 2);
        lines.forEach((ln, li) => ctx.fillText(ln, 0, -areaH * 0.04 + (li - (lines.length - 1) / 2) * (u * 0.038)));

        ctx.font = `600 ${Math.round(u * 0.02)}px ${FONT_DISPLAY}`;
        ctx.fillStyle = theme.muted;
        const slines = wrapPlainLines(ctx, sub || '', colW - 56, 2);
        slines.forEach((ln, li) => ctx.fillText(ln, 0, areaH * 0.27 + (li - (slines.length - 1) / 2) * (u * 0.026)));
        ctx.restore();
      };

      drawSide(innerX, d.leftTitle || 'Старый путь', d.leftSub || '', !winRight, pL, theme.subtle);
      drawSide(innerX + colW + gap, d.rightTitle || 'Система', d.rightSub || '', winRight, pR, theme.subtle);

      // Center VS badge
      const vp = easeOutBack((localTime - 0.34) / 0.42);
      const vr = Math.round(u * 0.033);
      ctx.save();
      ctx.translate(innerX + innerW / 2, cy + areaH / 2);
      ctx.rotate(-0.12);
      ctx.scale(vp, vp);
      ctx.fillStyle = theme.accent2;
      ctx.strokeStyle = theme.bgBase;
      ctx.lineWidth = 4;
      ctx.shadowColor = theme.accent2;
      ctx.shadowBlur = 22;
      ctx.beginPath();
      ctx.arc(0, 0, vr, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.stroke();
      ctx.font = `900 ${Math.round(vr * 0.72)}px ${FONT_DISPLAY}`;
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('VS', 0, 1);
      ctx.restore();
      return true;
    }

    // 2. Before / After
    if (type === 'before-after') {
      const cy = drawHeader(ctx, scene, innerX, innerY, innerW, u, theme, tHighlight, h, 2);
      const areaH = Math.max(120, innerY + innerH - cy);
      const arrowH = Math.round(u * 0.042);
      const cardH = Math.round((areaH - arrowH) / 2);
      const p1 = easeOutCubic((localTime - 0.1) / 0.4);
      const p2 = easeOutBack((localTime - 0.35) / 0.45);

      // Before
      ctx.save();
      ctx.globalAlpha = p1;
      ctx.translate(-(1 - p1) * 26, 0);
      softGlowCard(ctx, innerX, cy, innerW, cardH, Math.round(u * 0.022), theme.cardBg2, 'rgba(239,68,68,0.45)', 2.2, rr);
      drawPill(ctx, d.beforeLabel || 'ДО', innerX + 20, cy + 16, Math.round(u * 0.017), theme, {
        bg: 'rgba(239,68,68,0.18)',
        border: 'rgba(239,68,68,0.5)',
        color: '#fca5a5',
        dotColor: '#ef4444',
        uppercase: true,
      });
      ctx.font = `700 ${Math.round(Math.min(innerW * 0.048, u * 0.032))}px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.muted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const bl = wrapPlainLines(ctx, d.beforeText || '', innerW - 44, 2);
      bl.forEach((ln, li) => ctx.fillText(ln, innerX + 22, cy + cardH * 0.66 + (li - (bl.length - 1) / 2) * (u * 0.036)));
      ctx.restore();

      // Down arrow
      ctx.save();
      ctx.globalAlpha = p2;
      ctx.font = `900 ${Math.round(u * 0.034)}px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.accent;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('↓', innerX + innerW / 2, cy + cardH + arrowH / 2);
      ctx.restore();

      // After
      const y2 = cy + cardH + arrowH;
      ctx.save();
      ctx.globalAlpha = clamp01(p2);
      ctx.translate(innerX + innerW / 2, y2 + cardH / 2);
      ctx.scale(0.92 + 0.08 * p2, 0.92 + 0.08 * p2);
      softGlowCard(ctx, -innerW / 2, -cardH / 2, innerW, cardH, Math.round(u * 0.022), theme.resultBg, theme.accent, 2.8, rr, theme.isLight ? null : theme.accentSoft, 22);
      drawPill(ctx, d.afterLabel || 'ПОСЛЕ', -innerW / 2 + 20, -cardH / 2 + 16, Math.round(u * 0.017), theme, {
        bg: theme.accent,
        border: theme.accent,
        color: theme.accentText,
        dotColor: theme.accentText,
        uppercase: true,
      });
      ctx.font = `800 ${Math.round(Math.min(innerW * 0.052, u * 0.035))}px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.resultText;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const al = wrapPlainLines(ctx, d.afterText || '', innerW - 44, 2);
      al.forEach((ln, li) => ctx.fillText(ln, -innerW / 2 + 22, cardH * 0.16 + (li - (al.length - 1) / 2) * (u * 0.038)));
      ctx.restore();
      return true;
    }

    // 3. Quote
    if (type === 'quote') {
      ctx.save();
      ctx.font = `900 ${Math.round(u * 0.17)}px Georgia, serif`;
      ctx.fillStyle = theme.accent;
      ctx.globalAlpha = 0.35;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('“', innerX - 6, innerY - Math.round(u * 0.03));
      ctx.restore();

      const qY = innerY + Math.round(u * 0.085);
      const qFs = Math.round(Math.min(innerW * 0.062, u * 0.044));
      ctx.save();
      ctx.globalAlpha = tDetail;
      ctx.font = `700 italic ${qFs}px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const ql = wrapPlainLines(ctx, d.quote || scene.title || '', innerW, 5);
      ql.forEach((ln, li) => ctx.fillText(ln, innerX, qY + li * (qFs * 1.32)));
      ctx.restore();

      const footY = innerY + innerH - Math.round(u * 0.065);
      ctx.save();
      ctx.fillStyle = theme.accent;
      rr(ctx, innerX, footY, Math.round(innerW * 0.22 * tHighlight), 6, 3);
      ctx.fill();
      ctx.font = `800 ${Math.round(u * 0.025)}px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(`— ${d.author || 'Главная мысль'}`, innerX, footY + 14);
      if (d.role) {
        ctx.font = `500 ${Math.round(u * 0.02)}px ${FONT_MONO}`;
        ctx.fillStyle = theme.muted;
        ctx.fillText(d.role, innerX, footY + 14 + Math.round(u * 0.032));
      }
      ctx.restore();
      return true;
    }

    // 4. Timeline
    if (type === 'timeline') {
      const cy = drawHeader(ctx, scene, innerX, innerY, innerW, u, theme, tHighlight, h, 2);
      const items = Array.isArray(d.items) && d.items.length ? d.items.slice(0, 4) : [];
      const areaH = Math.max(120, innerY + innerH - cy);
      const stepH = areaH / Math.max(1, items.length);
      const spineX = innerX + Math.round(u * 0.026);
      const lineP = easeOutCubic((localTime - 0.1) / 0.7);

      // Vertical spine
      ctx.save();
      ctx.strokeStyle = theme.subtle;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(spineX, cy + stepH * 0.45);
      ctx.lineTo(spineX, cy + (items.length - 0.55) * stepH);
      ctx.stroke();

      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(spineX, cy + stepH * 0.45);
      ctx.lineTo(spineX, cy + stepH * 0.45 + Math.max(0, items.length - 1) * stepH * lineP);
      ctx.stroke();
      ctx.restore();

      items.forEach((it, i) => {
        const my = cy + i * stepH + stepH * 0.45;
        const p = easeOutBack((localTime - 0.14 - i * 0.14) / 0.4);
        ctx.save();
        ctx.globalAlpha = clamp01(p);
        ctx.fillStyle = theme.accent;
        if (!theme.isLight) {
          ctx.shadowColor = theme.accent;
          ctx.shadowBlur = 16;
        }
        ctx.beginPath();
        ctx.arc(spineX, my, Math.round(u * 0.014) * clamp01(p), 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        const tx = spineX + Math.round(u * 0.04);
        ctx.font = `800 ${Math.round(u * 0.019)}px ${FONT_MONO}`;
        ctx.fillStyle = theme.accent;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(String(it.tag || `ЭТАП ${i + 1}`).toUpperCase(), tx, my - 3);
        ctx.font = `700 ${Math.round(Math.min(innerW * 0.048, u * 0.03))}px ${FONT_DISPLAY}`;
        ctx.fillStyle = theme.text;
        ctx.textBaseline = 'top';
        ctx.fillText(it.title || '', tx, my + 2, innerW - (tx - innerX));
        ctx.restore();
      });
      return true;
    }

    // 5. Progress Bars
    if (type === 'progress') {
      const cy = drawHeader(ctx, scene, innerX, innerY, innerW, u, theme, tHighlight, h, 2);
      const bars = Array.isArray(d.bars) && d.bars.length ? d.bars.slice(0, 4) : [];
      const areaH = Math.max(120, innerY + innerH - cy);
      const rowH = areaH / Math.max(1, bars.length);

      bars.forEach((b, i) => {
        const val = Math.max(0, Math.min(100, Number(b.value) || 0));
        const p = easeOutQuint((localTime - 0.14 - i * 0.12) / 0.72);
        const by = cy + i * rowH + rowH * 0.18;
        const barH = Math.max(18, Math.round(rowH * 0.3));
        const fillW = Math.max(barH, innerW * ((val * p) / 100));

        ctx.save();
        ctx.font = `700 ${Math.round(u * 0.024)}px ${FONT_DISPLAY}`;
        ctx.fillStyle = theme.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'bottom';
        ctx.fillText(b.label || '', innerX, by + barH * 0.02 - 8, innerW * 0.72);

        ctx.font = `900 ${Math.round(u * 0.026)}px ${FONT_MONO}`;
        ctx.fillStyle = theme.accent;
        ctx.textAlign = 'right';
        ctx.fillText(`${Math.round(val * p)}%`, innerX + innerW, by + barH * 0.02 - 8);

        ctx.fillStyle = theme.subtle;
        rr(ctx, innerX, by, innerW, barH, barH / 2);
        ctx.fill();

        const g = ctx.createLinearGradient(innerX, by, innerX + fillW, by);
        g.addColorStop(0, i === 0 ? theme.accent : theme.accent2);
        g.addColorStop(1, theme.accent);
        ctx.fillStyle = g;
        if (!theme.isLight) {
          ctx.shadowColor = theme.accentSoft;
          ctx.shadowBlur = 16;
        }
        rr(ctx, innerX, by, fillW, barH, barH / 2);
        ctx.fill();
        ctx.restore();
      });
      return true;
    }

    // 6. Donut Chart
    if (type === 'donut') {
      const cy = drawHeader(ctx, scene, innerX, innerY, innerW, u, theme, tHighlight, h, 2);
      const areaH = Math.max(140, innerY + innerH - cy);
      const radius = Math.min(innerW * 0.28, areaH * 0.42);
      const ringW = Math.max(18, radius * 0.34);
      const dcx = innerX + radius + 16;
      const dcy = cy + areaH / 2;
      const pct = Math.max(0, Math.min(100, Number(d.percent ?? 74)));
      const p = easeOutQuint((localTime - 0.1) / 0.85);

      ctx.save();
      ctx.strokeStyle = theme.subtle;
      ctx.lineWidth = ringW;
      ctx.beginPath();
      ctx.arc(dcx, dcy, radius, 0, Math.PI * 2);
      ctx.stroke();

      const grad = ctx.createLinearGradient(dcx - radius, dcy - radius, dcx + radius, dcy + radius);
      grad.addColorStop(0, theme.accent);
      grad.addColorStop(1, theme.accent2);
      ctx.strokeStyle = grad;
      ctx.lineCap = 'round';
      if (!theme.isLight) {
        ctx.shadowColor = theme.accent;
        ctx.shadowBlur = 20;
      }
      ctx.beginPath();
      ctx.arc(dcx, dcy, radius, -Math.PI / 2, -Math.PI / 2 + ((pct * p) / 100) * Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `900 ${Math.round(radius * 0.56)}px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.text;
      ctx.fillText(`${Math.round(pct * p)}%`, dcx, dcy - radius * 0.08);
      ctx.font = `600 ${Math.round(u * 0.018)}px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.muted;
      ctx.fillText(d.centerLabel || 'доля', dcx, dcy + radius * 0.3);

      // Legend on right side
      const segs = Array.isArray(d.segments) && d.segments.length
        ? d.segments
        : [{ label: 'Основное', value: pct }, { label: 'Остальное', value: 100 - pct }];
      const lx = dcx + radius + Math.round(u * 0.045);
      const lw = Math.max(80, innerX + innerW - lx);
      segs.slice(0, 3).forEach((seg, si) => {
        const sy = dcy - ((segs.length - 1) * 0.5 - si) * Math.round(u * 0.068);
        ctx.fillStyle = si === 0 ? theme.accent : si === 1 ? theme.accent2 : theme.muted;
        ctx.beginPath();
        ctx.arc(lx + 8, sy, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = `800 ${Math.round(u * 0.025)}px ${FONT_MONO}`;
        ctx.fillStyle = theme.text;
        ctx.fillText(`${seg.value}%`, lx + 24, sy - 9);
        ctx.font = `600 ${Math.round(u * 0.02)}px ${FONT_DISPLAY}`;
        ctx.fillStyle = theme.muted;
        ctx.fillText(seg.label || '', lx + 24, sy + 14, lw - 24);
      });
      ctx.restore();
      return true;
    }

    // 7. Column Bars Chart
    if (type === 'bars') {
      const cy = drawHeader(ctx, scene, innerX, innerY, innerW, u, theme, tHighlight, h, 2);
      const items = Array.isArray(d.items) && d.items.length ? d.items.slice(0, 6) : [];
      const maxV = Math.max(1, ...items.map((it) => Number(it.value) || 0));
      const areaH = Math.max(120, innerY + innerH - cy);
      const lblH = Math.round(u * 0.036);
      const valH = Math.round(u * 0.03);
      const chartH = Math.max(70, areaH - lblH - valH);
      const baseY = cy + valH + chartH;
      const gap = Math.round(u * 0.018);
      const bw = (innerW - gap * (items.length - 1)) / Math.max(1, items.length);

      items.forEach((it, i) => {
        const val = Number(it.value) || 0;
        const p = easeOutQuint((localTime - 0.1 - i * 0.08) / 0.65);
        const bh = Math.max(10, (val / maxV) * chartH * p);
        const bx = innerX + i * (bw + gap);
        const by = baseY - bh;
        const isPeak = val >= maxV;

        ctx.save();
        ctx.fillStyle = isPeak ? theme.accent : theme.cardBg2;
        ctx.strokeStyle = isPeak ? theme.accent : theme.accentBorder;
        ctx.lineWidth = 2;
        if (isPeak && !theme.isLight) {
          ctx.shadowColor = theme.accent;
          ctx.shadowBlur = 18;
        }
        rr(ctx, bx, by, bw, bh, Math.min(14, bw * 0.25));
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.font = `800 ${Math.round(u * 0.02)}px ${FONT_MONO}`;
        ctx.fillStyle = isPeak ? theme.accent : theme.text;
        ctx.fillText(`${Math.round(val * p)}${d.unit || ''}`, bx + bw / 2, by - 6);

        ctx.textBaseline = 'top';
        ctx.font = `700 ${Math.round(u * 0.02)}px ${FONT_DISPLAY}`;
        ctx.fillStyle = theme.muted;
        ctx.fillText(String(it.label || '').slice(0, 6), bx + bw / 2, baseY + 8);
        ctx.restore();
      });
      return true;
    }

    // 8. Funnel
    if (type === 'funnel') {
      const cy = drawHeader(ctx, scene, innerX, innerY, innerW, u, theme, tHighlight, h, 2);
      const stages = Array.isArray(d.stages) && d.stages.length ? d.stages.slice(0, 4) : [];
      const areaH = Math.max(120, innerY + innerH - cy);
      const gap = Math.round(u * 0.014);
      const sh = (areaH - gap * (stages.length - 1)) / Math.max(1, stages.length);

      stages.forEach((st, i) => {
        const ratio = Math.max(0.32, Math.min(1, Number(st.ratio) || (1 - i * 0.2)));
        const p = easeOutBack((localTime - 0.1 - i * 0.12) / 0.42);
        const sw = innerW * ratio;
        const sx = innerX + (innerW - sw) / 2;
        const sy = cy + i * (sh + gap);
        const isLast = i === stages.length - 1;

        ctx.save();
        ctx.globalAlpha = clamp01(p);
        ctx.translate(innerX + innerW / 2, sy + sh / 2);
        ctx.scale(0.85 + 0.15 * p, 1);
        softGlowCard(
          ctx,
          -sw / 2,
          -sh / 2,
          sw,
          sh,
          Math.round(u * 0.016),
          isLast ? theme.accent : theme.cardBg2,
          isLast ? theme.accent : theme.accentBorder,
          isLast ? 2 : 1.8,
          rr,
          isLast && !theme.isLight ? theme.accentSoft : null,
          18
        );
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        ctx.font = `700 ${Math.round(Math.min(sw * 0.08, u * 0.024))}px ${FONT_DISPLAY}`;
        ctx.fillStyle = isLast ? theme.accentText : theme.text;
        ctx.fillText(st.label || '', -sw / 2 + 18, 0, sw * 0.62);
        ctx.textAlign = 'right';
        ctx.font = `900 ${Math.round(Math.min(sw * 0.085, u * 0.026))}px ${FONT_MONO}`;
        ctx.fillText(String(st.value || ''), sw / 2 - 18, 0);
        ctx.restore();
      });
      return true;
    }

    // 9. Podium Top-3
    if (type === 'podium') {
      const cy = drawHeader(ctx, scene, innerX, innerY, innerW, u, theme, tHighlight, h, 2);
      const areaH = Math.max(130, innerY + innerH - cy);
      const baseY = cy + areaH;
      const gap = Math.round(u * 0.018);
      const colW = (innerW - gap * 2) / 3;
      const cols = [
        { rank: '2', label: d.second || 'Подача', hRatio: 0.52, col: '#94a3b8', delay: 0.22 },
        { rank: '1', label: d.first || 'Регулярность', hRatio: 0.78, col: '#fbbf24', delay: 0.08 },
        { rank: '3', label: d.third || 'Тренды', hRatio: 0.38, col: '#fb923c', delay: 0.34 },
      ];

      cols.forEach((c, i) => {
        const p = easeOutBack((localTime - c.delay) / 0.55);
        const bh = Math.max(40, areaH * c.hRatio * clamp01(p));
        const bx = innerX + i * (colW + gap);
        const by = baseY - bh;

        ctx.save();
        softGlowCard(
          ctx,
          bx,
          by,
          colW,
          bh,
          Math.round(u * 0.02),
          c.rank === '1' ? (theme.isLight ? '#fef3c7' : 'rgba(251,191,36,0.18)') : theme.cardBg2,
          c.col,
          c.rank === '1' ? 3 : 2,
          rr,
          c.rank === '1' && !theme.isLight ? 'rgba(251,191,36,0.3)' : null,
          24
        );
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `900 ${Math.round(u * 0.056)}px ${FONT_DISPLAY}`;
        ctx.fillStyle = c.col;
        ctx.fillText(c.rank, bx + colW / 2, by + bh * 0.55);

        ctx.font = `800 ${Math.round(Math.min(colW * 0.13, u * 0.024))}px ${FONT_DISPLAY}`;
        ctx.fillStyle = theme.text;
        ctx.textBaseline = 'bottom';
        ctx.fillText(c.label, bx + colW / 2, by - 8, colW + 8);
        if (c.rank === '1') {
          ctx.font = `${Math.round(u * 0.03)}px ${FONT_DISPLAY}`;
          ctx.fillText('👑', bx + colW / 2, by - Math.round(u * 0.038));
        }
        ctx.restore();
      });
      return true;
    }

    // 10. Pros / Cons
    if (type === 'pros-cons') {
      const cy = drawHeader(ctx, scene, innerX, innerY, innerW, u, theme, tHighlight, h, 2);
      const areaH = Math.max(120, innerY + innerH - cy);
      const gap = Math.round(u * 0.02);
      const colW = (innerW - gap) / 2;
      const pros = Array.isArray(d.pros) ? d.pros.slice(0, 4) : [];
      const cons = Array.isArray(d.cons) ? d.cons.slice(0, 4) : [];

      const drawCol = (sx, title, list, color, sym, bg) => {
        softGlowCard(ctx, sx, cy, colW, areaH, Math.round(u * 0.02), bg, color, 2.2, rr);
        ctx.save();
        ctx.font = `800 ${Math.round(u * 0.022)}px ${FONT_MONO}`;
        ctx.fillStyle = color;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(title, sx + 18, cy + 16);
        const rowH = (areaH - 58) / Math.max(1, Math.max(pros.length, cons.length, 3));
        list.forEach((txt, i) => {
          const p = easeOutCubic((localTime - 0.14 - i * 0.1) / 0.35);
          ctx.save();
          ctx.globalAlpha = p;
          ctx.font = `700 ${Math.round(Math.min(colW * 0.088, u * 0.023))}px ${FONT_DISPLAY}`;
          ctx.fillStyle = color;
          ctx.fillText(sym, sx + 18, cy + 54 + i * rowH);
          ctx.fillStyle = theme.text;
          const lns = wrapPlainLines(ctx, txt, colW - 56, 2);
          lns.forEach((ln, li) => ctx.fillText(ln, sx + 42, cy + 54 + i * rowH + li * (u * 0.025)));
          ctx.restore();
        });
        ctx.restore();
      };

      drawCol(innerX, 'ПЛЮСЫ', pros, '#22c55e', '✓', 'rgba(34,197,94,0.08)');
      drawCol(innerX + colW + gap, 'МИНУСЫ', cons, '#ef4444', '✕', 'rgba(239,68,68,0.08)');
      return true;
    }

    // 11. Myth / Fact
    if (type === 'myth-fact') {
      const cy = drawHeader(ctx, scene, innerX, innerY, innerW, u, theme, tHighlight, h, 2);
      const areaH = Math.max(120, innerY + innerH - cy);
      const gap = Math.round(u * 0.022);
      const cardH = (areaH - gap) / 2;
      const strikeP = easeOutCubic((localTime - 0.25) / 0.48);
      const factP = easeOutBack((localTime - 0.45) / 0.45);

      // Myth box
      softGlowCard(ctx, innerX, cy, innerW, cardH, Math.round(u * 0.022), 'rgba(239,68,68,0.10)', 'rgba(239,68,68,0.55)', 2.4, rr);
      drawPill(ctx, '✕ МИФ', innerX + 20, cy + 16, Math.round(u * 0.017), theme, {
        bg: '#ef4444',
        border: '#ef4444',
        color: '#ffffff',
        dot: false,
        uppercase: true,
      });
      ctx.save();
      const mfFs = Math.round(Math.min(innerW * 0.048, u * 0.032));
      ctx.font = `700 ${mfFs}px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.muted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const mythTxt = d.myth || '';
      const ml = wrapPlainLines(ctx, mythTxt, innerW - 44, 2);
      ml.forEach((ln, li) => {
        const ly = cy + cardH * 0.66 + (li - (ml.length - 1) / 2) * (mfFs * 1.25);
        ctx.fillText(ln, innerX + 22, ly);
        const tw = ctx.measureText(ln).width;
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(innerX + 20, ly);
        ctx.lineTo(innerX + 20 + tw * strikeP, ly);
        ctx.stroke();
      });
      ctx.restore();

      // Fact box
      const y2 = cy + cardH + gap;
      ctx.save();
      ctx.globalAlpha = clamp01(factP);
      ctx.translate(innerX + innerW / 2, y2 + cardH / 2);
      ctx.scale(0.9 + 0.1 * factP, 0.9 + 0.1 * factP);
      softGlowCard(ctx, -innerW / 2, -cardH / 2, innerW, cardH, Math.round(u * 0.022), theme.resultBg, theme.accent, 3, rr, theme.isLight ? null : theme.accentSoft, 24);
      drawPill(ctx, '✓ ПРАВДА', -innerW / 2 + 20, -cardH / 2 + 16, Math.round(u * 0.017), theme, {
        bg: theme.accent,
        border: theme.accent,
        color: theme.accentText,
        dot: false,
        uppercase: true,
      });
      ctx.font = `800 ${mfFs}px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.resultText;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const fl = wrapPlainLines(ctx, d.fact || '', innerW - 44, 2);
      fl.forEach((ln, li) => ctx.fillText(ln, -innerW / 2 + 22, cardH * 0.16 + (li - (fl.length - 1) / 2) * (mfFs * 1.25)));
      ctx.restore();
      return true;
    }

    // 12. Rating 5★
    if (type === 'rating') {
      const cy = drawHeader(ctx, scene, innerX, innerY, innerW, u, theme, tHighlight, h, 1);
      const stars = Math.max(1, Math.min(5, Number(d.stars) || 5));
      const starSz = Math.round(u * 0.052);
      const starY = cy + starSz * 0.65;
      ctx.save();
      ctx.font = `${starSz}px ${FONT_DISPLAY}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < 5; i++) {
        const sp = easeOutBack((localTime - 0.1 - i * 0.08) / 0.35);
        ctx.save();
        ctx.translate(innerX + i * (starSz * 1.15) + starSz * 0.5, starY);
        ctx.scale(sp, sp);
        ctx.fillStyle = i < stars ? '#fbbf24' : theme.subtle;
        if (i < stars && !theme.isLight) {
          ctx.shadowColor = '#fbbf24';
          ctx.shadowBlur = 14;
        }
        ctx.textAlign = 'center';
        ctx.fillText('★', 0, 0);
        ctx.restore();
      }
      ctx.restore();

      const revY = starY + starSz * 0.95;
      const revFs = Math.round(Math.min(innerW * 0.05, u * 0.032));
      ctx.save();
      ctx.globalAlpha = tDetail;
      ctx.font = `700 italic ${revFs}px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      wrapPlainLines(ctx, `«${d.text || scene.subtitle || ''}»`, innerW, 4).forEach((ln, li) =>
        ctx.fillText(ln, innerX, revY + li * (revFs * 1.32))
      );
      ctx.restore();

      const footY = innerY + innerH - Math.round(u * 0.05);
      ctx.save();
      ctx.fillStyle = theme.accent;
      ctx.beginPath();
      ctx.arc(innerX + 24, footY + 14, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `900 18px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.accentText;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(d.reviewer || 'К').slice(0, 2).toUpperCase(), innerX + 24, footY + 15);
      ctx.textAlign = 'left';
      ctx.font = `800 ${Math.round(u * 0.025)}px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.text;
      ctx.fillText(d.reviewer || 'Клиент', innerX + 60, footY + 5);
      ctx.font = `600 ${Math.round(u * 0.019)}px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.muted;
      ctx.fillText(d.role || 'Проверенный отзыв', innerX + 60, footY + 30);
      ctx.restore();
      return true;
    }

    // 13. Pricing / Offer
    if (type === 'pricing') {
      const cy = drawHeader(ctx, scene, innerX, innerY, innerW, u, theme, tHighlight, h, 2);
      if (d.badge) {
        ctx.save();
        const bp = easeOutBack((localTime - 0.16) / 0.4);
        ctx.translate(x + w - pad * 1.1, y + 6);
        ctx.rotate(0.1);
        ctx.scale(bp, bp);
        const bfs = Math.round(u * 0.024);
        ctx.font = `900 ${bfs}px ${FONT_MONO}`;
        const bw = ctx.measureText(d.badge).width + bfs * 1.6;
        const bh = bfs * 1.9;
        ctx.fillStyle = '#ef4444';
        rr(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(d.badge, 0, 1);
        ctx.restore();
      }
      ctx.save();
      let py = cy + 6;
      if (d.oldPrice) {
        const ofs = Math.round(u * 0.032);
        ctx.font = `700 ${ofs}px ${FONT_MONO}`;
        ctx.fillStyle = theme.muted;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(d.oldPrice, innerX, py);
        const ow = ctx.measureText(d.oldPrice).width;
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(innerX - 4, py + ofs * 0.55);
        ctx.lineTo(innerX + ow + 4, py + ofs * 0.42);
        ctx.stroke();
        py += Math.round(ofs * 1.35);
      }
      const nfs = Math.round(Math.min(innerW * 0.14, u * 0.095));
      const pop = easeOutBack((localTime - 0.2) / 0.45);
      ctx.save();
      ctx.translate(innerX, py + nfs * 0.5);
      ctx.scale(0.9 + 0.1 * pop, 0.9 + 0.1 * pop);
      ctx.font = `900 ${nfs}px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.accent;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(d.newPrice || '2 990 ₽', 0, 0);
      ctx.restore();
      py += Math.round(nfs * 1.15);

      const feats = Array.isArray(d.features) ? d.features.slice(0, 4) : [];
      feats.forEach((f, i) => {
        const fp = easeOutCubic((localTime - 0.3 + i * 0.08) / 0.3);
        ctx.save();
        ctx.globalAlpha = fp;
        const fy = py + i * Math.round(u * 0.044);
        ctx.fillStyle = theme.accentSoft;
        ctx.beginPath();
        ctx.arc(innerX + 12, fy + 10, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = theme.accent;
        ctx.font = `900 16px ${FONT_DISPLAY}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✓', innerX + 12, fy + 11);
        ctx.textAlign = 'left';
        ctx.font = `700 ${Math.round(u * 0.025)}px ${FONT_DISPLAY}`;
        ctx.fillStyle = theme.text;
        ctx.fillText(f, innerX + 34, fy + 11, innerW - 40);
        ctx.restore();
      });
      ctx.restore();
      return true;
    }

    // 14. Alert / Warning
    if (type === 'alert') {
      const pulse = 1 + 0.06 * Math.sin(localTime * 8);
      ctx.save();
      const icR = Math.round(u * 0.046);
      const icx = innerX + icR;
      const icy = innerY + icR;
      ctx.translate(icx, icy);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = 'rgba(239,68,68,0.22)';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, icR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = `900 ${Math.round(icR * 1.1)}px ${FONT_DISPLAY}`;
      ctx.fillStyle = '#fca5a5';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, 2);
      ctx.restore();

      drawPill(ctx, d.badge || 'ОШИБКА №1', innerX + icR * 2 + 20, innerY + icR - Math.round(u * 0.022), Math.round(u * 0.02), theme, {
        bg: '#ef4444',
        border: '#ef4444',
        color: '#ffffff',
        dot: false,
        uppercase: true,
      });

      const ty = innerY + icR * 2 + Math.round(u * 0.036);
      const tFs = Math.round(Math.min(innerW * 0.064, u * 0.045));
      let used = drawRichText(ctx, scene.title || '', innerX, ty, innerW, tFs, 800, tFs * 1.2, theme, {
        maxLines: 3,
        highlightProgress: tHighlight,
      });

      if (scene.subtitle) {
        const subFs = Math.round(u * 0.026);
        const subLH = Math.round(subFs * 1.32);
        ctx.save();
        ctx.globalAlpha = tDetail;
        ctx.font = `600 ${subFs}px ${FONT_DISPLAY}`;
        ctx.fillStyle = theme.muted;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        const subLines = wrapPlainLines(ctx, scene.subtitle, innerW, 2);
        subLines.forEach((ln, li) => ctx.fillText(ln, innerX, ty + used + 12 + li * subLH));
        used += 14 + subLines.length * subLH;
        ctx.restore();
      }

      if (d.tip) {
        const tipFs = Math.round(u * 0.023);
        const tipLH = Math.round(tipFs * 1.35);
        const boxH2 = Math.max(Math.round(u * 0.115), Math.min(Math.round(u * 0.15), innerY + innerH - (ty + used + 16)));
        const boxY = innerY + innerH - boxH2;
        if (boxH2 > 48) {
          softGlowCard(ctx, innerX, boxY, innerW, boxH2, Math.round(u * 0.018), 'rgba(245,158,11,0.14)', '#f59e0b', 2.2, rr);
          ctx.save();
          ctx.font = `700 ${tipFs}px ${FONT_DISPLAY}`;
          ctx.fillStyle = theme.isLight ? '#92400e' : '#fde68a';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          const tipLines = wrapPlainLines(ctx, `💡 ${d.tip}`, innerW - 38, 2);
          tipLines.forEach((ln, li) =>
            ctx.fillText(ln, innerX + 19, boxY + boxH2 / 2 + (li - (tipLines.length - 1) / 2) * tipLH)
          );
          ctx.restore();
        }
      }
      return true;
    }

    // 15. Poll
    if (type === 'poll') {
      const cy = drawHeader(ctx, { ...scene, title: d.question || scene.title }, innerX, innerY, innerW, u, theme, tHighlight, h, 2);
      const opts = Array.isArray(d.options) && d.options.length ? d.options.slice(0, 3) : [];
      const areaH = Math.max(120, innerY + innerH - cy);
      const gap = Math.round(u * 0.02);
      const oh = (areaH - gap * (opts.length - 1)) / Math.max(1, opts.length);
      const maxP = Math.max(...opts.map((o) => Number(o.percent) || 0));

      opts.forEach((o, i) => {
        const pct = Math.max(0, Math.min(100, Number(o.percent) || 0));
        const p = easeOutQuint((localTime - 0.18 - i * 0.12) / 0.72);
        const oy = cy + i * (oh + gap);
        const isWin = pct >= maxP;

        ctx.save();
        softGlowCard(ctx, innerX, oy, innerW, oh, Math.round(u * 0.02), theme.cardBg2, isWin ? theme.accent : theme.subtle, isWin ? 2.6 : 1.8, rr);
        ctx.fillStyle = isWin ? theme.accentSoft : 'rgba(255,255,255,0.06)';
        rr(ctx, innerX, oy, Math.max(oh * 0.6, innerW * ((pct * p) / 100)), oh, Math.round(u * 0.02));
        ctx.fill();

        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        ctx.font = `800 ${Math.round(u * 0.025)}px ${FONT_DISPLAY}`;
        ctx.fillStyle = theme.text;
        ctx.fillText(`${isWin ? '✓ ' : ''}${o.label || ''}`, innerX + 20, oy + oh / 2, innerW * 0.68);
        ctx.textAlign = 'right';
        ctx.font = `900 ${Math.round(u * 0.028)}px ${FONT_MONO}`;
        ctx.fillStyle = isWin ? theme.accent : theme.muted;
        ctx.fillText(`${Math.round(pct * p)}%`, innerX + innerW - 20, oy + oh / 2);
        ctx.restore();
      });
      return true;
    }

    // 16. Checklist
    if (type === 'checklist') {
      const cy = drawHeader(ctx, scene, innerX, innerY, innerW, u, theme, tHighlight, h, 2);
      const items = Array.isArray(d.items) ? d.items.slice(0, 5) : [];
      const areaH = Math.max(120, innerY + innerH - cy);
      const gap = Math.round(u * 0.015);
      const rh = (areaH - gap * (items.length - 1)) / Math.max(1, items.length);

      items.forEach((txt, i) => {
        const p = easeOutCubic((localTime - 0.12 - i * 0.16) / 0.35);
        const ckP = easeOutBack((localTime - 0.25 - i * 0.16) / 0.35);
        const ry = cy + i * (rh + gap);
        ctx.save();
        ctx.globalAlpha = p;
        softGlowCard(ctx, innerX, ry, innerW, rh, Math.round(u * 0.018), theme.cardBg2, ckP > 0.5 ? theme.accentBorder : theme.subtle, 2, rr);

        const csz = Math.min(rh * 0.54, Math.round(u * 0.04));
        const cx = innerX + 18;
        const ccy = ry + rh / 2 - csz / 2;
        ctx.fillStyle = ckP > 0.2 ? theme.accent : theme.subtle;
        rr(ctx, cx, ccy, csz, csz, Math.round(csz * 0.28));
        ctx.fill();
        if (ckP > 0.2) {
          ctx.strokeStyle = theme.accentText;
          ctx.lineWidth = Math.max(3, csz * 0.14);
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(cx + csz * 0.24, ccy + csz * 0.52);
          ctx.lineTo(cx + csz * 0.44, ccy + csz * 0.72);
          ctx.lineTo(cx + csz * 0.78, ccy + csz * 0.3);
          ctx.stroke();
        }
        ctx.font = `700 ${Math.round(Math.min(innerW * 0.046, u * 0.027))}px ${FONT_DISPLAY}`;
        ctx.fillStyle = theme.text;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(txt, cx + csz + 16, ry + rh / 2, innerW - csz - 52);
        ctx.restore();
      });
      return true;
    }

    // 17. Push Notification
    if (type === 'notification') {
      const cy = drawHeader(ctx, scene, innerX, innerY, innerW, u, theme, tHighlight, h, 2);
      const drop = easeOutBack((localTime - 0.18) / 0.52);
      const nh = Math.min(innerY + innerH - cy, Math.round(u * 0.22));
      const ny = cy + (innerY + innerH - cy - nh) * 0.45 - (1 - clamp01(drop)) * 38;

      ctx.save();
      ctx.globalAlpha = clamp01(drop);
      softGlowCard(ctx, innerX, ny, innerW, nh, Math.round(u * 0.03), theme.isLight ? '#ffffff' : '#131d2d', theme.accentBorder, 2.5, rr, 'rgba(0,0,0,0.45)', 30);

      const icSz = Math.round(u * 0.072);
      const ig = ctx.createLinearGradient(innerX + 20, ny + 22, innerX + 20 + icSz, ny + 22 + icSz);
      ig.addColorStop(0, theme.accent);
      ig.addColorStop(1, theme.accent2);
      ctx.fillStyle = ig;
      rr(ctx, innerX + 22, ny + nh / 2 - icSz / 2, icSz, icSz, Math.round(icSz * 0.26));
      ctx.fill();
      ctx.font = `900 ${Math.round(icSz * 0.48)}px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.accentText;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(d.app || 'M').slice(0, 1).toUpperCase(), innerX + 22 + icSz / 2, ny + nh / 2 + 1);

      const tx = innerX + 38 + icSz;
      const tw = innerW - (tx - innerX) - 22;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `700 ${Math.round(u * 0.019)}px ${FONT_MONO}`;
      ctx.fillStyle = theme.accent;
      ctx.fillText((d.app || 'Motion Studio').toUpperCase(), tx, ny + nh * 0.2);
      ctx.textAlign = 'right';
      ctx.fillStyle = theme.muted;
      ctx.fillText(d.time || 'сейчас', innerX + innerW - 22, ny + nh * 0.2);
      ctx.textAlign = 'left';
      ctx.font = `800 ${Math.round(u * 0.03)}px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.text;
      ctx.fillText(d.head || 'Новое сообщение', tx, ny + nh * 0.42, tw);
      ctx.font = `500 ${Math.round(u * 0.023)}px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.muted;
      ctx.fillText(d.body || '', tx, ny + nh * 0.67, tw);
      ctx.restore();
      return true;
    }

    // 18. KPI Grid (2x2)
    if (type === 'kpi-grid') {
      const cy = drawHeader(ctx, scene, innerX, innerY, innerW, u, theme, tHighlight, h, 2);
      const items = Array.isArray(d.items) && d.items.length ? d.items.slice(0, 4) : [];
      const areaH = Math.max(120, innerY + innerH - cy);
      const gap = Math.round(u * 0.018);
      const cw = (innerW - gap) / 2;
      const ch = (areaH - gap) / 2;

      items.forEach((it, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const kx = innerX + col * (cw + gap);
        const ky = cy + row * (ch + gap);
        const p = easeOutBack((localTime - 0.1 - i * 0.1) / 0.42);
        ctx.save();
        ctx.globalAlpha = clamp01(p);
        ctx.translate(kx + cw / 2, ky + ch / 2);
        ctx.scale(0.88 + 0.12 * p, 0.88 + 0.12 * p);
        softGlowCard(ctx, -cw / 2, -ch / 2, cw, ch, Math.round(u * 0.022), theme.cardBg2, i === 0 ? theme.accent : theme.subtle, i === 0 ? 2.6 : 1.8, rr);
        ctx.fillStyle = i % 2 === 0 ? theme.accent : theme.accent2;
        rr(ctx, -cw / 2 + 16, -ch / 2 + 14, Math.round(cw * 0.28), 5, 3);
        ctx.fill();
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = `900 ${Math.round(Math.min(cw * 0.22, u * 0.05))}px ${FONT_DISPLAY}`;
        ctx.fillStyle = theme.text;
        ctx.fillText(String(it.value || ''), -cw / 2 + 18, 4, cw - 34);
        ctx.font = `700 ${Math.round(u * 0.021)}px ${FONT_DISPLAY}`;
        ctx.fillStyle = theme.muted;
        ctx.fillText(it.label || '', -cw / 2 + 18, ch * 0.29, cw - 34);
        ctx.restore();
      });
      return true;
    }

    // 19. Calendar Week Rhythm
    if (type === 'calendar') {
      const cy = drawHeader(ctx, scene, innerX, innerY, innerW, u, theme, tHighlight, h, 2);
      drawPill(ctx, d.month || 'ПЛАН НА НЕДЕЛЮ', innerX, cy, Math.round(u * 0.019), theme, { uppercase: true, mono: true });
      if (d.streak) {
        ctx.save();
        ctx.font = `800 ${Math.round(u * 0.021)}px ${FONT_MONO}`;
        ctx.fillStyle = theme.accent;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'top';
        ctx.fillText(`🔥 ${d.streak}`, innerX + innerW, cy + 8);
        ctx.restore();
      }
      const gridY = cy + Math.round(u * 0.068);
      const gridH = Math.max(90, Math.min(innerY + innerH - gridY, Math.round(u * 0.145)));
      const gap = Math.round(u * 0.011);
      const days = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
      const activeSet = new Set(Array.isArray(d.activeDays) ? d.activeDays.map(Number) : [0, 2, 4, 6]);
      const dw = (innerW - gap * 6) / 7;

      days.forEach((lbl, i) => {
        const dx = innerX + i * (dw + gap);
        const act = activeSet.has(i);
        const p = easeOutBack((localTime - 0.12 - i * 0.06) / 0.36);
        ctx.save();
        ctx.globalAlpha = clamp01(p);
        softGlowCard(
          ctx,
          dx,
          gridY,
          dw,
          gridH,
          Math.round(u * 0.016),
          act ? theme.accent : theme.cardBg2,
          act ? theme.accent : theme.subtle,
          2,
          rr,
          act && !theme.isLight ? theme.accentSoft : null,
          16
        );
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `800 ${Math.round(u * 0.02)}px ${FONT_MONO}`;
        ctx.fillStyle = act ? theme.accentText : theme.muted;
        ctx.fillText(lbl, dx + dw / 2, gridY + gridH * 0.34);
        ctx.font = `900 ${Math.round(u * 0.028)}px ${FONT_DISPLAY}`;
        ctx.fillText(act ? '✓' : '·', dx + dw / 2, gridY + gridH * 0.68);
        ctx.restore();
      });
      return true;
    }

    // 20. Code / Terminal Window
    if (type === 'code') {
      const cy = drawHeader(ctx, scene, innerX, innerY, innerW, u, theme, tHighlight, h, 2);
      const winH = Math.max(120, innerY + innerH - cy);
      softGlowCard(ctx, innerX, cy, innerW, winH, Math.round(u * 0.02), '#0b1120', theme.accentBorder, 2.2, rr);

      // Title bar
      const barH = Math.round(u * 0.044);
      ctx.save();
      ctx.fillStyle = '#151e31';
      rr(ctx, innerX, cy, innerW, barH, Math.round(u * 0.02));
      ctx.fill();
      ['#ef4444', '#f59e0b', '#22c55e'].forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(innerX + 20 + i * 20, cy + barH / 2, 6, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.font = `700 ${Math.round(u * 0.017)}px ${FONT_MONO}`;
      ctx.fillStyle = '#94a3b8';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(d.file || 'app.js', innerX + innerW / 2, cy + barH / 2);

      const lines = Array.isArray(d.lines) ? d.lines.slice(0, 6) : [];
      const cFs = Math.round(Math.min(innerW * 0.036, u * 0.022));
      const lh = Math.round(cFs * 1.65);
      const totalChars = lines.reduce((a, l) => a + String(l).length, 0) || 1;
      const shownChars = Math.floor(totalChars * clamp01((localTime - 0.14) / Math.max(0.8, duration * 0.5)));
      let rem = shownChars;

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `600 ${cFs}px ${FONT_MONO}`;
      lines.forEach((raw, li) => {
        const line = String(raw || '');
        const take = Math.max(0, Math.min(line.length, rem));
        rem -= line.length;
        const ly = cy + barH + 18 + li * lh;
        if (ly + lh > cy + winH) return;
        ctx.fillStyle = '#475569';
        ctx.fillText(String(li + 1), innerX + 16, ly);
        const vis = line.slice(0, take);
        ctx.fillStyle = vis.trim().startsWith('//') ? '#64748b' : /\b(const|let|if|export|default|def|return)\b/.test(vis) ? '#38bdf8' : '#e2e8f0';
        ctx.fillText(vis, innerX + 44, ly, innerW - 60);
        if (take < line.length && take > 0 && Math.floor(localTime * 4) % 2 === 0) {
          const cw = ctx.measureText(vis).width;
          ctx.fillStyle = theme.accent;
          ctx.fillRect(innerX + 46 + cw, ly, 4, cFs * 1.1);
        }
      });
      ctx.restore();
      return true;
    }

    // 21. Smartphone Mockup
    if (type === 'phone') {
      const cy = drawHeader(ctx, scene, innerX, innerY, innerW, u, theme, tHighlight, h, 2);
      const areaH = Math.max(150, innerY + innerH - cy);
      const phH = areaH;
      const phW = Math.min(innerW * 0.72, phH * 0.62);
      const px = innerX + (innerW - phW) / 2;
      const py = cy;
      const p = easeOutBack((localTime - 0.14) / 0.5);

      ctx.save();
      ctx.translate(px + phW / 2, py + phH / 2);
      ctx.scale(0.9 + 0.1 * p, 0.9 + 0.1 * p);
      softGlowCard(ctx, -phW / 2, -phH / 2, phW, phH, Math.round(phW * 0.14), '#090e1a', theme.accentBorder, 4, rr, theme.isLight ? null : theme.accentSoft, 24);
      // Notch
      ctx.fillStyle = '#020617';
      rr(ctx, -phW * 0.18, -phH / 2 + 10, phW * 0.36, 12, 6);
      ctx.fill();
      // Tag
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 ${Math.round(phW * 0.07)}px ${FONT_MONO}`;
      ctx.fillStyle = theme.accent;
      ctx.fillText(`● ${d.screenTag || 'LIVE'}`, 0, -phH * 0.25);
      // Big metric
      ctx.font = `900 ${Math.round(phW * 0.22)}px ${FONT_DISPLAY}`;
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(d.screenValue || '+1 240', 0, -phH * 0.03, phW - 24);
      ctx.font = `600 ${Math.round(phW * 0.075)}px ${FONT_DISPLAY}`;
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(d.screenLabel || '', 0, phH * 0.12, phW - 24);
      // Mini button
      ctx.fillStyle = theme.accent;
      rr(ctx, -phW * 0.36, phH * 0.24, phW * 0.72, phH * 0.15, phH * 0.075);
      ctx.fill();
      ctx.font = `800 ${Math.round(phW * 0.075)}px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.accentText;
      ctx.fillText(d.cta || 'Открыть', 0, phH * 0.315);
      ctx.restore();
      return true;
    }

    // 22. Roadmap
    if (type === 'roadmap') {
      const cy = drawHeader(ctx, scene, innerX, innerY, innerW, u, theme, tHighlight, h, 2);
      const steps = Array.isArray(d.steps) && d.steps.length ? d.steps.slice(0, 4) : [];
      const activeIdx = Math.max(0, Math.min(steps.length - 1, Number(d.activeStep ?? 2)));
      const midY = cy + (innerY + innerH - cy) * 0.44;
      const nodeR = Math.round(u * 0.036);
      const span = innerW - nodeR * 2;
      const lineP = easeOutCubic((localTime - 0.12) / 0.65);

      ctx.save();
      ctx.strokeStyle = theme.subtle;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(innerX + nodeR, midY);
      ctx.lineTo(innerX + nodeR + span, midY);
      ctx.stroke();

      ctx.strokeStyle = theme.accent;
      ctx.beginPath();
      ctx.moveTo(innerX + nodeR, midY);
      ctx.lineTo(innerX + nodeR + span * (activeIdx / Math.max(1, steps.length - 1)) * lineP, midY);
      ctx.stroke();

      steps.forEach((st, i) => {
        const nx = innerX + nodeR + (steps.length === 1 ? span / 2 : (span * i) / (steps.length - 1));
        const done = i <= activeIdx;
        const p = easeOutBack((localTime - 0.14 - i * 0.12) / 0.38);
        ctx.save();
        ctx.translate(nx, midY);
        ctx.scale(p, p);
        ctx.fillStyle = done ? theme.accent : theme.cardBg2;
        ctx.strokeStyle = done ? theme.accent : theme.subtle;
        ctx.lineWidth = 3;
        if (i === activeIdx && !theme.isLight) {
          ctx.shadowColor = theme.accent;
          ctx.shadowBlur = 22;
        }
        ctx.beginPath();
        ctx.arc(0, 0, nodeR, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.stroke();
        ctx.font = `900 ${Math.round(nodeR * 0.78)}px ${FONT_MONO}`;
        ctx.fillStyle = done ? theme.accentText : theme.muted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(st.num || i + 1), 0, 1);
        ctx.restore();

        ctx.font = `700 ${Math.round(u * 0.022)}px ${FONT_DISPLAY}`;
        ctx.fillStyle = done ? theme.text : theme.muted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(st.label || '', nx, midY + nodeR + 14, span / Math.max(1, steps.length) + 12);
      });
      ctx.restore();
      return true;
    }

    // 23. CTA Finale
    if (type === 'cta') {
      const cx = innerX + innerW / 2;
      const pulse = 1 + 0.045 * Math.sin(localTime * 5.6);
      if (d.badge) {
        ctx.save();
        const bfs = Math.round(u * 0.02);
        ctx.font = `800 ${bfs}px ${FONT_MONO}`;
        const estW = ctx.measureText(d.badge.toUpperCase()).width + bfs * 2.5;
        ctx.restore();
        drawPill(ctx, d.badge, cx - estW / 2, innerY + 6, bfs, theme, { uppercase: true, mono: true, glow: true });
      }
      const tFs = Math.round(Math.min(innerW * 0.082, u * 0.056));
      drawRichText(ctx, scene.title || '', cx, innerY + Math.round(u * 0.085), innerW, tFs, 900, tFs * 1.18, theme, {
        maxLines: 3,
        align: 'center',
        highlightProgress: tHighlight,
      });

      const btnY = innerY + innerH - Math.round(u * 0.11);
      const bfs = Math.round(u * 0.032);
      ctx.save();
      ctx.translate(cx, btnY);
      ctx.scale(pulse, pulse);
      ctx.font = `900 ${bfs}px ${FONT_DISPLAY}`;
      const label = d.button || 'Подписаться →';
      const bw = Math.min(innerW - 20, ctx.measureText(label).width + bfs * 2.5);
      const bh = bfs * 2.15;
      ctx.fillStyle = theme.accent;
      if (!theme.isLight) {
        ctx.shadowColor = theme.accent;
        ctx.shadowBlur = 28;
      }
      rr(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = theme.accentText;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 1);
      ctx.restore();

      if (d.hint) {
        ctx.save();
        ctx.font = `600 ${Math.round(u * 0.022)}px ${FONT_DISPLAY}`;
        ctx.fillStyle = theme.muted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(d.hint, cx, innerY + innerH, innerW);
        ctx.restore();
      }
      return true;
    }

    return false;
  }

  global.CardsExtra = {
    EXTRA_TYPES,
    drawExtraBlock,
  };
})(window);
