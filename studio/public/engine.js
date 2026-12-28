(function (global) {
  'use strict';

  const ASPECT_DIMS = {
    '9:16': { width: 1080, height: 1920, isPortrait: true, isSquare: false },
    '16:9': { width: 1920, height: 1080, isPortrait: false, isSquare: false },
    '1:1': { width: 1080, height: 1080, isPortrait: false, isSquare: true },
  };

  const STYLE_THEMES = {
    'emerald-dark': {
      name: 'Тёмный изумруд',
      isLight: false,
      bgBase: '#050c0b',
      bgGlowA: 'rgba(16, 245, 155, 0.19)',
      bgGlowB: 'rgba(6, 182, 212, 0.11)',
      grid: 'rgba(16, 245, 155, 0.045)',
      ghostText: 'rgba(255, 255, 255, 0.035)',
      accent: '#10f59b',
      accent2: '#06b6d4',
      accentSoft: 'rgba(16, 245, 155, 0.14)',
      accentBorder: 'rgba(16, 245, 155, 0.38)',
      accentText: '#032015',
      cardBg: 'rgba(10, 22, 24, 0.90)',
      cardBg2: 'rgba(15, 31, 34, 0.95)',
      cardBorder: 'rgba(16, 245, 155, 0.24)',
      cardShadow: 'rgba(0, 0, 0, 0.55)',
      text: '#f8fafc',
      muted: '#94a3b8',
      subtle: 'rgba(255, 255, 255, 0.08)',
      markerFill: 'rgba(16, 245, 155, 0.22)',
      markerStroke: 'rgba(16, 245, 155, 0.65)',
      markerText: '#34f9aa',
      pillBg: 'rgba(16, 245, 155, 0.12)',
      pillBorder: 'rgba(16, 245, 155, 0.30)',
      pillText: '#2ff5a6',
      counterColor: '#f8fafc',
      progressTrack: 'rgba(255, 255, 255, 0.10)',
      captionInactive: 'rgba(248, 250, 252, 0.58)',
      captionFuture: 'rgba(248, 250, 252, 0.92)',
      stickmanBackdrop: 'rgba(16, 245, 155, 0.14)',
      stickmanBorder: null,
      resultBg: '#0b4432',
      resultText: '#e6fff5',
    },
    'editorial-light': {
      name: 'Светлый editorial',
      isLight: true,
      bgBase: '#f4f8ff',
      bgGlowA: 'rgba(59, 130, 246, 0.22)',
      bgGlowB: 'rgba(14, 165, 233, 0.13)',
      grid: 'rgba(37, 99, 235, 0.065)',
      ghostText: 'rgba(15, 23, 42, 0.032)',
      accent: '#2563eb',
      accent2: '#0ea5e9',
      accentSoft: 'rgba(37, 99, 235, 0.10)',
      accentBorder: 'rgba(37, 99, 235, 0.32)',
      accentText: '#ffffff',
      cardBg: 'rgba(255, 255, 255, 0.96)',
      cardBg2: 'rgba(241, 245, 249, 0.98)',
      cardBorder: 'rgba(15, 23, 42, 0.07)',
      cardShadow: 'rgba(15, 23, 42, 0.10)',
      text: '#0f172a',
      muted: '#475569',
      subtle: 'rgba(15, 23, 42, 0.07)',
      markerFill: '#fef08a',
      markerStroke: 'rgba(234, 179, 8, 0.0)',
      markerText: '#0f172a',
      pillBg: 'rgba(37, 99, 235, 0.09)',
      pillBorder: 'rgba(37, 99, 235, 0.18)',
      pillText: '#1d4ed8',
      counterColor: '#1e293b',
      progressTrack: 'rgba(15, 23, 42, 0.10)',
      captionInactive: 'rgba(15, 23, 42, 0.55)',
      captionFuture: 'rgba(15, 23, 42, 0.92)',
      stickmanBackdrop: '#0f172a',
      stickmanBorder: 'rgba(37, 99, 235, 0.25)',
      resultBg: '#1d4ed8',
      resultText: '#ffffff',
    },
    'indigo-dark': {
      name: 'Тёмный индиго',
      isLight: false,
      bgBase: '#070914',
      bgGlowA: 'rgba(99, 102, 241, 0.26)',
      bgGlowB: 'rgba(168, 85, 247, 0.16)',
      grid: 'rgba(129, 140, 248, 0.05)',
      ghostText: 'rgba(255, 255, 255, 0.032)',
      accent: '#7c86ff',
      accent2: '#a855f7',
      accentSoft: 'rgba(124, 134, 255, 0.16)',
      accentBorder: 'rgba(124, 134, 255, 0.42)',
      accentText: '#ffffff',
      cardBg: 'rgba(16, 19, 38, 0.92)',
      cardBg2: 'rgba(24, 28, 54, 0.96)',
      cardBorder: 'rgba(124, 134, 255, 0.28)',
      cardShadow: 'rgba(0, 0, 0, 0.55)',
      text: '#f8fafc',
      muted: '#94a3b8',
      subtle: 'rgba(255, 255, 255, 0.08)',
      markerFill: 'rgba(124, 134, 255, 0.24)',
      markerStroke: 'rgba(124, 134, 255, 0.65)',
      markerText: '#c7d2fe',
      pillBg: 'rgba(124, 134, 255, 0.14)',
      pillBorder: 'rgba(124, 134, 255, 0.34)',
      pillText: '#a5b4fc',
      counterColor: '#f8fafc',
      progressTrack: 'rgba(255, 255, 255, 0.10)',
      captionInactive: 'rgba(248, 250, 252, 0.58)',
      captionFuture: 'rgba(248, 250, 252, 0.92)',
      stickmanBackdrop: 'rgba(99, 102, 241, 0.20)',
      stickmanBorder: null,
      resultBg: '#312e81',
      resultText: '#eef2ff',
    },
    'sunset-dark': {
      name: 'Тёмный закат',
      isLight: false,
      bgBase: '#0f080b',
      bgGlowA: 'rgba(249, 115, 22, 0.20)',
      bgGlowB: 'rgba(244, 63, 94, 0.16)',
      grid: 'rgba(251, 146, 60, 0.045)',
      ghostText: 'rgba(255, 255, 255, 0.03)',
      accent: '#fb923c',
      accent2: '#f43f5e',
      accentSoft: 'rgba(251, 146, 60, 0.15)',
      accentBorder: 'rgba(251, 146, 60, 0.42)',
      accentText: '#1c0b04',
      cardBg: 'rgba(27, 15, 20, 0.92)',
      cardBg2: 'rgba(38, 20, 26, 0.96)',
      cardBorder: 'rgba(251, 146, 60, 0.28)',
      cardShadow: 'rgba(0, 0, 0, 0.55)',
      text: '#fff7ed',
      muted: '#cbd5e1',
      subtle: 'rgba(255, 255, 255, 0.08)',
      markerFill: 'rgba(251, 146, 60, 0.24)',
      markerStroke: 'rgba(251, 146, 60, 0.65)',
      markerText: '#fed7aa',
      pillBg: 'rgba(251, 146, 60, 0.14)',
      pillBorder: 'rgba(251, 146, 60, 0.34)',
      pillText: '#fdba74',
      counterColor: '#fff7ed',
      progressTrack: 'rgba(255, 255, 255, 0.10)',
      captionInactive: 'rgba(255, 247, 237, 0.58)',
      captionFuture: 'rgba(255, 247, 237, 0.92)',
      stickmanBackdrop: 'rgba(249, 115, 22, 0.16)',
      stickmanBorder: null,
      resultBg: '#7c2d12',
      resultText: '#ffedd5',
    },
    'new-year': {
      name: '🎄 Новогодний',
      badge: 'Новое!',
      isLight: false,
      isNewYear: true,
      bgBase: '#061423',
      bgGlowA: 'rgba(239, 68, 68, 0.20)',
      bgGlowB: 'rgba(250, 204, 21, 0.18)',
      grid: 'rgba(224, 242, 254, 0.045)',
      ghostText: 'rgba(255, 255, 255, 0.032)',
      accent: '#fbbf24',
      accent2: '#ef4444',
      accentSoft: 'rgba(251, 191, 36, 0.17)',
      accentBorder: 'rgba(251, 191, 36, 0.45)',
      accentText: '#231602',
      cardBg: 'rgba(11, 29, 38, 0.90)',
      cardBg2: 'rgba(16, 42, 50, 0.95)',
      cardBorder: 'rgba(251, 191, 36, 0.32)',
      cardShadow: 'rgba(0, 0, 0, 0.58)',
      text: '#fefce8',
      muted: '#cbd5e1',
      subtle: 'rgba(255, 255, 255, 0.10)',
      markerFill: 'rgba(239, 68, 68, 0.26)',
      markerStroke: 'rgba(251, 191, 36, 0.72)',
      markerText: '#fef08a',
      pillBg: 'rgba(239, 68, 68, 0.18)',
      pillBorder: 'rgba(251, 191, 36, 0.45)',
      pillText: '#fde047',
      counterColor: '#fef9c3',
      progressTrack: 'rgba(255, 255, 255, 0.12)',
      captionInactive: 'rgba(254, 252, 232, 0.58)',
      captionFuture: 'rgba(254, 252, 232, 0.94)',
      stickmanBackdrop: 'rgba(239, 68, 68, 0.16)',
      stickmanBorder: null,
      resultBg: '#7f1d1d',
      resultText: '#fef9c3',
    },
  };

  const FONT_DISPLAY = `'Montserrat', 'Segoe UI Variable Display', 'Segoe UI', system-ui, sans-serif`;
  const FONT_MONO = `'JetBrains Mono', 'Cascadia Mono', 'Consolas', monospace`;

  function clamp01(x) {
    return x < 0 ? 0 : x > 1 ? 1 : x;
  }

  function easeOutCubic(t) {
    const x = clamp01(t);
    return 1 - Math.pow(1 - x, 3);
  }

  function easeOutQuint(t) {
    const x = clamp01(t);
    return 1 - Math.pow(1 - x, 5);
  }

  function easeOutBack(t) {
    const x = clamp01(t);
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  function easeInOutCubic(t) {
    const x = clamp01(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function getOutroDuration(project) {
    const mode = project?.watermarkMode || 'throughout';
    if (mode === 'end' || mode === 'both') {
      return Math.max(1.2, Math.min(8, Number(project?.outroDuration) || 2.8));
    }
    return 0;
  }

  function getTotalDuration(scenes, project) {
    if (!Array.isArray(scenes) || !scenes.length) return 0;
    const scenesSum = scenes.reduce((acc, s) => acc + Math.max(0.8, Number(s.duration) || 3.5), 0);
    return scenesSum + getOutroDuration(project);
  }

  function getSceneAtTime(scenes, globalTime, project) {
    if (!Array.isArray(scenes) || !scenes.length) return null;
    const outroDur = getOutroDuration(project);
    let acc = 0;
    for (let i = 0; i < scenes.length; i++) {
      const dur = Math.max(0.8, Number(scenes[i].duration) || 3.5);
      if (globalTime < acc + dur || (outroDur === 0 && i === scenes.length - 1)) {
        return {
          scene: scenes[i],
          index: i,
          startTime: acc,
          localTime: Math.max(0, Math.min(dur, globalTime - acc)),
          duration: dur,
          isOutro: false,
        };
      }
      acc += dur;
    }
    return {
      scene: null,
      index: scenes.length,
      startTime: acc,
      localTime: Math.max(0, Math.min(outroDur, globalTime - acc)),
      duration: outroDur,
      isOutro: true,
    };
  }

  function rr(ctx, x, y, w, h, r) {
    const rad = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, rad);
  }

  // Tokenize text supporting [highlighted phrases]
  function tokenizeRichText(text) {
    const str = String(text || '');
    const tokens = [];
    let inBracket = false;
    let buf = '';
    const pushBuf = () => {
      const trimmed = buf.trim();
      if (!trimmed) return;
      trimmed.split(/\s+/).forEach((word) => {
        if (word) tokens.push({ word, highlight: inBracket });
      });
      buf = '';
    };
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch === '[' && !inBracket) {
        pushBuf();
        inBracket = true;
      } else if (ch === ']' && inBracket) {
        pushBuf();
        inBracket = false;
      } else {
        buf += ch;
      }
    }
    pushBuf();
    return tokens;
  }

  function layoutRichLines(ctx, text, maxWidth, font, lineHeight) {
    ctx.font = font;
    const tokens = tokenizeRichText(text);
    const spaceW = ctx.measureText(' ').width;
    const lines = [];
    let cur = [];
    let curW = 0;

    const maxW = maxWidth;
    // Group contiguous [highlight] tokens into unbreakable phrase units when short enough
    const rawUnits = [];
    let ti = 0;
    while (ti < tokens.length) {
      if (!tokens[ti].highlight) {
        const w = ctx.measureText(tokens[ti].word).width;
        rawUnits.push({ items: [{ ...tokens[ti], w, pad: 0 }], width: w, highlight: false });
        ti++;
      } else {
        const pad = Math.max(12, lineHeight * 0.28);
        let end = ti;
        while (end < tokens.length && tokens[end].highlight) end++;
        const grp = tokens.slice(ti, end);
        const grpText = grp.map((t) => t.word).join(' ');
        const grpW = ctx.measureText(grpText).width + pad;
        if (grpW <= maxW * 0.92 && grp.length <= 3) {
          rawUnits.push({
            items: grp.map((t) => ({ ...t, w: ctx.measureText(t.word).width, pad: pad / grp.length })),
            width: grpW,
            highlight: true,
          });
        } else {
          grp.forEach((t) => {
            const w = ctx.measureText(t.word).width + pad;
            rawUnits.push({ items: [{ ...t, w: w - pad, pad }], width: w, highlight: true });
          });
        }
        ti = end;
      }
    }

    rawUnits.forEach((unit) => {
      const addW = cur.length ? spaceW + unit.width : unit.width;
      if (cur.length && curW + addW > maxW) {
        lines.push({ tokens: cur, width: curW });
        cur = unit.items.map((it) => ({ ...it }));
        curW = unit.width;
      } else {
        cur.push(...unit.items.map((it) => ({ ...it })));
        curW += addW;
      }
    });
    if (cur.length) lines.push({ tokens: cur, width: curW });
    return { lines, spaceW };
  }

  function drawRichText(ctx, text, x, y, maxWidth, fontSize, weight, lineHeight, theme, opts = {}) {
    const font = `${weight} ${fontSize}px ${FONT_DISPLAY}`;
    const { lines, spaceW } = layoutRichLines(ctx, text, maxWidth, font, lineHeight);
    const maxLines = opts.maxLines || 5;
    const shown = lines.slice(0, maxLines);
    const revealP = opts.highlightProgress != null ? clamp01(opts.highlightProgress) : 1;
    const align = opts.align || 'left';
    const color = opts.color || theme.text;

    ctx.save();
    ctx.font = font;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    shown.forEach((line, li) => {
      const ly = y + li * lineHeight + lineHeight * 0.5;
      let cx = align === 'center' ? x - line.width / 2 : x;

      // Group adjacent highlighted tokens so marker swipe looks cohesive
      let ti = 0;
      while (ti < line.tokens.length) {
        if (!line.tokens[ti].highlight) {
          const tok = line.tokens[ti];
          ctx.fillStyle = color;
          ctx.fillText(tok.word, cx, ly);
          cx += tok.w + spaceW;
          ti++;
        } else {
          // Collect contiguous highlighted words on this line
          let end = ti;
          let wordsOnlyW = 0;
          let totalPad = 0;
          const startX = cx;
          while (end < line.tokens.length && line.tokens[end].highlight) {
            wordsOnlyW += line.tokens[end].w + (end > ti ? spaceW : 0);
            totalPad += line.tokens[end].pad || 0;
            end++;
          }
          const boxPadX = Math.max(totalPad * 0.5, fontSize * 0.2);
          const boxH = theme.isLight ? fontSize * 1.04 : fontSize * 1.18;
          const bx = startX;
          const by = ly - boxH / 2;
          const fullBw = wordsOnlyW + boxPadX * 2;
          const bw = fullBw * easeOutCubic(revealP);

          ctx.save();
          if (theme.isLight) {
            ctx.fillStyle = theme.markerFill;
            rr(ctx, bx, by + fontSize * 0.06, bw, boxH * 0.92, fontSize * 0.16);
            ctx.fill();
          } else {
            ctx.fillStyle = theme.markerFill;
            ctx.strokeStyle = theme.markerStroke;
            ctx.lineWidth = Math.max(1.5, fontSize * 0.032);
            ctx.shadowColor = theme.accent;
            ctx.shadowBlur = fontSize * 0.32;
            rr(ctx, bx, by, Math.max(boxH * 0.5, bw), boxH, fontSize * 0.22);
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.stroke();
          }
          ctx.restore();

          // Draw highlighted words inside
          let wx = bx + boxPadX;
          for (let k = ti; k < end; k++) {
            const tk = line.tokens[k];
            ctx.fillStyle = theme.markerText;
            ctx.fillText(tk.word, wx, ly);
            wx += tk.w + spaceW;
          }
          cx = bx + fullBw + spaceW * 1.05;
          ti = end;
        }
      }
    });

    ctx.restore();
    return shown.length * lineHeight;
  }

  function wrapPlainLines(ctx, text, maxWidth, maxLines = 4) {
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const lines = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? cur + ' ' + w : w;
      if (cur && ctx.measureText(test).width > maxWidth) {
        lines.push(cur);
        cur = w;
        if (lines.length === maxLines - 1) break;
      } else {
        cur = test;
      }
    }
    if (cur && lines.length < maxLines) {
      // Append remaining words truncated if needed
      const usedCount = lines.join(' ').split(/\s+/).filter(Boolean).length + cur.split(/\s+/).length;
      if (usedCount < words.length) {
        cur = cur.replace(/[.,;:]+$/, '') + '…';
      }
      lines.push(cur);
    }
    return lines;
  }

  function drawPill(ctx, text, x, y, fontSize, theme, opts = {}) {
    const bg = opts.bg || theme.pillBg;
    const border = opts.border || theme.pillBorder;
    const fg = opts.color || theme.pillText;
    const dot = opts.dot !== false;
    const uppercase = Boolean(opts.uppercase);
    const label = uppercase ? String(text || '').toUpperCase() : String(text || '');
    const font = `700 ${fontSize}px ${opts.mono ? FONT_MONO : FONT_DISPLAY}`;

    ctx.save();
    ctx.font = font;
    const tw = ctx.measureText(label).width;
    const padX = fontSize * 0.85;
    const dotSpace = dot ? fontSize * 0.9 : 0;
    const h = fontSize * 2.05;
    const w = tw + padX * 2 + dotSpace;
    const px = opts.alignRight ? x - w : x;

    if (theme.isLight && opts.elevated) {
      ctx.shadowColor = 'rgba(15, 23, 42, 0.08)';
      ctx.shadowBlur = 20;
      ctx.shadowOffsetY = 6;
    } else if (!theme.isLight && opts.glow) {
      ctx.shadowColor = theme.accent;
      ctx.shadowBlur = 18;
    }

    ctx.fillStyle = bg;
    ctx.strokeStyle = border;
    ctx.lineWidth = Math.max(1.5, fontSize * 0.08);
    rr(ctx, px, y, w, h, h / 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.stroke();

    let tx = px + padX;
    if (dot) {
      ctx.fillStyle = opts.dotColor || theme.accent;
      ctx.beginPath();
      ctx.arc(tx + fontSize * 0.16, y + h / 2, fontSize * 0.2, 0, Math.PI * 2);
      ctx.fill();
      tx += dotSpace;
    }

    ctx.fillStyle = fg;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(label, tx, y + h / 2 + 1);
    ctx.restore();
    return { w, h };
  }

  function drawCardFrame(ctx, x, y, w, h, radius, theme, glow = false) {
    ctx.save();
    ctx.shadowColor = glow && !theme.isLight ? theme.accentSoft : theme.cardShadow;
    ctx.shadowBlur = theme.isLight ? 42 : glow ? 54 : 38;
    ctx.shadowOffsetY = theme.isLight ? 16 : 18;
    ctx.fillStyle = theme.cardBg;
    rr(ctx, x, y, w, h, radius);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.strokeStyle = glow ? theme.accentBorder : theme.cardBorder;
    ctx.lineWidth = theme.isLight ? 2 : 2.2;
    rr(ctx, x, y, w, h, radius);
    ctx.stroke();

    // Subtle top sheen
    const sheen = ctx.createLinearGradient(x, y, x, y + h * 0.35);
    sheen.addColorStop(0, theme.isLight ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.045)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    rr(ctx, x, y, w, h * 0.35, radius);
    ctx.fill();
    ctx.restore();
  }

  function drawBackground(ctx, W, H, globalTime, theme, bgWatermark) {
    ctx.fillStyle = theme.bgBase;
    ctx.fillRect(0, 0, W, H);

    // Animated radial ambient glows
    const gx1 = W * (0.28 + 0.08 * Math.sin(globalTime * 0.45));
    const gy1 = H * (0.34 + 0.05 * Math.cos(globalTime * 0.37));
    const g1 = ctx.createRadialGradient(gx1, gy1, 0, gx1, gy1, Math.max(W, H) * 0.62);
    g1.addColorStop(0, theme.bgGlowA);
    g1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    const gx2 = W * (0.78 + 0.06 * Math.cos(globalTime * 0.35));
    const gy2 = H * (0.72 + 0.06 * Math.sin(globalTime * 0.4));
    const g2 = ctx.createRadialGradient(gx2, gy2, 0, gx2, gy2, Math.max(W, H) * 0.55);
    g2.addColorStop(0, theme.bgGlowB);
    g2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);

    // Fine grid with subtle drift
    const cell = Math.round(Math.min(W, H) / 18);
    const ox = (globalTime * 8) % cell;
    const oy = (globalTime * 5) % cell;
    ctx.save();
    ctx.strokeStyle = theme.grid;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let x = ox - cell; x < W + cell; x += cell) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
    }
    for (let y = oy - cell; y < H + cell; y += cell) {
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
    }
    ctx.stroke();
    ctx.restore();

    // Giant ghost background typography (signature look of styles/40.mp4)
    const word = String(bgWatermark || '').trim().toUpperCase();
    if (word) {
      ctx.save();
      const fontSize = Math.round(Math.min(W, H) * 0.25);
      ctx.font = `900 ${fontSize}px ${FONT_DISPLAY}`;
      ctx.strokeStyle = theme.ghostText;
      ctx.lineWidth = Math.max(2, fontSize * 0.015);
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      const stepY = fontSize * 1.15;
      const shiftX = -((globalTime * 18) % (fontSize * 3));
      for (let row = 0; row < Math.ceil(H / stepY) + 1; row++) {
        const y = row * stepY + fontSize * 0.4;
        const x = shiftX + (row % 2 === 0 ? -40 : -160);
        ctx.strokeText(`${word}  ${word}  ${word}`, x, y);
      }
      ctx.restore();
    }

    // Subtle floating bokeh rings
    ctx.save();
    ctx.strokeStyle = theme.isLight ? 'rgba(37, 99, 235, 0.08)' : 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) {
      const px = ((i * 271.3 + globalTime * (12 + i * 3)) % (W + 160)) - 80;
      const py = ((i * 319.7 + Math.sin(globalTime * 0.6 + i) * 40) % H + H) % H;
      const rad = 14 + (i % 3) * 18;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawTopChrome(ctx, W, H, layout, sceneIdx, totalScenes, globalProgress, scene, theme, project, localTime) {
    const padX = layout.padX;
    const barY = layout.progressY;
    const barH = Math.max(6, Math.round(layout.u * 0.008));

    if (project.showProgress !== false) {
      ctx.save();
      ctx.fillStyle = theme.progressTrack;
      rr(ctx, padX, barY, W - padX * 2, barH, barH / 2);
      ctx.fill();

      const fillW = Math.max(barH * 2, (W - padX * 2) * clamp01(globalProgress));
      const pGrad = ctx.createLinearGradient(padX, barY, padX + fillW, barY);
      pGrad.addColorStop(0, theme.accent);
      pGrad.addColorStop(1, theme.accent2);
      ctx.fillStyle = pGrad;
      if (!theme.isLight) {
        ctx.shadowColor = theme.accent;
        ctx.shadowBlur = 14;
      }
      rr(ctx, padX, barY, fillW, barH, barH / 2);
      ctx.fill();
      ctx.restore();
    }

    if (project.showCounter !== false && scene.type !== 'hero') {
      const headerY = layout.headerY;
      const entry = easeOutCubic(localTime / 0.35);
      ctx.save();
      ctx.globalAlpha = entry;
      const numStr = String(sceneIdx + 1).padStart(2, '0');
      const totStr = String(totalScenes).padStart(2, '0');
      const bigSize = Math.round(layout.u * 0.064);
      const smallSize = Math.round(layout.u * 0.032);

      ctx.font = `800 ${bigSize}px ${FONT_MONO}`;
      ctx.fillStyle = theme.counterColor;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillText(numStr, padX, headerY);
      const nw = ctx.measureText(numStr).width;

      ctx.font = `600 ${smallSize}px ${FONT_MONO}`;
      ctx.fillStyle = theme.muted;
      ctx.fillText(` / ${totStr}`, padX + nw + 2, headerY + bigSize * 0.14);
      const tw = ctx.measureText(` / ${totStr}`).width;

      // Divider line
      const lineStart = padX + nw + tw + 22;
      let pillW = 0;
      if (scene.kicker) {
        const pillFs = Math.round(layout.u * 0.02);
        const res = drawPill(ctx, scene.kicker, W - padX, headerY - pillFs, pillFs, theme, {
          alignRight: true,
          uppercase: true,
          mono: true,
          elevated: theme.isLight,
          glow: !theme.isLight,
          bg: theme.isLight ? '#ffffff' : 'rgba(10, 22, 24, 0.85)',
        });
        pillW = res.w + 22;
      }

      const lineEnd = W - padX - pillW;
      if (lineEnd > lineStart + 20) {
        ctx.strokeStyle = theme.subtle;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(lineStart, headerY + 2);
        ctx.lineTo(lineStart + (lineEnd - lineStart) * entry, headerY + 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawCaptions(ctx, W, H, layout, scene, localTime, duration, theme, project) {
    if (project.showCaptions === false) return;
    const raw = String(scene.narration || scene.title || '').replace(/[\[\]]/g, '').trim();
    const words = raw.split(/\s+/).filter(Boolean);
    if (!words.length) return;

    const effectiveDur = Math.max(0.8, duration - 0.18);
    const activeIdx = Math.min(words.length - 1, Math.floor((localTime / effectiveDur) * words.length));
    const groupSize = 4;
    const groupIdx = Math.floor(activeIdx / groupSize);
    const slice = words.slice(groupIdx * groupSize, (groupIdx + 1) * groupSize);
    const activeInGroup = activeIdx - groupIdx * groupSize;

    const fontSize = Math.round(layout.u * 0.036);
    const pillPadX = fontSize * 0.44;
    const gap = fontSize * 0.36;
    const capY = layout.captionY;

    ctx.save();
    ctx.font = `800 ${fontSize}px ${FONT_DISPLAY}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    const rawWidths = slice.map((w) => ctx.measureText(w).width);
    const slotWidths = rawWidths.map((w, i) => (i === activeInGroup ? w + pillPadX * 2 : w));
    const totalW = slotWidths.reduce((a, b) => a + b, 0) + gap * Math.max(0, slice.length - 1);
    let cx = W / 2 - totalW / 2;

    // Slight pop when word switches
    const wordDur = effectiveDur / words.length;
    const wordLocal = (localTime % wordDur) / wordDur;
    const pop = 1 + 0.06 * Math.exp(-wordLocal * 9);

    slice.forEach((word, i) => {
      const slotW = slotWidths[i];
      if (i === activeInGroup) {
        const bh = fontSize * 1.5;
        ctx.save();
        ctx.translate(cx + slotW / 2, capY);
        ctx.scale(pop, pop);
        ctx.fillStyle = theme.accent;
        if (!theme.isLight) {
          ctx.shadowColor = theme.accent;
          ctx.shadowBlur = 22;
        } else {
          ctx.shadowColor = 'rgba(37,99,235,0.28)';
          ctx.shadowBlur = 16;
          ctx.shadowOffsetY = 5;
        }
        rr(ctx, -slotW / 2, -bh / 2, slotW, bh, fontSize * 0.28);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.fillStyle = theme.accentText;
        ctx.textAlign = 'center';
        ctx.fillText(word, 0, 1);
        ctx.restore();
      } else {
        ctx.fillStyle = i < activeInGroup ? theme.captionInactive : theme.captionFuture;
        ctx.fillText(word, cx, capY + 1);
      }
      cx += slotW + gap;
    });
    ctx.restore();
  }

  function drawCircularAvatar(ctx, cx, cy, r, avatarImg, nickname, theme) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.closePath();
    ctx.save();
    ctx.clip();
    if (avatarImg && avatarImg.complete && avatarImg.naturalWidth > 0) {
      // Cover-crop square
      const iw = avatarImg.naturalWidth;
      const ih = avatarImg.naturalHeight;
      const side = Math.min(iw, ih);
      const sx = (iw - side) / 2;
      const sy = (ih - side) / 2;
      ctx.drawImage(avatarImg, sx, sy, side, side, cx - r, cy - r, r * 2, r * 2);
    } else {
      const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
      g.addColorStop(0, theme.accent);
      g.addColorStop(1, theme.accent2);
      ctx.fillStyle = g;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      const initials = String(nickname || 'MS').replace(/^@/, '').trim().slice(0, 2).toUpperCase() || 'MS';
      ctx.font = `900 ${Math.round(r * 0.78)}px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.accentText;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(initials, cx, cy + r * 0.04);
    }
    ctx.restore();
    ctx.strokeStyle = theme.accent;
    ctx.lineWidth = Math.max(2, r * 0.08);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawWatermark(ctx, W, H, layout, project, theme, avatarImg) {
    const mode = project.watermarkMode || 'throughout';
    if (mode === 'off' || mode === 'end') return;
    const wm = String(project.watermark || '').trim();
    const authorName = String(project.authorName || '').trim();
    const hasAvatar = Boolean(avatarImg && avatarImg.complete && avatarImg.naturalWidth > 0);
    if (!wm && !authorName && !hasAvatar) return;

    const alpha = Math.max(0.2, Math.min(1, Number(project.watermarkOpacity ?? 0.85)));
    const pos = project.watermarkPos || 'bottom-center';
    const showTwoLine = Boolean(authorName);
    const nameFs = Math.round(layout.u * 0.023);
    const handleFs = Math.round(layout.u * (showTwoLine ? 0.0185 : 0.023));
    const avR = hasAvatar || project.showAvatarBadge !== false ? Math.round(layout.u * (showTwoLine ? 0.026 : 0.021)) : 0;
    const padLeft = Math.round(layout.u * 0.01);
    const padRight = Math.round(layout.u * 0.022);
    const innerGap = avR && (wm || authorName) ? Math.round(layout.u * 0.014) : 0;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `800 ${nameFs}px ${FONT_DISPLAY}`;
    const nameW = showTwoLine ? ctx.measureText(authorName).width : 0;
    ctx.font = `600 ${handleFs}px ${FONT_MONO}`;
    const handleW = wm ? ctx.measureText(wm).width : 0;
    const textW = Math.max(nameW, handleW);

    const pillH = Math.max(avR * 2 + Math.round(layout.u * 0.014), showTwoLine ? Math.round(layout.u * 0.064) : Math.round(layout.u * 0.048));
    const pillW = padLeft + avR * 2 + innerGap + textW + padRight;

    let px = W / 2 - pillW / 2;
    let py = layout.watermarkY - pillH / 2;
    if (pos === 'top-left') {
      px = layout.padX;
      py = layout.progressY + Math.round(layout.u * 0.03);
    } else if (pos === 'top-right') {
      px = W - layout.padX - pillW;
      py = layout.progressY + Math.round(layout.u * 0.03);
    } else if (pos === 'bottom-right') {
      px = W - layout.padX - pillW;
      py = layout.watermarkY - pillH / 2;
    }

    ctx.fillStyle = theme.isLight ? 'rgba(255,255,255,0.86)' : 'rgba(17, 24, 34, 0.86)';
    ctx.strokeStyle = theme.isLight ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.10)';
    ctx.lineWidth = 1.8;
    rr(ctx, px, py, pillW, pillH, pillH / 2);
    ctx.fill();
    ctx.stroke();

    let cx = px + padLeft;
    if (avR > 0) {
      drawCircularAvatar(ctx, cx + avR, py + pillH / 2, avR, avatarImg, authorName || wm, theme);
      cx += avR * 2 + innerGap;
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    if (showTwoLine && wm) {
      ctx.font = `800 ${nameFs}px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.text;
      ctx.fillText(authorName, cx, py + pillH * 0.37);
      ctx.font = `600 ${handleFs}px ${FONT_MONO}`;
      ctx.fillStyle = theme.muted;
      ctx.fillText(wm, cx, py + pillH * 0.69);
    } else if (showTwoLine) {
      ctx.font = `800 ${nameFs}px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.text;
      ctx.fillText(authorName, cx, py + pillH / 2 + 1);
    } else if (wm) {
      ctx.font = `700 ${handleFs}px ${FONT_MONO}`;
      ctx.fillStyle = theme.text;
      ctx.fillText(wm, cx, py + pillH / 2 + 1);
    }
    ctx.restore();
  }

  function drawOutroCard(ctx, W, H, layout, project, theme, avatarImg, localTime, globalTime) {
    const enter = easeOutBack(localTime / 0.55);
    const fade = easeOutCubic(localTime / 0.35);
    const pulse = 1 + 0.04 * Math.sin(globalTime * 4.2);
    const u = layout.u;
    const cx = W / 2;
    const cy = H * 0.42;
    const avR = Math.round(u * 0.13);
    const authorName = String(project.authorName || '').trim();
    const handle = String(project.watermark || '@motion_studio').trim() || '@motion_studio';
    const ctaText = String(project.outroText || 'Подписывайся, чтобы не пропустить новое').trim();
    const ctaBtn = String(project.outroButton || 'Подписаться').trim();

    ctx.save();
    ctx.globalAlpha = fade;

    // Animated expanding accent ring behind avatar
    const ringPhase = (localTime * 0.85) % 1;
    ctx.strokeStyle = theme.accent;
    ctx.globalAlpha = fade * (1 - ringPhase) * 0.45;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx, cy, avR * (1.08 + ringPhase * 0.55), 0, Math.PI * 2);
    ctx.stroke();

    ctx.globalAlpha = fade;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(enter, enter);
    if (!theme.isLight) {
      ctx.shadowColor = theme.accent;
      ctx.shadowBlur = 45;
    }
    drawCircularAvatar(ctx, 0, 0, avR, avatarImg, authorName || handle, theme);
    ctx.restore();

    // Name & handle
    let nameY = cy + avR + Math.round(u * 0.072);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (authorName) {
      ctx.font = `900 ${Math.round(u * 0.062)}px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.text;
      ctx.fillText(authorName, cx, nameY, W - layout.padX * 2);
      nameY += Math.round(u * 0.056);
      ctx.font = `600 ${Math.round(u * 0.032)}px ${FONT_MONO}`;
      ctx.fillStyle = theme.muted;
      ctx.fillText(handle, cx, nameY, W - layout.padX * 2);
    } else {
      ctx.font = `900 ${Math.round(u * 0.062)}px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.text;
      ctx.fillText(handle, cx, nameY, W - layout.padX * 2);
    }

    // Subtitle CTA
    if (ctaText) {
      const subY = nameY + Math.round(u * 0.068);
      ctx.font = `600 ${Math.round(u * 0.03)}px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.muted;
      const lines = wrapPlainLines(ctx, ctaText, W - layout.padX * 2.5, 2);
      lines.forEach((ln, i) => ctx.fillText(ln, cx, subY + i * Math.round(u * 0.04)));
    }

    // Pulsing Follow button pill
    if (ctaBtn) {
      const btnY = nameY + Math.round(u * 0.168);
      const bfs = Math.round(u * 0.03);
      ctx.save();
      ctx.translate(cx, btnY);
      ctx.scale(pulse, pulse);
      ctx.font = `800 ${bfs}px ${FONT_DISPLAY}`;
      const bw = ctx.measureText(ctaBtn).width + bfs * 2.4;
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
      ctx.fillText(ctaBtn, 0, 1);
      ctx.restore();
    }

    ctx.restore();
  }

  /* ==============================================================
     10 SCENE BLOCK RENDERERS
     ============================================================== */

  function drawBlock(ctx, box, scene, localTime, duration, theme, u) {
    const { x, y, w, h } = box;
    const type = scene.type || 'card';
    const d = scene.data || {};
    const tCard = easeOutCubic(localTime / 0.48);
    const tDetail = easeOutCubic((localTime - 0.16) / 0.55);
    const tHighlight = easeOutCubic((localTime - 0.32) / 0.55);
    const rad = Math.round(u * 0.032);
    const pad = Math.round(Math.min(w, h) * 0.085);

    if (type === 'chalkboard' && global.LiveStickman) {
      return global.LiveStickman.drawChalkboardBlock(
        ctx,
        box,
        scene,
        localTime,
        duration,
        theme,
        u,
        drawRichText,
        FONT_DISPLAY,
        FONT_MONO
      );
    }

    if (type === 'hero') {
      let cy = y + h * 0.08;
      if (scene.pill) {
        const pillRes = drawPill(ctx, scene.pill, x, cy, Math.round(u * 0.024), theme, {
          elevated: theme.isLight,
          glow: !theme.isLight,
        });
        cy += pillRes.h + Math.round(u * 0.04);
      }
      const titleFs = Math.round(Math.min(w * 0.095, u * 0.074));
      const lh = Math.round(titleFs * 1.18);
      const usedH = drawRichText(ctx, scene.title, x, cy, w, titleFs, 900, lh, theme, {
        maxLines: 4,
        highlightProgress: tHighlight,
      });
      cy += usedH + Math.round(u * 0.032);

      if (scene.subtitle) {
        ctx.save();
        ctx.globalAlpha = tDetail;
        const barH = Math.round(u * 0.048);
        if (d.showBar !== false) {
          ctx.fillStyle = theme.accent;
          rr(ctx, x, cy, Math.max(5, Math.round(u * 0.007)), barH * tDetail, 4);
          ctx.fill();
        }
        const subX = d.showBar !== false ? x + Math.round(u * 0.028) : x;
        ctx.font = `600 ${Math.round(u * 0.03)}px ${FONT_DISPLAY}`;
        ctx.fillStyle = theme.muted;
        ctx.textBaseline = 'top';
        const lines = wrapPlainLines(ctx, scene.subtitle, w - (subX - x), 3);
        lines.forEach((ln, li) => {
          ctx.fillText(ln, subX, cy + 2 + li * Math.round(u * 0.04));
        });
        ctx.restore();
      }
      return;
    }

    if (type === 'metric') {
      let cy = y + h * 0.07;
      if (scene.pill) {
        const pillRes = drawPill(ctx, scene.pill, x, cy, Math.round(u * 0.023), theme, {
          elevated: theme.isLight,
          glow: !theme.isLight,
        });
        cy += pillRes.h + Math.round(u * 0.036);
      }

      const targetNum = Number.isFinite(Number(d.numericTarget)) ? Number(d.numericTarget) : null;
      const animP = easeOutQuint((localTime - 0.08) / 0.95);
      let displayVal = String(d.value || '100');
      if (targetNum !== null && /^[\+\-]?\d/.test(displayVal)) {
        const isFloat = String(d.value).includes('.') || String(d.value).includes(',');
        const suffix = displayVal.replace(/^[\+\-]?[\d\s,.]+/, '');
        const prefix = displayVal.startsWith('+') ? '+' : '';
        const cur = targetNum * animP;
        displayVal = prefix + (isFloat ? cur.toFixed(1) : Math.round(cur).toString()) + suffix;
      }

      const bigFs = Math.round(Math.min(w * 0.22, u * 0.165));
      ctx.save();
      ctx.font = `900 ${bigFs}px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.text;
      ctx.textBaseline = 'alphabetic';
      const numBaseY = cy + bigFs * 0.88;
      if (!theme.isLight) {
        ctx.shadowColor = theme.accentSoft;
        ctx.shadowBlur = 32;
      }
      ctx.fillText(displayVal, x, numBaseY);
      const nw = ctx.measureText(displayVal).width;
      ctx.shadowBlur = 0;

      if (d.unit) {
        const unitFs = Math.round(bigFs * 0.42);
        ctx.font = `800 ${unitFs}px ${FONT_DISPLAY}`;
        ctx.fillStyle = theme.accent;
        ctx.fillText(d.unit, x + nw + 14, numBaseY);
      }

      // Accent underline bar
      const lineY = numBaseY + Math.round(u * 0.028);
      ctx.fillStyle = theme.accent;
      rr(ctx, x, lineY, Math.round(w * 0.22 * animP), Math.max(7, Math.round(u * 0.01)), 6);
      ctx.fill();
      ctx.restore();

      cy = numBaseY + Math.round(u * 0.068);
      const titleFs = Math.round(Math.min(w * 0.068, u * 0.056));
      const usedH = drawRichText(ctx, scene.title, x, cy, w, titleFs, 800, titleFs * 1.2, theme, {
        maxLines: 3,
        highlightProgress: tHighlight,
      });
      cy += usedH + Math.round(u * 0.022);
      if (scene.subtitle) {
        ctx.save();
        ctx.globalAlpha = tDetail;
        ctx.font = `500 ${Math.round(u * 0.028)}px ${FONT_DISPLAY}`;
        ctx.fillStyle = theme.muted;
        ctx.textBaseline = 'top';
        wrapPlainLines(ctx, scene.subtitle, w, 2).forEach((ln, li) => {
          ctx.fillText(ln, x, cy + li * Math.round(u * 0.038));
        });
        ctx.restore();
      }
      return;
    }

    // Card-based layouts (glow frame for spotlight cards)
    const glowTypes = ['toggle', 'equation', 'vs', 'myth-fact', 'pricing', 'cta', 'alert'];
    drawCardFrame(ctx, x, y, w, h, rad, theme, glowTypes.includes(type));

    // 23 New v0.2.0 Animated Card Renderers (studio/public/cards-extra.js)
    if (global.CardsExtra && global.CardsExtra.EXTRA_TYPES && global.CardsExtra.EXTRA_TYPES.includes(type)) {
      const handled = global.CardsExtra.drawExtraBlock(ctx, box, scene, localTime, duration, theme, u, {
        rr,
        drawPill,
        drawRichText,
        wrapPlainLines,
        clamp01,
        easeOutCubic,
        easeOutQuint,
        easeOutBack,
        FONT_DISPLAY,
        FONT_MONO,
      });
      if (handled) return;
    }

    const innerX = x + pad;
    const innerY = y + pad;
    const innerW = w - pad * 2;
    const innerH = h - pad * 2;

    if (type === 'card') {
      let cy = innerY;
      if (scene.pill) {
        const pillRes = drawPill(ctx, scene.pill, innerX, cy, Math.round(u * 0.021), theme);
        if (d.rightLabel) {
          ctx.save();
          ctx.font = `600 ${Math.round(u * 0.021)}px ${FONT_DISPLAY}`;
          ctx.fillStyle = theme.muted;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.fillText(d.rightLabel, innerX + innerW, cy + pillRes.h / 2);
          ctx.restore();
        }
        cy += pillRes.h + Math.round(u * 0.035);
      }
      const titleFs = Math.round(Math.min(innerW * 0.072, u * 0.056));
      drawRichText(ctx, scene.title, innerX, cy, innerW, titleFs, 800, titleFs * 1.24, theme, {
        maxLines: 4,
        highlightProgress: tHighlight,
      });

      if (scene.subtitle) {
        ctx.save();
        ctx.globalAlpha = tDetail;
        const subFs = Math.round(u * 0.028);
        ctx.font = `500 ${subFs}px ${FONT_DISPLAY}`;
        ctx.fillStyle = theme.muted;
        ctx.textBaseline = 'bottom';
        const lines = wrapPlainLines(ctx, scene.subtitle, innerW, 3);
        const startBottom = innerY + innerH - (lines.length - 1) * (subFs * 1.35);
        lines.forEach((ln, li) => {
          ctx.fillText(ln, innerX, startBottom + li * (subFs * 1.35));
        });
        ctx.restore();
      }
      return;
    }

    if (type === 'chart') {
      let cy = innerY;
      // Floating tilted badge on top-right edge
      if (d.badge) {
        ctx.save();
        const badgePop = easeOutBack((localTime - 0.18) / 0.45);
        ctx.translate(x + w - pad * 1.15, y + 4);
        ctx.rotate(-0.08);
        ctx.scale(badgePop, badgePop);
        const bfs = Math.round(u * 0.025);
        ctx.font = `800 ${bfs}px ${FONT_DISPLAY}`;
        const bw = ctx.measureText(d.badge).width + bfs * 1.8;
        const bh = bfs * 2.0;
        ctx.fillStyle = theme.accent;
        ctx.shadowColor = theme.isLight ? 'rgba(37,99,235,0.35)' : theme.accent;
        ctx.shadowBlur = 18;
        rr(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = theme.accentText;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(d.badge, 0, 1);
        ctx.restore();
      }

      if (scene.pill) {
        const pr = drawPill(ctx, scene.pill, innerX, cy, Math.round(u * 0.02), theme);
        if (d.stat) {
          ctx.save();
          ctx.globalAlpha = tDetail;
          ctx.font = `900 ${Math.round(u * 0.036)}px ${FONT_DISPLAY}`;
          ctx.fillStyle = theme.accent;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.fillText(d.stat, innerX + innerW, cy + pr.h / 2 + 2);
          ctx.restore();
        }
        cy += pr.h + Math.round(u * 0.026);
      }

      const tFs = Math.round(Math.min(innerW * 0.062, u * 0.044));
      cy += drawRichText(ctx, scene.title, innerX, cy, innerW, tFs, 800, tFs * 1.18, theme, {
        maxLines: 2,
        highlightProgress: tHighlight,
      });
      cy += Math.round(u * 0.024);

      // Chart plot area
      const footerH = scene.subtitle ? Math.round(u * 0.055) : 12;
      const plotX = innerX;
      const plotY = cy;
      const plotW = innerW;
      const plotH = Math.max(120, innerY + innerH - cy - footerH);

      ctx.save();
      ctx.fillStyle = theme.isLight ? '#f8fafc' : 'rgba(255,255,255,0.03)';
      ctx.strokeStyle = theme.subtle;
      ctx.lineWidth = 1.5;
      rr(ctx, plotX, plotY, plotW, plotH, Math.round(u * 0.018));
      ctx.fill();
      ctx.stroke();

      // Horizontal dashed guide lines
      ctx.strokeStyle = theme.isLight ? 'rgba(15,23,42,0.08)' : 'rgba(255,255,255,0.07)';
      ctx.setLineDash([8, 8]);
      for (let g = 1; g <= 3; g++) {
        const gy = plotY + (plotH * g) / 4;
        ctx.beginPath();
        ctx.moveTo(plotX + 20, gy);
        ctx.lineTo(plotX + plotW - 20, gy);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      const ptsRaw = Array.isArray(d.points) && d.points.length >= 2 ? d.points : [12, 20, 34, 52, 74, 100];
      const maxP = Math.max(1, ...ptsRaw);
      const padPlotX = 36;
      const padPlotY = 32;
      const coords = ptsRaw.map((v, i) => ({
        px: plotX + padPlotX + ((plotW - padPlotX * 2) * i) / (ptsRaw.length - 1),
        py: plotY + plotH - padPlotY - (Math.max(0, v) / maxP) * (plotH - padPlotY * 2),
      }));

      const drawP = easeInOutCubic((localTime - 0.12) / 1.15);
      // Clip left->right for silky progressive reveal
      const revealRightX = plotX + padPlotX + (plotW - padPlotX * 2) * drawP;
      ctx.save();
      ctx.beginPath();
      ctx.rect(plotX, plotY, Math.max(0, revealRightX - plotX + 18), plotH);
      ctx.clip();

      const drawSmoothCurve = () => {
        ctx.moveTo(coords[0].px, coords[0].py);
        for (let i = 0; i < coords.length - 1; i++) {
          const p0 = coords[Math.max(0, i - 1)];
          const p1 = coords[i];
          const p2 = coords[i + 1];
          const p3 = coords[Math.min(coords.length - 1, i + 2)];
          const t = 0.22;
          const cp1x = p1.px + (p2.px - p0.px) * t;
          const cp1y = p1.py + (p2.py - p0.py) * t;
          const cp2x = p2.px - (p3.px - p1.px) * t;
          const cp2y = p2.py - (p3.py - p1.py) * t;
          ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.px, p2.py);
        }
      };

      // Area fill
      ctx.beginPath();
      ctx.moveTo(coords[0].px, plotY + plotH - padPlotY * 0.65);
      ctx.lineTo(coords[0].px, coords[0].py);
      for (let i = 0; i < coords.length - 1; i++) {
        const p0 = coords[Math.max(0, i - 1)];
        const p1 = coords[i];
        const p2 = coords[i + 1];
        const p3 = coords[Math.min(coords.length - 1, i + 2)];
        const t = 0.22;
        ctx.bezierCurveTo(
          p1.px + (p2.px - p0.px) * t,
          p1.py + (p2.py - p0.py) * t,
          p2.px - (p3.px - p1.px) * t,
          p2.py - (p3.py - p1.py) * t,
          p2.px,
          p2.py
        );
      }
      ctx.lineTo(coords[coords.length - 1].px, plotY + plotH - padPlotY * 0.65);
      ctx.closePath();
      const areaG = ctx.createLinearGradient(0, plotY, 0, plotY + plotH);
      areaG.addColorStop(0, theme.isLight ? 'rgba(37,99,235,0.22)' : theme.accentSoft);
      areaG.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = areaG;
      ctx.fill();

      // Line stroke
      ctx.beginPath();
      drawSmoothCurve();
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = Math.max(5, Math.round(u * 0.008));
      ctx.lineCap = 'round';
      if (!theme.isLight) {
        ctx.shadowColor = theme.accent;
        ctx.shadowBlur = 14;
      }
      ctx.stroke();
      ctx.restore();

      // Glowing endpoint dot tracked along polyline
      const segFloat = drawP * (coords.length - 1);
      const si = Math.min(coords.length - 2, Math.floor(segFloat));
      const sf = segFloat - si;
      const dotX = coords[si].px + (coords[si + 1].px - coords[si].px) * sf;
      const dotY = coords[si].py + (coords[si + 1].py - coords[si].py) * sf;
      ctx.beginPath();
      ctx.arc(dotX, dotY, Math.round(u * 0.015), 0, Math.PI * 2);
      ctx.fillStyle = theme.isLight ? '#ffffff' : theme.bgBase;
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = Math.max(5, Math.round(u * 0.007));
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      if (scene.subtitle) {
        ctx.save();
        ctx.font = `500 ${Math.round(u * 0.025)}px ${FONT_DISPLAY}`;
        ctx.fillStyle = theme.muted;
        ctx.textBaseline = 'bottom';
        ctx.fillText(scene.subtitle, innerX, innerY + innerH, innerW);
        ctx.restore();
      }
      return;
    }

    if (type === 'gauge') {
      let cy = innerY;
      if (scene.pill) {
        const pr = drawPill(ctx, scene.pill, innerX, cy, Math.round(u * 0.02), theme);
        cy += pr.h + Math.round(u * 0.026);
      }
      const tFs = Math.round(Math.min(innerW * 0.058, u * 0.042));
      cy += drawRichText(ctx, scene.title, innerX, cy, innerW, tFs, 800, tFs * 1.32, theme, {
        maxLines: 2,
        highlightProgress: tHighlight,
      });

      const pctTarget = Math.max(0, Math.min(100, Number(d.percent ?? 17)));
      const animP = easeOutBack((localTime - 0.14) / 0.95);
      const pctCur = pctTarget * clamp01(easeOutCubic((localTime - 0.14) / 0.95));

      const topPad = Math.round(u * 0.036);
      const bottomPad = Math.round(u * 0.032);
      const labelReserve = d.label ? Math.round(u * 0.038) : 0;
      const availH = Math.max(84, innerY + innerH - cy - topPad - bottomPad - labelReserve);
      const radius = Math.max(44, Math.min(innerW * 0.29, availH / 1.72));
      const strokeW = Math.max(8, Math.round(radius * 0.145));
      const gcx = innerX + innerW / 2;
      const gcy = cy + topPad + strokeW * 0.6 + radius;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineWidth = strokeW;

      // Track
      ctx.strokeStyle = theme.isLight ? '#e2e8f0' : 'rgba(255,255,255,0.10)';
      ctx.beginPath();
      ctx.arc(gcx, gcy, radius, Math.PI, 0, false);
      ctx.stroke();

      // Colored zone segments
      ctx.strokeStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(gcx, gcy, radius, Math.PI, Math.PI + Math.PI * 0.33, false);
      ctx.stroke();

      ctx.strokeStyle = '#d97706';
      ctx.beginPath();
      ctx.arc(gcx, gcy, radius, Math.PI + Math.PI * 0.36, Math.PI + Math.PI * 0.68, false);
      ctx.stroke();

      // Needle
      const angle = Math.PI + (Math.PI * (pctTarget / 100)) * animP;
      const nx = gcx + Math.cos(angle) * (radius * 0.78);
      const ny = gcy + Math.sin(angle) * (radius * 0.78);
      ctx.strokeStyle = theme.text;
      ctx.lineWidth = Math.max(6, Math.round(radius * 0.06));
      ctx.beginPath();
      ctx.moveTo(gcx, gcy);
      ctx.lineTo(nx, ny);
      ctx.stroke();

      ctx.fillStyle = theme.isLight ? '#ffffff' : theme.cardBg;
      ctx.strokeStyle = theme.text;
      ctx.lineWidth = Math.max(5, Math.round(radius * 0.055));
      ctx.beginPath();
      ctx.arc(gcx, gcy, Math.round(radius * 0.095), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Readout
      const valFs = Math.round(radius * 0.46);
      ctx.font = `900 ${valFs}px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.text;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(`${Math.round(pctCur)}%`, gcx, gcy + radius * 0.16);

      if (d.label) {
        ctx.font = `600 ${Math.round(u * 0.023)}px ${FONT_DISPLAY}`;
        ctx.fillStyle = theme.muted;
        ctx.textBaseline = 'bottom';
        ctx.fillText(d.label, gcx, innerY + innerH, innerW);
      }
      ctx.restore();
      return;
    }

    if (type === 'toggle') {
      let cy = innerY;
      if (scene.pill) {
        const pr = drawPill(ctx, scene.pill, innerX, cy, Math.round(u * 0.02), theme);
        cy += pr.h + Math.round(u * 0.026);
      }
      const tFs = Math.round(Math.min(innerW * 0.062, u * 0.044));
      cy += drawRichText(ctx, scene.title, innerX, cy, innerW, tFs, 800, tFs * 1.18, theme, {
        maxLines: 2,
        highlightProgress: tHighlight,
      });

      const activeRight = d.activeRight !== false;
      const flipStart = Math.min(0.85, duration * 0.25);
      const rawFlip = easeInOutCubic((localTime - flipStart) / 0.42);
      const knobT = activeRight ? rawFlip : 1 - rawFlip;

      const labelY = cy + Math.round(u * 0.04);
      const lblFs = Math.round(u * 0.026);
      ctx.save();
      ctx.font = `800 ${lblFs}px ${FONT_DISPLAY}`;
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillStyle = knobT < 0.5 ? theme.accent : theme.muted;
      ctx.globalAlpha = knobT < 0.5 ? 1 : 0.45;
      ctx.fillText(d.leftLabel || 'Было', innerX, labelY);

      ctx.textAlign = 'right';
      ctx.fillStyle = knobT >= 0.5 ? theme.accent : theme.muted;
      ctx.globalAlpha = knobT >= 0.5 ? 1 : 0.45;
      ctx.fillText(d.rightLabel || 'Стало', innerX + innerW, labelY);
      ctx.restore();

      // Big toggle track
      const trackW = Math.min(innerW * 0.56, Math.round(u * 0.34));
      const trackH = Math.round(trackW * 0.48);
      const tx = innerX + (innerW - trackW) / 2;
      const ty = labelY + Math.round(u * 0.045);

      ctx.save();
      if (knobT > 0.2 && !theme.isLight) {
        ctx.shadowColor = theme.accent;
        ctx.shadowBlur = 38 * knobT;
      }
      ctx.fillStyle = knobT > 0.5 ? theme.accent : theme.isLight ? '#cbd5e1' : 'rgba(255,255,255,0.14)';
      rr(ctx, tx, ty, trackW, trackH, trackH / 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      const kPad = trackH * 0.11;
      const kR = (trackH - kPad * 2) / 2;
      const kMinX = tx + kPad + kR;
      const kMaxX = tx + trackW - kPad - kR;
      const kx = kMinX + (kMaxX - kMinX) * knobT;
      const ky = ty + trackH / 2;

      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0,0,0,0.28)';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(kx, ky, kR, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Center pupil dot
      ctx.fillStyle = theme.isLight ? '#0f172a' : theme.bgBase;
      ctx.beginPath();
      ctx.arc(kx, ky, kR * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const afterY = ty + trackH + Math.round(u * 0.036);
      if (d.badge) {
        const bfs = Math.round(u * 0.022);
        ctx.save();
        ctx.font = `800 ${bfs}px ${FONT_DISPLAY}`;
        const bw = ctx.measureText(d.badge).width + bfs * 1.8;
        drawPill(ctx, d.badge, innerX + (innerW - bw) / 2 - bfs * 0.2, afterY, bfs, theme, { dot: false });
        ctx.restore();
      }
      if (d.caption || scene.subtitle) {
        ctx.save();
        ctx.font = `600 ${Math.round(u * 0.025)}px ${FONT_DISPLAY}`;
        ctx.fillStyle = theme.muted;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(d.caption || scene.subtitle, innerX + innerW / 2, innerY + innerH, innerW);
        ctx.restore();
      }
      return;
    }

    if (type === 'steps') {
      let cy = innerY;
      if (scene.pill) {
        const pr = drawPill(ctx, scene.pill, innerX, cy, Math.round(u * 0.02), theme);
        cy += pr.h + Math.round(u * 0.022);
      }
      const tFs = Math.round(Math.min(innerW * 0.06, u * 0.044));
      cy += drawRichText(ctx, scene.title, innerX, cy, innerW, tFs, 800, tFs * 1.16, theme, {
        maxLines: 2,
        highlightProgress: tHighlight,
      });
      cy += Math.round(u * 0.028);

      const items = Array.isArray(d.items) && d.items.length ? d.items.slice(0, 4) : [];
      const activeIdx = Math.max(0, Math.min(items.length - 1, Number(d.activeIndex ?? 1)));
      const gap = Math.round(u * 0.018);
      const itemH = Math.max(70, Math.floor((innerY + innerH - cy - gap * (items.length - 1)) / Math.max(1, items.length)));

      items.forEach((it, i) => {
        const st = easeOutCubic((localTime - 0.14 - i * 0.16) / 0.42);
        const iy = cy + i * (itemH + gap) + (1 - st) * 24;
        const isActive = i === activeIdx;

        ctx.save();
        ctx.globalAlpha = st;
        ctx.fillStyle = isActive ? (theme.isLight ? theme.accentSoft : 'rgba(16, 245, 155, 0.08)') : theme.cardBg2;
        if (isActive && theme.accent === '#7c86ff') ctx.fillStyle = 'rgba(124, 134, 255, 0.12)';
        if (isActive && theme.accent === '#fb923c') ctx.fillStyle = 'rgba(251, 146, 60, 0.12)';
        ctx.strokeStyle = isActive ? theme.accentBorder : theme.subtle;
        ctx.lineWidth = isActive ? 2.5 : 1.5;
        if (isActive && !theme.isLight) {
          ctx.shadowColor = theme.accentSoft;
          ctx.shadowBlur = 24;
        }
        rr(ctx, innerX, iy, innerW, itemH, Math.round(u * 0.02));
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.stroke();

        // Number badge
        const nb = Math.round(Math.min(itemH * 0.62, u * 0.064));
        const nx = innerX + Math.round(u * 0.024);
        const ny = iy + (itemH - nb) / 2;
        ctx.fillStyle = isActive ? theme.accent : theme.subtle;
        rr(ctx, nx, ny, nb, nb, Math.round(nb * 0.24));
        ctx.fill();
        ctx.font = `900 ${Math.round(nb * 0.4)}px ${FONT_MONO}`;
        ctx.fillStyle = isActive ? theme.accentText : theme.accent;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(it.num || `0${i + 1}`, nx + nb / 2, ny + nb / 2 + 1);

        // Text
        const tx = nx + nb + Math.round(u * 0.026);
        const tw = innerW - (tx - innerX) - 18;
        ctx.textAlign = 'left';
        ctx.font = `800 ${Math.round(u * 0.032)}px ${FONT_DISPLAY}`;
        ctx.fillStyle = theme.text;
        ctx.fillText(it.title || '', tx, iy + itemH * (it.desc ? 0.36 : 0.5), tw);
        if (it.desc) {
          ctx.font = `500 ${Math.round(u * 0.024)}px ${FONT_DISPLAY}`;
          ctx.fillStyle = theme.muted;
          ctx.fillText(it.desc, tx, iy + itemH * 0.68, tw);
        }
        ctx.restore();
      });
      return;
    }

    if (type === 'chat') {
      const avSize = Math.round(u * 0.072);
      ctx.save();
      ctx.fillStyle = theme.accent;
      if (!theme.isLight) {
        ctx.shadowColor = theme.accent;
        ctx.shadowBlur = 22;
      }
      rr(ctx, innerX, innerY, avSize, avSize, Math.round(avSize * 0.24));
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.font = `900 ${Math.round(avSize * 0.38)}px ${FONT_MONO}`;
      ctx.fillStyle = theme.accentText;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(d.avatar || 'TG').slice(0, 2), innerX + avSize / 2, innerY + avSize / 2 + 1);

      const nameX = innerX + avSize + Math.round(u * 0.022);
      ctx.textAlign = 'left';
      ctx.font = `800 ${Math.round(u * 0.034)}px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.text;
      ctx.fillText(d.sender || 'Живой клиент', nameX, innerY + avSize * 0.34, innerW - avSize - 130);

      ctx.font = `500 ${Math.round(u * 0.022)}px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.muted;
      ctx.fillText(d.role || 'Подписчик', nameX, innerY + avSize * 0.72, innerW - avSize - 130);

      ctx.textAlign = 'right';
      ctx.font = `600 ${Math.round(u * 0.022)}px ${FONT_DISPLAY}`;
      ctx.fillText(d.time || 'Сейчас', innerX + innerW, innerY + avSize * 0.4);
      ctx.restore();

      // Message bubble
      const bubbleY = innerY + avSize + Math.round(u * 0.032);
      const bubbleH = Math.max(100, innerY + innerH - bubbleY - Math.round(u * 0.078));
      const pop = easeOutCubic((localTime - 0.16) / 0.45);
      ctx.save();
      ctx.globalAlpha = pop;
      ctx.fillStyle = theme.isLight ? '#f1f5f9' : 'rgba(255,255,255,0.05)';
      ctx.strokeStyle = theme.subtle;
      ctx.lineWidth = 1.5;
      rr(ctx, innerX, bubbleY + (1 - pop) * 16, innerW, bubbleH, Math.round(u * 0.024));
      ctx.fill();
      ctx.stroke();

      const msgFs = Math.round(Math.min(innerW * 0.048, u * 0.035));
      ctx.font = `700 ${msgFs}px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      const lines = wrapPlainLines(ctx, d.message || scene.title, innerW - 56, 4);
      const totalLH = lines.length * (msgFs * 1.32);
      const textStartY = bubbleY + (bubbleH - totalLH) / 2 + (1 - pop) * 16;
      lines.forEach((ln, li) => {
        ctx.fillText(ln, innerX + 28, textStartY + li * (msgFs * 1.32));
      });
      ctx.restore();

      const footY = innerY + innerH - Math.round(u * 0.044);
      if (d.tag) {
        drawPill(ctx, d.tag, innerX, footY, Math.round(u * 0.02), theme);
      }
      if (d.status) {
        ctx.save();
        ctx.font = `700 ${Math.round(u * 0.023)}px ${FONT_DISPLAY}`;
        ctx.fillStyle = theme.muted;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(d.status, innerX + innerW, footY + Math.round(u * 0.02));
        ctx.restore();
      }
      return;
    }

    if (type === 'diagram') {
      let cy = innerY;
      if (scene.pill) {
        const pr = drawPill(ctx, scene.pill, innerX, cy, Math.round(u * 0.02), theme);
        cy += pr.h + Math.round(u * 0.022);
      }
      const tFs = Math.round(Math.min(innerW * 0.056, u * 0.042));
      cy += drawRichText(ctx, scene.title, innerX, cy, innerW, tFs, 800, tFs * 1.15, theme, {
        maxLines: 2,
        highlightProgress: tHighlight,
      });
      cy += Math.round(u * 0.028);

      const kids = Array.isArray(d.children) && d.children.length ? d.children.slice(0, 3) : [];
      const activeC = Math.max(0, Math.min(kids.length - 1, Number(d.activeChild ?? 1)));

      const rootW = innerW * 0.56;
      const rootH = Math.round(Math.min(130, (innerY + innerH - cy) * 0.32));
      const rootX = innerX + (innerW - rootW) / 2;
      const rootY = cy;

      ctx.save();
      ctx.fillStyle = theme.cardBg2;
      ctx.strokeStyle = theme.accentBorder;
      ctx.lineWidth = 2.2;
      rr(ctx, rootX, rootY, rootW, rootH, Math.round(u * 0.02));
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 ${Math.round(u * 0.02)}px ${FONT_MONO}`;
      ctx.fillStyle = theme.accent;
      ctx.fillText(String(d.rootTag || 'ОСНОВА').toUpperCase(), rootX + rootW / 2, rootY + rootH * 0.32);
      ctx.font = `800 ${Math.round(u * 0.03)}px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.text;
      ctx.fillText(d.rootTitle || 'Система', rootX + rootW / 2, rootY + rootH * 0.66, rootW - 24);
      ctx.restore();

      const childGap = Math.round(u * 0.016);
      const childW = (innerW - childGap * (kids.length - 1)) / Math.max(1, kids.length);
      const childH = Math.max(96, Math.round((innerY + innerH - rootY - rootH) * 0.48));
      const childY = innerY + innerH - childH;
      const lineP = easeOutCubic((localTime - 0.16) / 0.55);

      kids.forEach((ch, i) => {
        const cx = innerX + i * (childW + childGap);
        const midX = cx + childW / 2;
        const isAct = i === activeC;

        // Curved connector
        ctx.save();
        ctx.strokeStyle = isAct ? theme.accent : theme.subtle;
        ctx.lineWidth = isAct ? 5 : 2.5;
        if (isAct && !theme.isLight) {
          ctx.shadowColor = theme.accent;
          ctx.shadowBlur = 16;
        }
        const sy = rootY + rootH;
        const ey = sy + (childY - sy) * lineP;
        ctx.beginPath();
        ctx.moveTo(rootX + rootW / 2, sy);
        ctx.bezierCurveTo(rootX + rootW / 2, sy + (ey - sy) * 0.5, midX, sy + (ey - sy) * 0.4, midX, ey);
        ctx.stroke();

        ctx.fillStyle = isAct ? theme.accent : theme.muted;
        ctx.beginPath();
        ctx.arc(midX, ey, isAct ? 7 : 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Child node
        const pop = easeOutCubic((localTime - 0.25 - i * 0.1) / 0.35);
        ctx.save();
        ctx.globalAlpha = pop;
        ctx.fillStyle = isAct ? (theme.isLight ? theme.accentSoft : theme.cardBg2) : theme.cardBg2;
        ctx.strokeStyle = isAct ? theme.accent : theme.subtle;
        ctx.lineWidth = isAct ? 2.8 : 1.5;
        if (isAct && !theme.isLight) {
          ctx.shadowColor = theme.accentSoft;
          ctx.shadowBlur = 22;
        }
        rr(ctx, cx, childY + (1 - pop) * 18, childW, childH, Math.round(u * 0.02));
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `800 ${Math.round(u * 0.02)}px ${FONT_MONO}`;
        ctx.fillStyle = theme.accent;
        ctx.fillText(String(ch.tag || '').toUpperCase(), midX, childY + childH * 0.32 + (1 - pop) * 18, childW - 18);
        ctx.font = `800 ${Math.round(Math.min(u * 0.026, childW * 0.125))}px ${FONT_DISPLAY}`;
        ctx.fillStyle = theme.text;
        const clines = wrapPlainLines(ctx, ch.title || '', childW - 22, 2);
        clines.forEach((ln, li) => {
          ctx.fillText(ln, midX, childY + childH * (clines.length === 1 ? 0.64 : 0.56 + li * 0.2) + (1 - pop) * 18);
        });
        ctx.restore();
      });
      return;
    }

    if (type === 'equation') {
      let cy = innerY;
      if (scene.pill) {
        const pr = drawPill(ctx, scene.pill, innerX, cy, Math.round(u * 0.02), theme);
        cy += pr.h + Math.round(u * 0.022);
      }
      const tFs = Math.round(Math.min(innerW * 0.056, u * 0.042));
      cy += drawRichText(ctx, scene.title, innerX, cy, innerW, tFs, 800, tFs * 1.15, theme, {
        maxLines: 2,
        highlightProgress: tHighlight,
      });
      cy += Math.round(u * 0.03);

      const boxH = Math.round(Math.min(130, (innerY + innerH - cy) * 0.36));
      const plusW = Math.round(u * 0.068);
      const boxW = (innerW - plusW) / 2;

      const drawTerm = (tx, tag, val, p) => {
        ctx.save();
        ctx.globalAlpha = p;
        const sc = 0.92 + 0.08 * p;
        ctx.translate(tx + boxW / 2, cy + boxH / 2);
        ctx.scale(sc, sc);
        ctx.fillStyle = theme.cardBg2;
        ctx.strokeStyle = theme.subtle;
        ctx.lineWidth = 2;
        rr(ctx, -boxW / 2, -boxH / 2, boxW, boxH, Math.round(u * 0.02));
        ctx.fill();
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `600 ${Math.round(u * 0.022)}px ${FONT_DISPLAY}`;
        ctx.fillStyle = theme.muted;
        ctx.fillText(tag || '', 0, -boxH * 0.19, boxW - 24);
        ctx.font = `800 ${Math.round(Math.min(u * 0.032, boxW * 0.12))}px ${FONT_DISPLAY}`;
        ctx.fillStyle = theme.text;
        ctx.fillText(val || '', 0, boxH * 0.16, boxW - 24);
        ctx.restore();
      };

      drawTerm(innerX, d.leftTag, d.leftValue, easeOutBack((localTime - 0.1) / 0.4));
      drawTerm(innerX + boxW + plusW, d.rightTag, d.rightValue, easeOutBack((localTime - 0.28) / 0.4));

      // Plus symbol
      ctx.save();
      ctx.font = `900 ${Math.round(u * 0.05)}px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.accent;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('+', innerX + boxW + plusW / 2, cy + boxH / 2 + 2);

      // Equals symbol
      const eqY = cy + boxH + Math.round(u * 0.044);
      ctx.fillText('=', innerX + innerW / 2, eqY);
      ctx.restore();

      // Result banner
      const resPop = easeOutBack((localTime - 0.5) / 0.48);
      const resH = Math.max(92, Math.round(innerY + innerH - (eqY + Math.round(u * 0.042))));
      const resY = innerY + innerH - resH;
      ctx.save();
      ctx.globalAlpha = clamp01(resPop);
      ctx.translate(innerX + innerW / 2, resY + resH / 2);
      ctx.scale(0.92 + 0.08 * resPop, 0.92 + 0.08 * resPop);
      ctx.fillStyle = theme.resultBg;
      ctx.strokeStyle = theme.accentBorder;
      ctx.lineWidth = 2.5;
      if (!theme.isLight) {
        ctx.shadowColor = theme.accentSoft;
        ctx.shadowBlur = 32;
      }
      rr(ctx, -innerW / 2, -resH / 2, innerW, resH, Math.round(u * 0.022));
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `800 ${Math.round(u * 0.02)}px ${FONT_MONO}`;
      ctx.fillStyle = theme.accent;
      ctx.fillText(String(d.resultTag || 'РЕЗУЛЬТАТ').toUpperCase(), 0, -resH * 0.2);
      ctx.font = `900 ${Math.round(Math.min(u * 0.04, innerW * 0.07))}px ${FONT_DISPLAY}`;
      ctx.fillStyle = theme.resultText;
      ctx.fillText(d.resultValue || 'Рост и доверие', 0, resH * 0.16, innerW - 36);
      ctx.restore();
    }
  }

  function drawStickmanPresenter(ctx, rect, scene, localTime, globalTime, stickmanImages, theme) {
    // Subtle gesturing pose swap between primary & talk pose
    const swapInterval = 1.6;
    const useAlt =
      scene.stickmanTalkPose &&
      scene.stickmanTalkPose !== scene.stickmanPose &&
      Math.floor(localTime / swapInterval) % 2 === 1 &&
      localTime > 0.7;
    const poseKey = useAlt ? scene.stickmanTalkPose : scene.stickmanPose || '1';
    const img = stickmanImages[poseKey] || stickmanImages[scene.stickmanPose || '1'] || stickmanImages['1'];

    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    const entry = easeOutBack(localTime / 0.55);
    const bob = Math.sin(globalTime * 3.4) * (rect.h * 0.015);
    const tilt = Math.sin(globalTime * 1.9) * 0.028;
    const breath = 1 + Math.sin(globalTime * 2.5) * 0.018;

    ctx.save();
    // Backdrop stage glow (ensures pale stickmen are ALWAYS sharp even on light theme!)
    if (theme.isLight) {
      const haloR = Math.min(rect.w, rect.h) * 0.49;
      ctx.fillStyle = theme.stickmanBackdrop;
      ctx.shadowColor = 'rgba(15, 23, 42, 0.25)';
      ctx.shadowBlur = 32;
      ctx.beginPath();
      ctx.arc(cx, cy + rect.h * 0.03, haloR * clamp01(entry), 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = theme.stickmanBorder;
      ctx.lineWidth = 4;
      ctx.stroke();
    } else {
      const rad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rect.w, rect.h) * 0.56);
      rad.addColorStop(0, theme.stickmanBackdrop);
      rad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rad;
      ctx.fillRect(rect.x - 60, rect.y - 60, rect.w + 120, rect.h + 120);
    }

    // Ground ellipse
    ctx.fillStyle = theme.isLight ? 'rgba(0,0,0,0.22)' : 'rgba(0,0,0,0.38)';
    ctx.beginPath();
    ctx.ellipse(cx, rect.y + rect.h * 0.94, rect.w * 0.24, rect.h * 0.026, 0, 0, Math.PI * 2);
    ctx.fill();

    if (img && img.complete && img.naturalWidth > 0) {
      const aspect = img.naturalWidth / img.naturalHeight;
      let drawH = rect.h * 0.92;
      let drawW = drawH * aspect;
      if (drawW > rect.w * 0.92) {
        drawW = rect.w * 0.92;
        drawH = drawW / aspect;
      }

      ctx.translate(cx, cy + bob);
      ctx.rotate(tilt);
      ctx.scale(entry * breath, entry * breath);
      if (!theme.isLight) {
        ctx.shadowColor = theme.accentSoft;
        ctx.shadowBlur = 24;
      }
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    }
    ctx.restore();
  }

  function computeLayout(W, H, aspect, videoType, sceneType) {
    const u = Math.min(W, H);
    const isPresenter = videoType === 'presenter';

    if (aspect === '9:16') {
      const padX = Math.round(W * 0.075);
      const progressY = Math.round(H * 0.055);
      const headerY = Math.round(H * 0.145);
      const captionY = Math.round(H * 0.855);
      const watermarkY = Math.round(H * 0.925);

      if (isPresenter) {
        const isBoard = sceneType === 'chalkboard';
        const blockH = isBoard ? Math.round(H * 0.37) : Math.round(H * 0.36);
        const blockY = sceneType === 'hero' ? Math.round(H * 0.15) : Math.round(H * 0.20);
        return {
          u,
          padX,
          progressY,
          headerY,
          captionY,
          watermarkY,
          block: { x: padX, y: blockY, w: W - padX * 2, h: blockH },
          stickman: {
            x: Math.round(W * 0.20),
            y: isBoard ? Math.round(H * 0.555) : Math.round(H * 0.58),
            w: Math.round(W * 0.60),
            h: isBoard ? Math.round(H * 0.255) : Math.round(H * 0.24),
          },
        };
      }

      const isTall = [
        'steps', 'chart', 'gauge', 'toggle', 'diagram', 'equation',
        'vs', 'before-after', 'timeline', 'progress', 'donut', 'bars',
        'funnel', 'podium', 'pros-cons', 'myth-fact', 'rating', 'pricing',
        'poll', 'checklist', 'kpi-grid', 'code', 'phone', 'roadmap', 'cta',
      ].includes(sceneType);
      const blockH = isTall ? Math.round(H * 0.44) : Math.round(H * 0.35);
      const blockY =
        sceneType === 'hero'
          ? Math.round(H * 0.29)
          : Math.round(H * 0.23);
      return {
        u,
        padX,
        progressY,
        headerY,
        captionY,
        watermarkY,
        block: { x: padX, y: blockY, w: W - padX * 2, h: blockH },
        stickman: null,
      };
    }

    if (aspect === '1:1') {
      const padX = Math.round(W * 0.07);
      const progressY = Math.round(H * 0.05);
      const headerY = Math.round(H * 0.13);
      const captionY = Math.round(H * 0.865);
      const watermarkY = Math.round(H * 0.94);

      if (isPresenter) {
        return {
          u,
          padX,
          progressY,
          headerY,
          captionY,
          watermarkY,
          stickman: { x: padX, y: Math.round(H * 0.24), w: Math.round(W * 0.3), h: Math.round(H * 0.52) },
          block: { x: Math.round(W * 0.4), y: Math.round(H * 0.2), w: Math.round(W * 0.53), h: Math.round(H * 0.57) },
        };
      }

      return {
        u,
        padX,
        progressY,
        headerY,
        captionY,
        watermarkY,
        block: { x: padX, y: Math.round(H * 0.21), w: W - padX * 2, h: Math.round(H * 0.56) },
        stickman: null,
      };
    }

    // 16:9 widescreen
    const padX = Math.round(W * 0.065);
    const progressY = Math.round(H * 0.052);
    const headerY = Math.round(H * 0.135);
    const captionY = Math.round(H * 0.87);
    const watermarkY = Math.round(H * 0.945);

    if (isPresenter) {
      return {
        u,
        padX,
        progressY,
        headerY,
        captionY,
        watermarkY,
        stickman: { x: Math.round(W * 0.06), y: Math.round(H * 0.21), w: Math.round(W * 0.28), h: Math.round(H * 0.56) },
        block: { x: Math.round(W * 0.365), y: Math.round(H * 0.205), w: Math.round(W * 0.57), h: Math.round(H * 0.57) },
      };
    }

    return {
      u,
      padX,
      progressY,
      headerY,
      captionY,
      watermarkY,
      block: { x: Math.round(W * 0.14), y: Math.round(H * 0.205), w: Math.round(W * 0.72), h: Math.round(H * 0.56) },
      stickman: null,
    };
  }

  /**
   * Main deterministic frame renderer. Works identically for live preview AND MP4 export!
   */
  function drawFestiveSnowAndGarland(ctx, W, H, globalTime) {
    // Twinkling garland draped along top edge
    ctx.save();
    const bulbCount = Math.max(8, Math.round(W / 115));
    const colors = ['#fbbf24', '#ef4444', '#38bdf8', '#34d399', '#f472b6'];
    ctx.strokeStyle = 'rgba(255,255,255,0.26)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 12);
    for (let i = 0; i <= bulbCount; i++) {
      const px = (W * i) / bulbCount;
      const py = 16 + Math.sin((i / bulbCount) * Math.PI * 3) * 14 + (i % 2 === 0 ? 12 : 4);
      ctx.lineTo(px, py);
    }
    ctx.stroke();

    for (let i = 1; i < bulbCount; i++) {
      const px = (W * i) / bulbCount;
      const py = 16 + Math.sin((i / bulbCount) * Math.PI * 3) * 14 + (i % 2 === 0 ? 12 : 4) + 10;
      const col = colors[i % colors.length];
      const twinkle = 0.55 + 0.45 * Math.sin(globalTime * 3.8 + i * 1.7);
      ctx.save();
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 22;
      ctx.beginPath();
      ctx.arc(px, py, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Deterministic gentle falling snowflakes
    for (let i = 0; i < 42; i++) {
      const seed = i * 97.31;
      const speed = 38 + (i % 5) * 18;
      const x = ((seed * 17.9 + Math.sin(globalTime * 0.7 + i) * 34) % (W + 40) + (W + 40)) % (W + 40) - 20;
      const y = ((seed * 31.3 + globalTime * speed) % (H + 60)) - 30;
      const r = 2.5 + (i % 4) * 2.1;
      ctx.globalAlpha = 0.25 + (i % 3) * 0.22;
      ctx.fillStyle = '#f0f9ff';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPhotoOverlays(ctx, W, H, project, globalTime, mediaImages) {
    const list = Array.isArray(project?.overlays) ? project.overlays : [];
    if (!list.length) return;

    list.forEach((ov) => {
      const start = Number(ov.startTime ?? 0);
      const end = Number(ov.endTime ?? start + 3);
      if (globalTime < start || globalTime > end) return;
      const img = mediaImages?.[ov.mediaId] || mediaImages?.[ov.url];
      if (!img || !img.complete || !img.naturalWidth) return;

      const local = globalTime - start;
      const dur = Math.max(0.2, end - start);
      const inP = easeOutBack(local / 0.36);
      const outP = dur - local < 0.24 ? clamp01((dur - local) / 0.24) : 1;
      const alpha = Math.min(clamp01(local / 0.22), outP);

      const drawW = W * Math.max(0.1, Math.min(0.95, Number(ov.width) || 0.36));
      const aspect = img.naturalHeight / Math.max(1, img.naturalWidth);
      const drawH = Math.min(H * 0.65, drawW * aspect);
      const cx = W * clamp01(ov.x ?? 0.5);
      const cy = H * clamp01(ov.y ?? 0.5);
      const anim = ov.animation || 'pop';

      ctx.save();
      ctx.globalAlpha = alpha;
      let sc = 1;
      let offY = 0;
      if (anim === 'pop') sc = 0.72 + 0.28 * inP;
      else if (anim === 'zoom') sc = 1.15 - 0.15 * easeOutCubic(local / 0.36);
      else if (anim === 'slide-up') offY = (1 - easeOutCubic(local / 0.38)) * 80;

      ctx.translate(cx, cy + offY);
      ctx.rotate(((Number(ov.rotation) || 0) * Math.PI) / 180);
      ctx.scale(sc, sc);

      ctx.shadowColor = 'rgba(0,0,0,0.48)';
      ctx.shadowBlur = 32;
      ctx.shadowOffsetY = 12;
      const r = ov.rounded !== false ? Math.round(Math.min(drawW, drawH) * 0.08) : 0;

      ctx.beginPath();
      ctx.roundRect(-drawW / 2, -drawH / 2, drawW, drawH, r);
      ctx.save();
      ctx.clip();
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

      if (ov.border !== false) {
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = Math.max(3, Math.round(Math.min(W, H) * 0.005));
        ctx.stroke();
      }
      ctx.restore();
    });
  }

  function drawWidgets(ctx, W, H, layout, project, globalTime, totalDur, theme) {
    const widgets = Array.isArray(project?.widgets) ? project.widgets : [];
    const u = layout.u;

    widgets.forEach((wg) => {
      if (!wg || wg.enabled === false) return;
      if (wg.type === 'snow-garland') {
        if (!theme.isNewYear) drawFestiveSnowAndGarland(ctx, W, H, globalTime);
        return;
      }

      const scale = Math.max(0.7, Math.min(1.6, Number(wg.scale) || 1));
      const fs = Math.round(u * 0.022 * scale);
      const col = wg.color || theme.accent;
      const pos = wg.position || 'top-left';
      const padX = layout.padX;
      const topY = layout.progressY + Math.round(u * 0.036);
      const botY = layout.watermarkY - Math.round(u * 0.02);

      let anchorX = pos.includes('right') ? W - padX : padX;
      let anchorY = pos.includes('bottom') ? botY : topY;
      const alignRight = pos.includes('right');

      ctx.save();
      if (wg.type === 'progress-ring') {
        const r = Math.round(u * 0.028 * scale);
        const cx = alignRight ? anchorX - r : anchorX + r;
        const cy = anchorY;
        const pct = clamp01(globalTime / Math.max(0.1, totalDur));
        ctx.fillStyle = theme.isLight ? 'rgba(255,255,255,0.82)' : 'rgba(8,14,22,0.72)';
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = theme.subtle;
        ctx.lineWidth = Math.max(4, r * 0.22);
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = col;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.78, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
        ctx.stroke();
        ctx.font = `800 ${Math.round(r * 0.56)}px ${FONT_MONO}`;
        ctx.fillStyle = theme.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${Math.round(pct * 100)}`, cx, cy + 1);
        ctx.restore();
        return;
      }

      let label = String(wg.text || '').trim();
      let pulse = 1;
      let dot = false;
      if (wg.type === 'live-badge') {
        label = label || 'НОВОЕ!';
        dot = true;
        pulse = 1 + 0.04 * Math.sin(globalTime * 6.5);
      } else if (wg.type === 'like-cta') {
        label = label || '❤ Лайк';
        pulse = 1 + 0.06 * Math.pow(Math.max(0, Math.sin(globalTime * 3.8)), 3);
      } else if (wg.type === 'timer') {
        const rem = Math.max(0, Math.ceil(totalDur - globalTime));
        label = `${label ? label + ' ' : ''}${String(Math.floor(rem / 60)).padStart(2, '0')}:${String(rem % 60).padStart(2, '0')}`;
      } else if (wg.type === 'quote-tag') {
        label = label || '#советдня';
      }

      ctx.font = `800 ${fs}px ${FONT_DISPLAY}`;
      const tw = ctx.measureText(label).width;
      const dotSpace = dot ? fs * 0.9 : 0;
      const pw = tw + fs * 1.45 + dotSpace;
      const ph = fs * 2.05;
      const cx = alignRight ? anchorX - pw / 2 : anchorX + pw / 2;

      ctx.translate(cx, anchorY);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = wg.type === 'live-badge' ? col : theme.isLight ? 'rgba(255,255,255,0.88)' : 'rgba(8,14,22,0.78)';
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.2;
      if (!theme.isLight) {
        ctx.shadowColor = col;
        ctx.shadowBlur = 16;
      }
      rr(ctx, -pw / 2, -ph / 2, pw, ph, ph / 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.stroke();

      let tx = -pw / 2 + fs * 0.72;
      if (dot) {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(tx + fs * 0.16, 0, fs * 0.22 * (0.8 + 0.3 * Math.sin(globalTime * 8)), 0, Math.PI * 2);
        ctx.fill();
        tx += dotSpace;
      }
      ctx.fillStyle = wg.type === 'live-badge' ? '#0f172a' : theme.text;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, tx, 1);
      ctx.restore();
    });
  }

  function renderProjectFrame(ctx, project, globalTime, stickmanImages = {}, avatarImg = null, stickmanCfg = null, opts = {}) {
    const scenes = Array.isArray(project?.scenes) ? project.scenes : [];
    const aspect = ASPECT_DIMS[project?.aspect] ? project.aspect : '9:16';
    const { width: W, height: H } = ASPECT_DIMS[aspect];
    if (ctx.canvas.width !== W) ctx.canvas.width = W;
    if (ctx.canvas.height !== H) ctx.canvas.height = H;

    const theme = STYLE_THEMES[project?.stylePreset] || STYLE_THEMES['emerald-dark'];
    const totalDur = Math.max(0.1, getTotalDuration(scenes, project));
    const clampedT = Math.max(0, Math.min(totalDur, globalTime));
    const info = getSceneAtTime(scenes, clampedT, project);

    drawBackground(ctx, W, H, clampedT, theme, project?.bgWatermark);
    if (theme.isNewYear) {
      drawFestiveSnowAndGarland(ctx, W, H, clampedT);
    }

    if (!info) return null;
    const effectiveVideoType = opts.hideStickman ? 'explainer' : (project?.videoType || 'explainer');
    const layout = computeLayout(W, H, aspect, effectiveVideoType, info.isOutro ? 'hero' : info.scene.type);

    if (info.isOutro) {
      if (project.showProgress !== false && !opts.isCover) {
        drawTopChrome(ctx, W, H, layout, scenes.length - 1, scenes.length, 1, { type: 'hero' }, theme, project, info.localTime);
      }
      drawOutroCard(ctx, W, H, layout, project, theme, avatarImg, info.localTime, clampedT);
      // Clean fade-out on final 0.45s of video
      if (!opts.isCover && project.endFadeOut !== false && info.duration - info.localTime < 0.45) {
        const fo = clamp01(1 - (info.duration - info.localTime) / 0.45);
        ctx.save();
        ctx.globalAlpha = fo;
        ctx.fillStyle = theme.bgBase;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
      return { ...info, speechLevel: 0, isTalking: false };
    }

    const { scene, index, localTime, duration } = info;
    if (!opts.isCover) {
      drawTopChrome(ctx, W, H, layout, index, scenes.length, clampedT / totalDur, scene, theme, project, localTime);
    }

    // Smooth entry & soft exit transition (disabled in cover mode for razor-sharp full opacity!)
    const enterP = opts.isCover ? 1 : easeOutCubic(localTime / 0.44);
    const exitDur = 0.2;
    const isLastWithoutOutro = index === scenes.length - 1 && getOutroDuration(project) === 0;
    const exitP =
      !opts.isCover && !isLastWithoutOutro && localTime > duration - exitDur
        ? clamp01((duration - localTime) / exitDur)
        : 1;
    const alpha = Math.min(enterP, exitP);

    let chalkInfo = null;
    ctx.save();
    ctx.globalAlpha = alpha;
    const anim = scene.animation || 'slide-up';
    if (!opts.isCover) {
      if (anim === 'zoom-in') {
        const sc = 0.92 + 0.08 * enterP;
        const cx = layout.block.x + layout.block.w / 2;
        const cy = layout.block.y + layout.block.h / 2;
        ctx.translate(cx, cy);
        ctx.scale(sc, sc);
        ctx.translate(-cx, -cy);
      } else if (anim === 'slide-up') {
        ctx.translate(0, (1 - enterP) * Math.round(layout.u * 0.065));
      } else if (anim === 'blur-pop') {
        const sc = 0.9 + 0.1 * easeOutBack(localTime / 0.48);
        const cx = layout.block.x + layout.block.w / 2;
        const cy = layout.block.y + layout.block.h / 2;
        ctx.translate(cx, cy);
        ctx.scale(sc, sc);
        ctx.translate(-cx, -cy);
      }
    }

    const blockRet = drawBlock(ctx, layout.block, scene, localTime, duration, theme, layout.u);
    if (blockRet && blockRet.tipCanvasX != null) {
      chalkInfo = blockRet;
    } else if (scene.stickmanAction === 'chalk' && layout.stickman) {
      const p = clamp01((localTime - 0.25) / Math.max(0.9, duration * 0.52));
      const sx = layout.block.x + layout.block.w * 0.12;
      const ex = layout.block.x + layout.block.w * 0.88;
      const ly = layout.block.y + layout.block.h - 22;
      const curX = sx + (ex - sx) * p;
      ctx.save();
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.shadowColor = theme.accent;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(sx, ly);
      ctx.lineTo(curX, ly + Math.sin(p * 12) * 2.5);
      ctx.stroke();
      ctx.restore();
      chalkInfo = {
        tipCanvasX: curX,
        tipCanvasY: ly,
        isDrawing: p > 0.01 && p < 0.99,
        activeColor: theme.accent,
      };
    }
    ctx.restore();

    // Photo overlays placed on video by user or AI agent!
    drawPhotoOverlays(ctx, W, H, project, clampedT, opts.mediaImages || {});

    const speechInfo = global.LiveStickman
      ? global.LiveStickman.computeSpeechLevel(project, scene, localTime, clampedT, duration)
      : { level: 0, isTalking: false, vowelPhase: 0 };

    if (layout.stickman && !opts.hideStickman) {
      if (project.liveStickman !== false && global.LiveStickman) {
        global.LiveStickman.drawLiveStickman(
          ctx,
          layout.stickman,
          scene,
          localTime,
          clampedT,
          duration,
          stickmanCfg,
          theme,
          speechInfo,
          chalkInfo,
          layout.block,
          opts.stickmanAssets || null
        );
      } else {
        drawStickmanPresenter(ctx, layout.stickman, scene, localTime, clampedT, stickmanImages, theme);
      }
    }

    // Floating customizable widgets
    drawWidgets(ctx, W, H, layout, project, clampedT, totalDur, theme);

    if (!opts.hideCaptions) {
      drawCaptions(ctx, W, H, layout, scene, localTime, duration, theme, project);
    }
    if (!opts.hideWatermark) {
      drawWatermark(ctx, W, H, layout, project, theme, avatarImg);
    }

    // Optional Cover badge & bold headline overlay
    if (opts.isCover) {
      if (opts.coverBadge) {
        const badgeFs = Math.round(layout.u * 0.03);
        ctx.save();
        ctx.font = `700 ${badgeFs}px ${FONT_DISPLAY}`;
        const label = String(opts.coverBadge).toUpperCase();
        const estW = ctx.measureText(label).width + badgeFs * 2.6;
        ctx.restore();
        drawPill(ctx, opts.coverBadge, (W - estW) / 2, Math.round(H * 0.11), badgeFs, theme, {
          glow: true,
          elevated: theme.isLight,
          uppercase: true,
        });
      }
      if (opts.coverHeadline) {
        ctx.save();
        const chFs = Math.round(layout.u * 0.072);
        ctx.font = `900 ${chFs}px ${FONT_DISPLAY}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = theme.accent;
        ctx.shadowColor = 'rgba(0,0,0,0.65)';
        ctx.shadowBlur = 24;
        ctx.fillText(opts.coverHeadline, W / 2, Math.round(H * 0.80), W - layout.padX * 2);
        ctx.restore();
      }
    }

    // Clean fade-out at the very end when there is no outro card
    if (!opts.isCover && isLastWithoutOutro && project.endFadeOut !== false && duration - localTime < 0.4) {
      const fo = clamp01(1 - (duration - localTime) / 0.4);
      ctx.save();
      ctx.globalAlpha = fo;
      ctx.fillStyle = theme.bgBase;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    return { ...info, speechLevel: speechInfo.level, isTalking: speechInfo.isTalking };
  }

  global.MotionEngine = {
    ASPECT_DIMS,
    STYLE_THEMES,
    renderProjectFrame,
    getTotalDuration,
    getOutroDuration,
    getSceneAtTime,
  };
})(window);
