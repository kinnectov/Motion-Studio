(function (global) {
  'use strict';

  const POSES = {
    '1': { label: 'Спокойно', lArm: [[138, 206], [130, 282]], rArm: [[262, 206], [270, 282]], lLeg: [[172, 372], [154, 456]], rLeg: [[228, 372], [246, 456]], tilt: 0 },
    '2': { label: 'Вправо →', lArm: [[138, 208], [130, 282]], rArm: [[270, 166], [348, 162]], lLeg: [[172, 372], [154, 456]], rLeg: [[228, 372], [246, 456]], tilt: 0.02 },
    '3': { label: 'Рука вверх', lArm: [[138, 208], [130, 282]], rArm: [[266, 132], [280, 56]], lLeg: [[172, 372], [154, 456]], rLeg: [[228, 372], [246, 456]], tilt: -0.02 },
    '4': { label: 'Привет!', lArm: [[138, 208], [130, 282]], rArm: [[278, 130], [326, 68]], lLeg: [[172, 372], [154, 456]], rLeg: [[228, 372], [246, 456]], tilt: -0.03 },
    '5': { label: 'Думает', lArm: [[136, 222], [178, 232]], rArm: [[268, 198], [226, 140]], lLeg: [[172, 372], [154, 456]], rLeg: [[228, 372], [246, 456]], tilt: 0.04 },
    '6': { label: 'Объясняет', lArm: [[124, 194], [78, 162]], rArm: [[276, 194], [322, 162]], lLeg: [[172, 372], [154, 456]], rLeg: [[228, 372], [246, 456]], tilt: 0 },
    '7': { label: 'Победа!', lArm: [[132, 128], [98, 62]], rArm: [[268, 128], [302, 62]], lLeg: [[166, 372], [138, 456]], rLeg: [[234, 372], [262, 456]], tilt: 0 },
    '8': { label: 'Презентует', lArm: [[132, 198], [90, 222]], rArm: [[264, 184], [324, 138]], lLeg: [[166, 372], [138, 456]], rLeg: [[234, 372], [262, 456]], tilt: 0.015 },
  };

  const DEFAULT_CONFIG = {
    bodyColor: '#f4f6ff',
    accentColor: '#10f59b',
    outlineColor: 'rgba(15, 23, 42, 0.42)',
    thickness: 'normal', // thin | normal | chunky
    headStyle: 'solid', // solid | ring
    expression: 'smile', // neutral | smile | happy | surprised | smirk | focused | wink
    outfit: 'hoodie', // none | hoodie | tshirt | suit | sweater | santa | vest | tracksuit | tuxedo | leather | labcoat | armor | jersey
    outfitColor: '#3b82f6',
    accessory: 'none', // none | glasses | sunglasses | cap | beanie | santa-hat | headphones | tie | bowtie | crown | scarf | wizard-hat | mask
    shoes: true,
    glow: false,
  };

  function getStrokeWidth(thickness) {
    if (thickness === 'thin') return 12;
    if (thickness === 'chunky') return 21;
    return 16;
  }

  function strokePolyline(ctx, points, width, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.stroke();
  }

  function drawOutfit(ctx, cfg, shoulder, hip, sw, lArmPts, rArmPts) {
    const outfit = cfg.outfit || 'none';
    if (outfit === 'none') return;
    const baseCol =
      outfit === 'santa' ? '#dc2626' :
      outfit === 'tuxedo' ? '#111827' :
      outfit === 'leather' ? '#1f2937' :
      outfit === 'labcoat' ? '#f8fafc' :
      outfit === 'armor' ? '#64748b' :
      cfg.outfitColor || '#3b82f6';
    const sx = shoulder[0];
    const sy = shoulder[1];
    const hy = hip[1];
    const w = outfit === 'santa' || outfit === 'suit' || outfit === 'tuxedo' || outfit === 'hoodie' || outfit === 'armor' || outfit === 'labcoat' ? 37 : 31;
    const botW = outfit === 'santa' || outfit === 'labcoat' ? 46 : outfit === 'hoodie' || outfit === 'tracksuit' ? 38 : outfit === 'armor' ? 30 : 32;
    const extraLen = outfit === 'santa' ? 28 : outfit === 'labcoat' ? 42 : outfit === 'leather' ? 14 : 12;

    ctx.save();
    // Main torso garment shape
    ctx.fillStyle = baseCol;
    ctx.strokeStyle = cfg.outlineColor || 'rgba(15,23,42,0.45)';
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(sx - w, sy - 6);
    ctx.lineTo(sx + w, sy - 6);
    ctx.lineTo(sx + botW, hy + extraLen);
    ctx.lineTo(sx - botW, hy + extraLen);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle fabric highlight on left side for volume
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.moveTo(sx - w + 2, sy - 4);
    ctx.lineTo(sx - w * 0.25, sy - 4);
    ctx.lineTo(sx - botW * 0.22, hy + extraLen - 2);
    ctx.lineTo(sx - botW + 2, hy + extraLen - 2);
    ctx.closePath();
    ctx.fill();

    // Sleeves matching garment
    if (outfit !== 'vest' && outfit !== 'jersey') {
      const sleeveLen = outfit === 'tshirt' ? 0.56 : 0.86;
      const drawSleeve = (pts) => {
        const p0 = pts[0];
        const p1 = pts[1];
        const p2 = pts[2];
        const endPt = sleeveLen <= 0.65
          ? [p0[0] + (p1[0] - p0[0]) * (sleeveLen / 0.65), p0[1] + (p1[1] - p0[1]) * (sleeveLen / 0.65)]
          : [p1[0] + (p2[0] - p1[0]) * ((sleeveLen - 0.5) / 0.5), p1[1] + (p2[1] - p1[1]) * ((sleeveLen - 0.5) / 0.5)];
        const sleevePts = sleeveLen <= 0.65 ? [p0, endPt] : [p0, p1, endPt];
        strokePolyline(ctx, sleevePts, sw + 11, baseCol);
        if (outfit === 'tracksuit') {
          strokePolyline(ctx, sleevePts, 4, '#ffffff');
        } else if (outfit === 'santa') {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(endPt[0], endPt[1], sw * 0.78, 0, Math.PI * 2);
          ctx.fill();
        } else if (outfit === 'armor') {
          ctx.fillStyle = '#94a3b8';
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(p0[0], p0[1], 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      };
      drawSleeve(lArmPts);
      drawSleeve(rArmPts);
    } else if (outfit === 'jersey') {
      // Short sporty sleeve bands
      [lArmPts, rArmPts].forEach((pts) => {
        const endPt = [pts[0][0] + (pts[1][0] - pts[0][0]) * 0.42, pts[0][1] + (pts[1][1] - pts[0][1]) * 0.42];
        strokePolyline(ctx, [pts[0], endPt], sw + 10, baseCol);
        strokePolyline(ctx, [endPt, [endPt[0], endPt[1] + 2]], sw + 10, '#ffffff');
      });
    }

    // Garment details
    if (outfit === 'hoodie') {
      // Pocket
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.roundRect(sx - 20, hy - 34, 40, 28, 7);
      ctx.fill();
      // Drawstrings
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx - 9, sy + 2);
      ctx.lineTo(sx - 9, sy + 36);
      ctx.moveTo(sx + 9, sy + 2);
      ctx.lineTo(sx + 9, sy + 32);
      ctx.stroke();
    } else if (outfit === 'tshirt') {
      // Collar arc
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(sx, sy - 6, 15, 0.15, Math.PI - 0.15);
      ctx.stroke();
    } else if (outfit === 'suit') {
      // White shirt V-neck + lapels + tie
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(sx - 13, sy - 6);
      ctx.lineTo(sx + 13, sy - 6);
      ctx.lineTo(sx, sy + 52);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = cfg.accentColor;
      ctx.beginPath();
      ctx.moveTo(sx - 5, sy - 2);
      ctx.lineTo(sx + 5, sy - 2);
      ctx.lineTo(sx + 7, sy + 44);
      ctx.lineTo(sx, sy + 54);
      ctx.lineTo(sx - 7, sy + 44);
      ctx.closePath();
      ctx.fill();
      // Gold buttons
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(sx, sy + 82, 3.5, 0, Math.PI * 2);
      ctx.arc(sx, sy + 104, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (outfit === 'sweater') {
      // Cozy knit zig-zag band
      ctx.strokeStyle = 'rgba(255,255,255,0.48)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let k = -26; k <= 26; k += 13) {
        ctx.lineTo(sx + k, sy + 44 + (Math.abs(k / 13) % 2 === 0 ? -7 : 7));
      }
      ctx.stroke();
    } else if (outfit === 'santa') {
      // White fur trim down center & bottom
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(sx - 10, sy - 6, 20, hy - sy + 34, 8);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(sx - botW - 3, hy + 16, (botW + 3) * 2, 16, 8);
      ctx.fill();
      // Belt + golden buckle
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(sx - botW + 2, hy - 34, (botW - 2) * 2, 18);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 4.5;
      ctx.strokeRect(sx - 13, hy - 36, 26, 22);
    } else if (outfit === 'vest') {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(sx - 14, sy - 6);
      ctx.lineTo(sx + 14, sy - 6);
      ctx.lineTo(sx, sy + 40);
      ctx.closePath();
      ctx.fill();
    } else if (outfit === 'tracksuit') {
      // Classic double white zip stripes
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 4);
      ctx.lineTo(sx, hy + 10);
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.strokeStyle = cfg.accentColor;
      ctx.beginPath();
      ctx.moveTo(sx - 18, sy + 20);
      ctx.lineTo(sx + 18, sy + 20);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(sx - 16, sy + 40, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (outfit === 'tuxedo') {
      // White V-shirt, satin lapels, pocket square & bowtie collar
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(sx - 15, sy - 6);
      ctx.lineTo(sx + 15, sy - 6);
      ctx.lineTo(sx, sy + 60);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(sx - 24, sy - 6);
      ctx.lineTo(sx - 12, sy - 6);
      ctx.lineTo(sx, sy + 60);
      ctx.lineTo(sx - 16, sy + 42);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(sx + 24, sy - 6);
      ctx.lineTo(sx + 12, sy - 6);
      ctx.lineTo(sx, sy + 60);
      ctx.lineTo(sx + 16, sy + 42);
      ctx.closePath();
      ctx.fill();
      // Pocket square
      ctx.fillStyle = cfg.accentColor;
      ctx.fillRect(sx + 14, sy + 44, 14, 7);
      // Black tuxedo bowtie
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(sx, sy + 6);
      ctx.lineTo(sx - 14, sy - 2);
      ctx.lineTo(sx - 14, sy + 14);
      ctx.closePath();
      ctx.moveTo(sx, sy + 6);
      ctx.lineTo(sx + 14, sy - 2);
      ctx.lineTo(sx + 14, sy + 14);
      ctx.closePath();
      ctx.fill();
    } else if (outfit === 'leather') {
      // Biker diagonal zipper + lapels + silver snaps
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(sx - 8, sy - 4);
      ctx.lineTo(sx + 16, hy + 10);
      ctx.stroke();
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(sx - 28, sy - 6);
      ctx.lineTo(sx - 6, sy + 28);
      ctx.lineTo(sx - 24, sy + 28);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(sx + 28, sy - 6);
      ctx.lineTo(sx + 8, sy + 26);
      ctx.lineTo(sx + 26, sy + 26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      [sx - 18, sx + 18].forEach((bx) => {
        ctx.beginPath();
        ctx.arc(bx, sy + 20, 3.2, 0, Math.PI * 2);
        ctx.fill();
      });
      // Belt
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(sx - botW + 2, hy - 8, (botW - 2) * 2, 12);
    } else if (outfit === 'labcoat') {
      // Crisp shirt under open coat + pocket with pens
      ctx.fillStyle = cfg.accentColor;
      ctx.beginPath();
      ctx.moveTo(sx - 12, sy - 6);
      ctx.lineTo(sx + 12, sy - 6);
      ctx.lineTo(sx + 8, hy + 42);
      ctx.lineTo(sx - 8, hy + 42);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(sx - 10, sy - 6);
      ctx.lineTo(sx - 10, hy + 42);
      ctx.moveTo(sx + 10, sy - 6);
      ctx.lineTo(sx + 10, hy + 42);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.fillRect(sx + 14, sy + 44, 18, 22);
      ctx.strokeRect(sx + 14, sy + 44, 18, 22);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(sx + 18, sy + 36, 4, 10);
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(sx + 25, sy + 38, 4, 8);
    } else if (outfit === 'armor') {
      // Glowing chest core + segmented metallic plates
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx - 30, sy + 46);
      ctx.lineTo(sx + 30, sy + 46);
      ctx.moveTo(sx - 26, sy + 78);
      ctx.lineTo(sx + 26, sy + 78);
      ctx.stroke();
      ctx.fillStyle = cfg.accentColor;
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(sx, sy + 24, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#334155';
      ctx.fillRect(sx - 31, hy - 14, 62, 16);
      ctx.fillStyle = cfg.accentColor;
      ctx.fillRect(sx - 9, hy - 12, 18, 12);
    } else if (outfit === 'jersey') {
      // Sporty V-collar & bold chest number
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(sx - 15, sy - 6);
      ctx.lineTo(sx, sy + 14);
      ctx.lineTo(sx + 15, sy - 6);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 34px 'Montserrat', 'Segoe UI', sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('07', sx, sy + 64);
    }
    ctx.restore();
  }

  function drawFace(ctx, cfg, hx, hy, hr) {
    const eyeY = hy - hr * 0.14;
    const eyeOffX = hr * 0.34;
    const expr = cfg.expression || 'smile';
    const isSolid = cfg.headStyle !== 'ring';
    const pupilCol = '#0f172a';

    ctx.save();
    if (expr === 'wink') {
      // Left open eye with white sclera
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(hx - eyeOffX, eyeY, 8.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = pupilCol;
      ctx.beginPath();
      ctx.arc(hx - eyeOffX, eyeY, 4.4, 0, Math.PI * 2);
      ctx.fill();
      // Wink arc
      ctx.strokeStyle = isSolid ? '#0f172a' : cfg.accentColor;
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hx + eyeOffX - 7, eyeY);
      ctx.quadraticCurveTo(hx + eyeOffX, eyeY - 6, hx + eyeOffX + 7, eyeY);
      ctx.stroke();
    } else if (expr === 'happy') {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      [-eyeOffX, eyeOffX].forEach((ox) => {
        ctx.beginPath();
        ctx.arc(hx + ox, eyeY + 3, 7, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      });
    } else {
      [-eyeOffX, eyeOffX].forEach((ox) => {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = 'rgba(15,23,42,0.45)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(hx + ox, eyeY, expr === 'surprised' ? 9.5 : 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = pupilCol;
        ctx.beginPath();
        ctx.arc(hx + ox, eyeY, expr === 'surprised' ? 4 : 4.6, 0, Math.PI * 2);
        ctx.fill();
        // Tiny shine dot
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(hx + ox - 1.5, eyeY - 1.8, 1.8, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    if (expr === 'focused') {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hx - eyeOffX - 9, eyeY - 14);
      ctx.lineTo(hx - eyeOffX + 7, eyeY - 9);
      ctx.moveTo(hx + eyeOffX + 9, eyeY - 14);
      ctx.lineTo(hx + eyeOffX - 7, eyeY - 9);
      ctx.stroke();
    }

    const my = hy + hr * 0.34;
    ctx.strokeStyle = cfg.accentColor;
    ctx.fillStyle = cfg.accentColor;
    ctx.lineWidth = 5.8;
    ctx.lineCap = 'round';
    if (expr === 'smile' || expr === 'happy' || expr === 'wink') {
      ctx.beginPath();
      ctx.arc(hx, my - 9, expr === 'happy' ? 15 : 13, Math.PI * 0.2, Math.PI * 0.8);
      ctx.stroke();
    } else if (expr === 'surprised') {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(hx, my, 8, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (expr === 'smirk') {
      ctx.beginPath();
      ctx.moveTo(hx - 12, my + 2);
      ctx.quadraticCurveTo(hx + 2, my + 4, hx + 14, my - 5);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(hx - 12, my);
      ctx.lineTo(hx + 12, my);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawAccessory(ctx, cfg, hx, hy, hr, shoulderY, sway = 0) {
    const acc = cfg.accessory || 'none';
    if (acc === 'none') return;
    ctx.save();
    if (acc === 'glasses' || acc === 'sunglasses') {
      const eyeY = hy - hr * 0.14;
      ctx.strokeStyle = acc === 'sunglasses' ? '#0f172a' : cfg.accentColor;
      ctx.lineWidth = 4.2;
      ctx.fillStyle = acc === 'sunglasses' ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255,255,255,0.16)';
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
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(hx, hy - hr * 0.36, hr * 1.12, Math.PI, 0, false);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(hx - hr * 0.15, hy - hr * 0.44, hr * 1.44, 13, 6);
      ctx.fill();
      ctx.stroke();
    } else if (acc === 'beanie') {
      ctx.fillStyle = cfg.accentColor;
      ctx.strokeStyle = cfg.outlineColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(hx, hy - hr * 0.34, hr * 1.14, Math.PI, 0, false);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(hx - hr * 1.18, hy - hr * 0.48, hr * 2.36, 17, 8);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(hx, hy - hr * 1.5, 11, 0, Math.PI * 2);
      ctx.fill();
    } else if (acc === 'santa-hat') {
      // Red New Year Santa hat with fluffy white trim & pompom!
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
      ctx.arc(hx + hr * 1.25 + sway * 0.9, hy - hr * 1.02 + Math.abs(sway) * 0.2, 13, 0, Math.PI * 2);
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
      ctx.save();
      ctx.translate(hx + 16, shoulderY + 2);
      ctx.rotate(sway * 0.025);
      ctx.beginPath();
      ctx.roundRect(-8, 0, 16, 46, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-8, 34, 16, 6);
      ctx.restore();
    } else if (acc === 'wizard-hat') {
      // Pointed star-studded wizard hat positioned clearly ABOVE eyes & brows
      const brimY = hy - hr * 0.72;
      ctx.fillStyle = '#312e81';
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(hx - hr * 1.0, brimY);
      ctx.quadraticCurveTo(hx - 10 + sway * 0.5, brimY - hr * 1.25, hx + 16 + sway * 1.0, brimY - hr * 1.62);
      ctx.quadraticCurveTo(hx + hr * 0.52 + sway * 0.3, brimY - hr * 0.75, hx + hr * 1.0, brimY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#3730a3';
      ctx.beginPath();
      ctx.ellipse(hx, brimY, hr * 1.42, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.font = `900 16px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('★', hx - 6, brimY - hr * 0.5);
      ctx.font = `900 11px sans-serif`;
      ctx.fillText('✦', hx + 11 + sway * 0.4, brimY - hr * 0.98);
    } else if (acc === 'mask') {
      // Sleek hero visor / eye mask
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = cfg.accentColor;
      ctx.lineWidth = 3;
      const eyeY = hy - hr * 0.14;
      ctx.beginPath();
      ctx.roundRect(hx - hr * 0.88, eyeY - 13, hr * 1.76, 24, 12);
      ctx.fill();
      ctx.stroke();
      // Glowing eye slits
      ctx.fillStyle = cfg.accentColor;
      [-17, 17].forEach((ox) => {
        ctx.beginPath();
        ctx.roundRect(hx + ox - 8, eyeY - 4, 16, 7, 3.5);
        ctx.fill();
      });
    } else if (acc === 'headphones') {
      ctx.strokeStyle = cfg.accentColor;
      ctx.lineWidth = 8.5;
      ctx.beginPath();
      ctx.arc(hx, hy - 2, hr * 1.22, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
      ctx.fillStyle = cfg.accentColor;
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.roundRect(hx + dir * hr * 1.22 - 10, hy - 18, 20, 36, 8);
        ctx.fill();
      });
    } else if (acc === 'crown') {
      const cy = hy - hr * 1.04;
      ctx.fillStyle = '#fbbf24';
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2.5;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(hx - 28, cy + 4);
      ctx.lineTo(hx - 32, cy - 28);
      ctx.lineTo(hx - 12, cy - 11);
      ctx.lineTo(hx, cy - 34);
      ctx.lineTo(hx + 12, cy - 11);
      ctx.lineTo(hx + 32, cy - 28);
      ctx.lineTo(hx + 28, cy + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (acc === 'tie') {
      ctx.fillStyle = cfg.accentColor;
      ctx.strokeStyle = cfg.outlineColor;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(hx - 9, shoulderY + 2);
      ctx.lineTo(hx + 9, shoulderY + 2);
      ctx.lineTo(hx + 6, shoulderY + 18);
      ctx.lineTo(hx + 13, shoulderY + 68);
      ctx.lineTo(hx, shoulderY + 86);
      ctx.lineTo(hx - 13, shoulderY + 68);
      ctx.lineTo(hx - 6, shoulderY + 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (acc === 'bowtie') {
      ctx.fillStyle = cfg.accentColor;
      ctx.strokeStyle = cfg.outlineColor;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(hx, shoulderY + 10);
      ctx.lineTo(hx - 22, shoulderY - 1);
      ctx.lineTo(hx - 22, shoulderY + 21);
      ctx.closePath();
      ctx.moveTo(hx, shoulderY + 10);
      ctx.lineTo(hx + 22, shoulderY - 1);
      ctx.lineTo(hx + 22, shoulderY + 21);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(hx, shoulderY + 10, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawStickmanPose(ctx, poseId, rawConfig = {}, assets = null) {
    const cfg = { ...DEFAULT_CONFIG, ...rawConfig };
    const pose = POSES[String(poseId)] || POSES['1'];
    const W = ctx.canvas.width;
    const H = ctx.canvas.height;
    ctx.clearRect(0, 0, W, H);

    ctx.save();
    ctx.scale(W / 400, H / 500);
    if (cfg.glow) {
      ctx.shadowColor = cfg.accentColor;
      ctx.shadowBlur = 14;
    }

    const sw = getStrokeWidth(cfg.thickness);
    const shoulder = [200, 156];
    const hip = [200, 290];
    const hx = 200;
    const hy = 96;
    const hr = 44;

    const lLeg = [hip, pose.lLeg[0], pose.lLeg[1]];
    const rLeg = [hip, pose.rLeg[0], pose.rLeg[1]];
    const lArm = [shoulder, pose.lArm[0], pose.lArm[1]];
    const rArm = [shoulder, pose.rArm[0], pose.rArm[1]];
    const spine = [[200, hy + hr - 2], shoulder, hip];

    if (cfg.isPhotoStickman && global.PhotoPuppet) {
      if (cfg.renderMode === 'photo-cutout') {
        global.PhotoPuppet.drawPhotoCutoutPuppet(ctx, cfg, shoulder, hip, lArm, rArm, hx, hy, assets || {}, { speechLevel: 0 });
      } else {
        global.PhotoPuppet.drawProportionalBody(ctx, cfg, shoulder, hip, lArm, rArm, lLeg, rLeg, hx, hy, hr, pose.tilt || 0, assets || {}, { speechLevel: 0 });
      }
      ctx.restore();
      return;
    }

    // 2-PASS SEAMLESS RENDER (eliminates ugly dark seam lines at joints!)
    if (cfg.outlineColor) {
      ctx.save();
      strokePolyline(ctx, lLeg, sw + 4, cfg.outlineColor);
      strokePolyline(ctx, rLeg, sw + 4, cfg.outlineColor);
      strokePolyline(ctx, spine, sw + 4, cfg.outlineColor);
      strokePolyline(ctx, lArm, sw + 4, cfg.outlineColor);
      strokePolyline(ctx, rArm, sw + 4, cfg.outlineColor);
      ctx.restore();
    }
    strokePolyline(ctx, lLeg, sw, cfg.bodyColor);
    strokePolyline(ctx, rLeg, sw, cfg.bodyColor);
    strokePolyline(ctx, spine, sw, cfg.bodyColor);
    strokePolyline(ctx, lArm, sw, cfg.bodyColor);
    strokePolyline(ctx, rArm, sw, cfg.bodyColor);

    // Clothes / Outfit!
    drawOutfit(ctx, cfg, shoulder, hip, sw, lArm, rArm);

    // Sneakers with white soles
    if (cfg.shoes) {
      ctx.save();
      [pose.lLeg[1], pose.rLeg[1]].forEach(([fx, fy], idx) => {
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

    // Hands
    const handR = Math.max(9, sw * 0.62);
    [pose.lArm[1], pose.rArm[1]].forEach(([wx, wy]) => {
      ctx.fillStyle = cfg.accentColor;
      ctx.strokeStyle = cfg.outlineColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(wx, wy, handR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Head (ALWAYS clean filled interior — never hollow transparent!)
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(pose.tilt || 0);
    ctx.translate(-hx, -hy);

    ctx.fillStyle = cfg.headStyle === 'ring' ? '#eef2ff' : cfg.bodyColor;
    ctx.strokeStyle = cfg.headStyle === 'ring' ? cfg.bodyColor : cfg.outlineColor;
    ctx.lineWidth = cfg.headStyle === 'ring' ? sw * 0.72 : 3;
    ctx.beginPath();
    ctx.arc(hx, hy, hr + 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawFace(ctx, cfg, hx, hy, hr);
    drawAccessory(ctx, cfg, hx, hy, hr, shoulder[1]);
    ctx.restore();

    ctx.restore();
  }

  function generateAllPosesDataUrls(config, assets = null) {
    const out = {};
    const c = document.createElement('canvas');
    c.width = 400;
    c.height = 500;
    const ctx = c.getContext('2d');
    for (let i = 1; i <= 8; i++) {
      drawStickmanPose(ctx, String(i), config, assets);
      out[String(i)] = c.toDataURL('image/png');
    }
    return out;
  }

  function randomConfig() {
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const bodies = ['#f4f6ff', '#fef9c3', '#e0f2fe', '#dcfce7', '#fce7f3', '#ffedd5'];
    const accents = ['#6366f1', '#10f59b', '#f43f5e', '#f59e0b', '#06b6d4', '#a855f7', '#fb7185'];
    const outfits = ['hoodie', 'tshirt', 'suit', 'tuxedo', 'sweater', 'vest', 'tracksuit', 'leather', 'labcoat', 'armor', 'jersey', 'santa', 'none'];
    const outfitCols = ['#3b82f6', '#10b981', '#8b5cf6', '#ef4444', '#f59e0b', '#1e293b', '#0f766e', '#ec4899'];
    return {
      bodyColor: pick(bodies),
      accentColor: pick(accents),
      outlineColor: 'rgba(15, 23, 42, 0.42)',
      thickness: pick(['normal', 'normal', 'chunky']),
      headStyle: pick(['solid', 'solid', 'ring']),
      expression: pick(['smile', 'happy', 'surprised', 'smirk', 'focused', 'wink']),
      outfit: pick(outfits),
      outfitColor: pick(outfitCols),
      accessory: pick(['none', 'glasses', 'sunglasses', 'cap', 'beanie', 'santa-hat', 'wizard-hat', 'mask', 'headphones', 'crown', 'scarf']),
      shoes: true,
      glow: Math.random() > 0.65,
    };
  }

  global.StickmanGen = {
    POSES,
    DEFAULT_CONFIG,
    drawStickmanPose,
    drawOutfit,
    drawAccessory,
    generateAllPosesDataUrls,
    randomConfig,
  };
})(window);
