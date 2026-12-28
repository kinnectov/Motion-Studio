'use strict';

const SAMPLE_RATE = 44100;

function clamp(v, lo = -1, hi = 1) {
  return v < lo ? lo : v > hi ? hi : v;
}

function addWhoosh(bufL, bufR, startSec, durationSec = 0.28, gain = 0.22) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(durationSec * SAMPLE_RATE);
  let lp1 = 0;
  let lp2 = 0;
  let seed = (start + 1337) >>> 0;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 0xffffffff) * 2 - 1;
  };
  for (let i = 0; i < len; i++) {
    const idx = start + i;
    if (idx < 0 || idx >= bufL.length) continue;
    const p = i / len;
    const env = Math.sin(Math.PI * p) ** 1.4;
    const cutoff = 0.03 + 0.24 * Math.sin(Math.PI * p);
    const n = rand();
    lp1 += cutoff * (n - lp1);
    lp2 += cutoff * (lp1 - lp2);
    const s = (lp1 - lp2 * 0.45) * env * gain;
    const pan = 0.25 + 0.5 * p;
    bufL[idx] += s * (1 - pan * 0.4);
    bufR[idx] += s * (0.6 + pan * 0.4);
  }
}

function addPop(bufL, bufR, startSec, freq = 520, gain = 0.14, decay = 18) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(0.18 * SAMPLE_RATE);
  for (let i = 0; i < len; i++) {
    const idx = start + i;
    if (idx < 0 || idx >= bufL.length) continue;
    const t = i / SAMPLE_RATE;
    const pitch = freq * (1 + 0.55 * Math.exp(-t * 28));
    const env = Math.exp(-t * decay) * Math.min(1, t * 400);
    const s = Math.sin(2 * Math.PI * pitch * t) * env * gain;
    bufL[idx] += s;
    bufR[idx] += s;
  }
}

function addClick(bufL, bufR, startSec, freq = 960, gain = 0.16) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(0.08 * SAMPLE_RATE);
  for (let i = 0; i < len; i++) {
    const idx = start + i;
    if (idx < 0 || idx >= bufL.length) continue;
    const t = i / SAMPLE_RATE;
    const env = Math.exp(-t * 65) * Math.min(1, t * 800);
    const s = (Math.sin(2 * Math.PI * freq * t) + 0.35 * Math.sin(2 * Math.PI * freq * 1.9 * t)) * env * gain;
    bufL[idx] += s * 0.92;
    bufR[idx] += s;
  }
}

function addChime(bufL, bufR, startSec, gain = 0.14) {
  addPop(bufL, bufR, startSec, 660, gain * 0.75, 9);
  addPop(bufL, bufR, startSec + 0.085, 990, gain * 0.65, 8);
}

function addChalkScribble(bufL, bufR, startSec, durationSec = 1.6, gain = 0.075) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(durationSec * SAMPLE_RATE);
  let hp = 0;
  let prev = 0;
  let seed = (start + 9137) >>> 0;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed / 0xffffffff) * 2 - 1;
  };
  for (let i = 0; i < len; i++) {
    const idx = start + i;
    if (idx < 0 || idx >= bufL.length) continue;
    const t = i / SAMPLE_RATE;
    const p = i / len;
    // Stroke rhythm envelope (quick chalk dashes & pauses)
    const stroke = 0.35 + 0.65 * Math.max(0, Math.sin(t * 17.5) * Math.sin(t * 6.3 + 0.8));
    const fade = Math.min(1, p * 8) * Math.min(1, (1 - p) * 6);
    const n = rand();
    // Simple bandpass around chalk scrape frequencies (high-pass + slight softening)
    hp = 0.84 * (hp + n - prev);
    prev = n;
    const s = hp * stroke * fade * gain;
    bufL[idx] += s * 0.85;
    bufR[idx] += s * 1.0;
  }
}

function addAmbientBed(bufL, bufR, totalSec, style = 'ambient', gain = 0.09) {
  if (!style || style === 'none') return;
  const N = bufL.length;
  // Soft modern minor-9th chord roots (Hz)
  const chords =
    style === 'tech'
      ? [
          [110.0, 164.81, 220.0, 261.63],
          [87.31, 130.81, 174.61, 220.0],
          [98.0, 146.83, 196.0, 246.94],
          [82.41, 123.47, 164.81, 196.0],
        ]
      : [
          [130.81, 196.0, 246.94, 293.66],
          [110.0, 164.81, 220.0, 261.63],
          [87.31, 130.81, 174.61, 220.0],
          [98.0, 146.83, 196.0, 246.94],
        ];
  const chordLen = 4.0;
  const tempoBps = style === 'tech' ? 2.0 : 1.0;

  for (let i = 0; i < N; i++) {
    const t = i / SAMPLE_RATE;
    const cIdx = Math.floor(t / chordLen) % chords.length;
    const nextIdx = (cIdx + 1) % chords.length;
    const localP = (t % chordLen) / chordLen;
    const blend = localP > 0.75 ? (localP - 0.75) / 0.25 : 0;

    let sumL = 0;
    let sumR = 0;
    for (let k = 0; k < 4; k++) {
      const f1 = chords[cIdx][k];
      const f2 = chords[nextIdx][k];
      const f = f1 + (f2 - f1) * blend;
      const detune = k % 2 === 0 ? 0.998 : 1.002;
      const wL = Math.sin(2 * Math.PI * f * t);
      const wR = Math.sin(2 * Math.PI * f * detune * t + k * 0.6);
      const w = k === 0 ? 0.48 : 0.22;
      sumL += wL * w;
      sumR += wR * w;
    }

    let pulse = 1.0;
    if (style === 'tech') {
      const beat = (t * tempoBps) % 1;
      const subKick = Math.exp(-beat * 14) * Math.sin(2 * Math.PI * (52 + 75 * Math.exp(-beat * 26)) * beat);
      pulse = 0.78 + 0.22 * Math.sin(2 * Math.PI * tempoBps * 0.5 * t);
      sumL += subKick * 0.55;
      sumR += subKick * 0.55;
    }

    const fadeIn = Math.min(1, t / 0.8);
    const fadeOut = Math.min(1, (totalSec - t) / 1.0);
    const env = Math.max(0, Math.min(fadeIn, fadeOut)) * pulse;
    bufL[i] += sumL * gain * env;
    bufR[i] += sumR * gain * env;
  }
}

function encodeWavStereo(bufL, bufR, sampleRate = SAMPLE_RATE) {
  const numSamples = bufL.length;
  const dataSize = numSamples * 4;
  const out = Buffer.alloc(44 + dataSize);

  out.write('RIFF', 0);
  out.writeUInt32LE(36 + dataSize, 4);
  out.write('WAVE', 8);
  out.write('fmt ', 12);
  out.writeUInt32LE(16, 16); // PCM chunk size
  out.writeUInt16LE(1, 20); // PCM format
  out.writeUInt16LE(2, 22); // stereo
  out.writeUInt32LE(sampleRate, 24);
  out.writeUInt32LE(sampleRate * 4, 28); // byte rate
  out.writeUInt16LE(4, 32); // block align
  out.writeUInt16LE(16, 34); // bits per sample
  out.write('data', 36);
  out.writeUInt32LE(dataSize, 40);

  let off = 44;
  for (let i = 0; i < numSamples; i++) {
    const l = Math.round(clamp(bufL[i], -0.98, 0.98) * 32767);
    const r = Math.round(clamp(bufR[i], -0.98, 0.98) * 32767);
    out.writeInt16LE(l, off);
    out.writeInt16LE(r, off + 2);
    off += 4;
  }
  return out;
}

/**
 * Generate a 44.1kHz stereo WAV synchronized with project scenes.
 * @param {object} project
 * @param {object} opts { musicStyle, sfxVolume, musicVolume }
 */
function generateProjectAudioWav(project, opts = {}) {
  const scenes = Array.isArray(project.scenes) ? project.scenes : [];
  const hasOutro = project.watermarkMode === 'end' || project.watermarkMode === 'both';
  const outroDur = hasOutro ? Math.max(1.2, Math.min(8, Number(project.outroDuration) || 2.8)) : 0;
  const scenesTotal = scenes.reduce((acc, s) => acc + Math.max(0.8, Number(s.duration) || 3.5), 0);
  const totalSec = Math.min(300, Math.max(1, scenesTotal + outroDur));
  const totalSamples = Math.ceil(totalSec * SAMPLE_RATE);
  const bufL = new Float32Array(totalSamples);
  const bufR = new Float32Array(totalSamples);

  const sfxVol = opts.sfxVolume != null ? Number(opts.sfxVolume) : Number(project.sfxVolume ?? 0.65);
  const musicStyle = opts.musicStyle != null ? opts.musicStyle : project.musicStyle || 'ambient';
  const musicVol = opts.musicVolume != null ? Number(opts.musicVolume) : musicStyle === 'none' ? 0 : 0.1;

  if (musicStyle !== 'none' && musicVol > 0) {
    addAmbientBed(bufL, bufR, totalSec, musicStyle, musicVol);
  }

  if (sfxVol > 0) {
    let t = 0;
    scenes.forEach((scene, i) => {
      const dur = Math.max(0.8, Number(scene.duration) || 3.5);
      if (i > 0) {
        addWhoosh(bufL, bufR, Math.max(0, t - 0.1), 0.28, 0.2 * sfxVol);
      }
      addPop(bufL, bufR, t + 0.06, 460 + (i % 4) * 55, 0.11 * sfxVol, 16);

      if (scene.type === 'toggle') {
        addClick(bufL, bufR, t + Math.min(0.85, dur * 0.28), 1080, 0.18 * sfxVol);
        addPop(bufL, bufR, t + Math.min(0.92, dur * 0.3), 720, 0.1 * sfxVol, 15);
      } else if (scene.type === 'chat') {
        addChime(bufL, bufR, t + 0.24, 0.14 * sfxVol);
      } else if (scene.type === 'steps') {
        const items = scene.data?.items || [];
        items.slice(0, 4).forEach((_, k) => {
          const st = t + 0.22 + k * 0.26;
          if (st < t + dur - 0.3) {
            addPop(bufL, bufR, st, 540 + k * 95, 0.08 * sfxVol, 22);
          }
        });
      } else if (scene.type === 'equation') {
        addPop(bufL, bufR, t + 0.22, 480, 0.08 * sfxVol, 20);
        addPop(bufL, bufR, t + 0.48, 590, 0.08 * sfxVol, 20);
        addChime(bufL, bufR, t + 0.85, 0.11 * sfxVol);
      } else if (scene.type === 'chalkboard' || scene.stickmanAction === 'chalk') {
        addChalkScribble(bufL, bufR, t + 0.35, Math.min(2.1, Math.max(0.8, dur * 0.56)), 0.085 * sfxVol);
      } else if (scene.type === 'notification' || scene.type === 'alert') {
        addChime(bufL, bufR, t + 0.16, 0.15 * sfxVol);
      } else if (scene.type === 'checklist') {
        [0, 1, 2, 3].forEach((k) => {
          const st = t + 0.28 + k * 0.32;
          if (st < t + dur - 0.3) addClick(bufL, bufR, st, 880 + k * 120, 0.09 * sfxVol);
        });
      } else if (scene.type === 'cta' || scene.type === 'podium' || scene.type === 'pricing') {
        addChime(bufL, bufR, t + 0.45, 0.13 * sfxVol);
      } else if (scene.type === 'vs' || scene.type === 'myth-fact' || scene.type === 'before-after') {
        addWhoosh(bufL, bufR, t + 0.28, 0.2, 0.16 * sfxVol);
      } else if (scene.type === 'metric' || scene.type === 'chart' || scene.type === 'gauge' || scene.type === 'bars' || scene.type === 'donut' || scene.type === 'kpi-grid') {
        addPop(bufL, bufR, t + 0.35, 620, 0.07 * sfxVol, 14);
      }
      t += dur;
    });
    if (hasOutro) {
      addWhoosh(bufL, bufR, Math.max(0, t - 0.12), 0.32, 0.22 * sfxVol);
      addChime(bufL, bufR, t + 0.18, 0.16 * sfxVol);
    }
  }

  // Soft master fade-out on final 0.25s
  const fadeSamples = Math.min(totalSamples, Math.floor(0.25 * SAMPLE_RATE));
  for (let i = 0; i < fadeSamples; i++) {
    const k = i / fadeSamples;
    const idx = totalSamples - 1 - i;
    bufL[idx] *= k;
    bufR[idx] *= k;
  }

  return encodeWavStereo(bufL, bufR, SAMPLE_RATE);
}

module.exports = { generateProjectAudioWav, SAMPLE_RATE };
