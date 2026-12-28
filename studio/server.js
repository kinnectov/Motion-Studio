'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn, execFile } = require('child_process');
const { runAgent, normalizeScene, mountParagraphs } = require('./lib/director');
const { generateProjectAudioWav } = require('./lib/audio');

const STUDIO_DIR = __dirname;
const ROOT_DIR = path.resolve(STUDIO_DIR, '..');
const PUBLIC_DIR = path.join(STUDIO_DIR, 'public');
const STYLES_DIR = path.join(ROOT_DIR, 'styles');
const STICKMENS_DIR = path.join(ROOT_DIR, 'stickmens');
const CUSTOM_STICKMENS_DIR = path.join(STICKMENS_DIR, 'custom');
const GLOBAL_ASSETS_DIR = path.join(STUDIO_DIR, 'assets');
const PROJECTS_DIR = path.join(ROOT_DIR, 'projects');
const CONFIG_FILE = path.join(STUDIO_DIR, 'config.json');

fs.mkdirSync(PROJECTS_DIR, { recursive: true });
fs.mkdirSync(CUSTOM_STICKMENS_DIR, { recursive: true });
fs.mkdirSync(GLOBAL_ASSETS_DIR, { recursive: true });

const APP_VERSION = '1.1.0';
const PORT = Number(process.env.PORT || 3456);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.m4a': 'audio/mp4',
};

const renderSessions = new Map();
let ffmpegInfo = { available: false, version: null };

function detectFfmpeg() {
  execFile('ffmpeg', ['-version'], { timeout: 5000 }, (err, stdout) => {
    if (!err && stdout) {
      const firstLine = String(stdout).split(/\r?\n/)[0].trim();
      ffmpegInfo = { available: true, version: firstLine };
      console.log(`FFmpeg detected: ${firstLine}`);
    } else {
      ffmpegInfo = { available: false, version: null };
      console.log('FFmpeg not found on PATH (WebM export remains available).');
    }
  });
}
detectFfmpeg();

function loadConfig() {
  try {
    if (fs.existsSync(CONFIG_FILE)) {
      return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
    }
  } catch {}
  // Detect env vars if no config file saved yet
  if (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY) {
    return { provider: 'gemini', model: 'gemini-2.5-flash', apiKey: '', baseUrl: '', envKey: true };
  }
  if (process.env.OPENAI_API_KEY) {
    return { provider: 'openai', model: 'gpt-4o-mini', apiKey: '', baseUrl: 'https://api.openai.com/v1', envKey: true };
  }
  return { provider: 'local', model: 'gemini-2.5-flash', apiKey: '', baseUrl: 'https://api.openai.com/v1' };
}

function saveConfig(incoming) {
  const prev = loadConfig();
  const next = {
    provider: ['local', 'gemini', 'openai', 'ollama'].includes(incoming.provider) ? incoming.provider : prev.provider || 'local',
    model: String(incoming.model ?? prev.model ?? '').trim().slice(0, 120),
    baseUrl: String(incoming.baseUrl ?? prev.baseUrl ?? '').trim().slice(0, 300),
    apiKey: incoming.apiKey === '__KEEP__' ? prev.apiKey || '' : String(incoming.apiKey ?? '').trim().slice(0, 300),
  };
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(next, null, 2), 'utf8');
  return next;
}

function publicConfig(cfg) {
  const hasSavedKey = Boolean(cfg.apiKey);
  const hasEnvKey = Boolean(
    (cfg.provider === 'gemini' && (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY)) ||
      (cfg.provider === 'openai' && (process.env.OPENAI_API_KEY || process.env.OPENROUTER_API_KEY))
  );
  return {
    provider: cfg.provider || 'local',
    model: cfg.model || (cfg.provider === 'ollama' ? 'qwen2.5:7b' : cfg.provider === 'openai' ? 'gpt-4o-mini' : 'gemini-2.5-flash'),
    baseUrl: cfg.baseUrl || (cfg.provider === 'ollama' ? 'http://127.0.0.1:11434' : 'https://api.openai.com/v1'),
    hasApiKey: hasSavedKey || hasEnvKey,
    apiKeyMasked: hasSavedKey ? `${cfg.apiKey.slice(0, 4)}••••${cfg.apiKey.slice(-3)}` : hasEnvKey ? 'env variable' : '',
  };
}

function sanitizeSlug(raw) {
  const clean = String(raw || 'untitled')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9а-яё_-]/gi, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);
  return clean || 'untitled';
}

function safeResolve(baseDir, relPath) {
  const resolved = path.resolve(baseDir, relPath);
  const baseResolved = path.resolve(baseDir) + path.sep;
  if (resolved !== path.resolve(baseDir) && !resolved.startsWith(baseResolved)) {
    return null;
  }
  return resolved;
}

function sendJSON(res, status, data) {
  const buf = Buffer.from(JSON.stringify(data), 'utf8');
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': buf.length,
    'Cache-Control': 'no-store',
  });
  res.end(buf);
}

function readBodyBuffer(req, maxBytes = 25 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function readJSON(req, maxBytes = 10 * 1024 * 1024) {
  const buf = await readBodyBuffer(req, maxBytes);
  return buf.length ? JSON.parse(buf.toString('utf8')) : {};
}

function serveFile(req, res, filePath) {
  if (!filePath || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const stat = fs.statSync(filePath);
  const isMedia = ext === '.mp4' || ext === '.webm' || ext === '.mp3' || ext === '.wav' || ext === '.ogg' || ext === '.m4a';

  if (isMedia && req.headers.range) {
    const match = req.headers.range.match(/bytes=(\d*)-(\d*)/);
    if (match) {
      const start = match[1] ? parseInt(match[1], 10) : 0;
      const end = match[2] ? Math.min(stat.size - 1, parseInt(match[2], 10)) : stat.size - 1;
      if (start <= end && start < stat.size) {
        res.writeHead(206, {
          'Content-Range': `bytes ${start}-${end}/${stat.size}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': end - start + 1,
          'Content-Type': contentType,
        });
        fs.createReadStream(filePath, { start, end }).pipe(res);
        return;
      }
    }
  }

  res.writeHead(200, {
    'Content-Length': stat.size,
    'Content-Type': contentType,
    'Accept-Ranges': isMedia ? 'bytes' : 'none',
    'Cache-Control': ext === '.png' ? 'public, max-age=300' : 'no-store, must-revalidate',
  });
  fs.createReadStream(filePath).pipe(res);
}

function getDefaultAvatarFile() {
  if (!fs.existsSync(GLOBAL_ASSETS_DIR)) return null;
  const f = fs.readdirSync(GLOBAL_ASSETS_DIR).find((x) => /^avatar\.(png|jpg|jpeg|webp)$/i.test(x));
  return f || null;
}

function listStickmanPacks() {
  const defaultPoses = fs.existsSync(STICKMENS_DIR)
    ? fs
        .readdirSync(STICKMENS_DIR)
        .filter((f) => /^\d+\.png$/i.test(f))
        .sort((a, b) => parseInt(a, 10) - parseInt(b, 10))
        .map((f) => f.replace(/\.png$/i, ''))
    : [];

  const packs = [
    {
      id: 'default',
      name: 'Классический',
      builtIn: true,
      poses: defaultPoses,
      baseUrl: '/stickmens',
    },
  ];

  if (fs.existsSync(CUSTOM_STICKMENS_DIR)) {
    for (const entry of fs.readdirSync(CUSTOM_STICKMENS_DIR)) {
      const dir = safeResolve(CUSTOM_STICKMENS_DIR, entry);
      if (!dir || !fs.statSync(dir).isDirectory()) continue;
      const metaPath = path.join(dir, 'meta.json');
      const poses = fs
        .readdirSync(dir)
        .filter((f) => /^\d+\.png$/i.test(f))
        .sort((a, b) => parseInt(a, 10) - parseInt(b, 10))
        .map((f) => f.replace(/\.png$/i, ''));
      if (!poses.length) continue;
      let meta = { id: entry, name: entry, config: {} };
      if (fs.existsSync(metaPath)) {
        try {
          meta = { ...meta, ...JSON.parse(fs.readFileSync(metaPath, 'utf8')) };
        } catch {}
      }
      const hasHead = fs.existsSync(path.join(dir, 'photo-head.png'));
      const hasBody = fs.existsSync(path.join(dir, 'photo-body.png'));
      const hasFull = fs.existsSync(path.join(dir, 'photo-full.png'));
      const hasLArm = fs.existsSync(path.join(dir, 'photo-left-arm.png'));
      const hasRArm = fs.existsSync(path.join(dir, 'photo-right-arm.png'));
      const baseUrl = `/stickmens/custom/${encodeURIComponent(entry)}`;
      packs.push({
        id: entry,
        name: String(meta.name || entry),
        builtIn: false,
        config: meta.config || {},
        poses,
        baseUrl,
        photoHeadUrl: hasHead ? `${baseUrl}/photo-head.png` : null,
        photoBodyUrl: hasBody ? `${baseUrl}/photo-body.png` : null,
        photoFullUrl: hasFull ? `${baseUrl}/photo-full.png` : null,
        photoLeftArmUrl: hasLArm ? `${baseUrl}/photo-left-arm.png` : null,
        photoRightArmUrl: hasRArm ? `${baseUrl}/photo-right-arm.png` : null,
        updatedAt: meta.updatedAt || null,
      });
    }
  }
  return packs;
}

function sanitizePackId(raw) {
  return sanitizeSlug(raw || `custom-${Date.now().toString(36)}`);
}

function getProjectDir(slug) {
  const safe = sanitizeSlug(slug);
  return safeResolve(PROJECTS_DIR, safe);
}

function listProjects() {
  const out = [];
  if (!fs.existsSync(PROJECTS_DIR)) return out;
  for (const entry of fs.readdirSync(PROJECTS_DIR)) {
    const pDir = safeResolve(PROJECTS_DIR, entry);
    if (!pDir || !fs.statSync(pDir).isDirectory()) continue;
    const pFile = path.join(pDir, 'project.json');
    if (!fs.existsSync(pFile)) continue;
    try {
      const p = JSON.parse(fs.readFileSync(pFile, 'utf8'));
      const outMp4 = path.join(pDir, 'output.mp4');
      const coverPng = path.join(pDir, 'cover.png');
      p.hasExport = fs.existsSync(outMp4);
      p.exportUrl = p.hasExport ? `/projects/${encodeURIComponent(entry)}/output.mp4` : null;
      p.exportSize = p.hasExport ? fs.statSync(outMp4).size : 0;
      p.hasCover = fs.existsSync(coverPng);
      p.coverUrl = p.hasCover ? `/projects/${encodeURIComponent(entry)}/cover.png` : null;
      p.slug = entry;
      out.push(p);
    } catch {}
  }
  out.sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
  return out;
}

function cleanupSession(sessionId) {
  const sess = renderSessions.get(sessionId);
  if (!sess) return;
  renderSessions.delete(sessionId);
  try {
    if (sess.tempDir && fs.existsSync(sess.tempDir)) {
      fs.rmSync(sess.tempDir, { recursive: true, force: true });
    }
  } catch {}
}

// Cleanup stale render sessions older than 30 min
setInterval(() => {
  const now = Date.now();
  for (const [id, sess] of renderSessions.entries()) {
    if (now - sess.createdAt > 30 * 60 * 1000) {
      cleanupSession(id);
    }
  }
}, 5 * 60 * 1000).unref();

function runFfmpeg(args) {
  return new Promise((resolve, reject) => {
    const proc = spawn('ffmpeg', args, { windowsHide: true });
    let stderr = '';
    proc.stderr.on('data', (d) => {
      stderr += d.toString('utf8');
      if (stderr.length > 8000) stderr = stderr.slice(-8000);
    });
    proc.on('error', reject);
    proc.on('close', (code) => {
      if (code === 0) resolve(stderr);
      else reject(new Error(`FFmpeg exit ${code}: ${stderr.slice(-600)}`));
    });
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const parsedUrl = new URL(req.url, `http://127.0.0.1:${PORT}`);
    const urlPath = decodeURIComponent(parsedUrl.pathname);

    // Health
    if (req.method === 'GET' && urlPath === '/api/health') {
      const cfg = loadConfig();
      return sendJSON(res, 200, {
        ok: true,
        version: APP_VERSION,
        agentName: 'Strike AI',
        ffmpeg: ffmpegInfo,
        ai: publicConfig(cfg),
        rootDir: ROOT_DIR,
        projectsDir: PROJECTS_DIR,
      });
    }

    // Config
    if (req.method === 'GET' && urlPath === '/api/config') {
      return sendJSON(res, 200, { ok: true, config: publicConfig(loadConfig()) });
    }
    if (req.method === 'POST' && urlPath === '/api/config') {
      const body = await readJSON(req);
      const saved = saveConfig(body);
      return sendJSON(res, 200, { ok: true, config: publicConfig(saved) });
    }

    // Ollama models check
    if (req.method === 'GET' && urlPath === '/api/ollama/models') {
      const base = (parsedUrl.searchParams.get('baseUrl') || 'http://127.0.0.1:11434').replace(/\/+$/, '');
      try {
        const resp = await fetch(`${base}/api/tags`, { signal: AbortSignal.timeout(3000) });
        const json = await resp.json();
        const models = (json.models || []).map((m) => m.name);
        return sendJSON(res, 200, { ok: true, models });
      } catch (err) {
        return sendJSON(res, 200, { ok: false, models: [], error: err.message });
      }
    }

    // Assets
    if (req.method === 'GET' && urlPath === '/api/assets') {
      const styles = fs.existsSync(STYLES_DIR)
        ? fs.readdirSync(STYLES_DIR).filter((f) => /\.(mp4|webm)$/i.test(f)).sort()
        : [];
      const stickmens = fs.existsSync(STICKMENS_DIR)
        ? fs
            .readdirSync(STICKMENS_DIR)
            .filter((f) => /^\d+\.png$/i.test(f))
            .sort((a, b) => parseInt(a, 10) - parseInt(b, 10))
        : [];
      const defAv = getDefaultAvatarFile();
      return sendJSON(res, 200, {
        styles,
        stickmens,
        stickmanPacks: listStickmanPacks(),
        defaultAvatarUrl: defAv ? `/assets/${encodeURIComponent(defAv)}` : null,
      });
    }

    // Save custom stickman pack (8 RGBA PNGs rendered in browser canvas)
    if (req.method === 'POST' && urlPath === '/api/stickmen/packs') {
      const body = await readJSON(req, 15 * 1024 * 1024);
      const name = String(body.name || 'Мой стикмен').trim().slice(0, 48) || 'Мой стикмен';
      const id = body.id && body.id !== 'default' ? sanitizePackId(body.id) : sanitizePackId(`${name}-${Date.now().toString(36).slice(-4)}`);
      const dir = safeResolve(CUSTOM_STICKMENS_DIR, id);
      if (!dir) return sendJSON(res, 400, { ok: false, error: 'Некорректное имя набора' });
      const posesObj = body.poses && typeof body.poses === 'object' ? body.poses : {};
      const poseKeys = Object.keys(posesObj).filter((k) => /^[1-8]$/.test(k));
      if (!poseKeys.length) {
        return sendJSON(res, 400, { ok: false, error: 'Не переданы изображения поз' });
      }
      fs.mkdirSync(dir, { recursive: true });
      for (const k of poseKeys) {
        const dataUrl = String(posesObj[k] || '');
        const b64 = dataUrl.replace(/^data:image\/png;base64,/, '');
        fs.writeFileSync(path.join(dir, `${k}.png`), Buffer.from(b64, 'base64'));
      }
      let photoHeadUrl = null;
      let photoBodyUrl = null;
      let photoFullUrl = null;
      let photoLeftArmUrl = null;
      let photoRightArmUrl = null;
      const baseUrl = `/stickmens/custom/${encodeURIComponent(id)}`;
      const savePngOpt = (key, filename) => {
        if (typeof body[key] === 'string' && body[key].startsWith('data:image/png;base64,')) {
          fs.writeFileSync(path.join(dir, filename), Buffer.from(body[key].replace(/^data:image\/png;base64,/, ''), 'base64'));
          return `${baseUrl}/${filename}`;
        }
        return null;
      };
      photoHeadUrl = savePngOpt('photoHead', 'photo-head.png');
      photoBodyUrl = savePngOpt('photoBody', 'photo-body.png');
      photoFullUrl = savePngOpt('photoFull', 'photo-full.png');
      photoLeftArmUrl = savePngOpt('photoLeftArm', 'photo-left-arm.png');
      photoRightArmUrl = savePngOpt('photoRightArm', 'photo-right-arm.png');
      const meta = {
        id,
        name,
        config: body.config || {},
        updatedAt: new Date().toISOString(),
      };
      fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify(meta, null, 2), 'utf8');
      return sendJSON(res, 200, {
        ok: true,
        pack: {
          id,
          name,
          builtIn: false,
          config: meta.config,
          poses: poseKeys.sort((a, b) => Number(a) - Number(b)),
          baseUrl,
          photoHeadUrl,
          photoBodyUrl,
          photoFullUrl,
          photoLeftArmUrl,
          photoRightArmUrl,
        },
        stickmanPacks: listStickmanPacks(),
      });
    }

    const packDelMatch = urlPath.match(/^\/api\/stickmen\/packs\/([^/]+)$/);
    if (packDelMatch && req.method === 'DELETE') {
      const id = sanitizePackId(packDelMatch[1]);
      if (id === 'default') return sendJSON(res, 400, { ok: false, error: 'Нельзя удалить стандартный набор' });
      const dir = safeResolve(CUSTOM_STICKMENS_DIR, id);
      if (dir && fs.existsSync(dir)) {
        fs.rmSync(dir, { recursive: true, force: true });
      }
      return sendJSON(res, 200, { ok: true, stickmanPacks: listStickmanPacks() });
    }

    // Global default avatar upload
    if (req.method === 'POST' && urlPath === '/api/avatar/default') {
      const origName = parsedUrl.searchParams.get('filename') || 'avatar.png';
      const ext = path.extname(origName).toLowerCase();
      if (!['.png', '.jpg', '.jpeg', '.webp'].includes(ext)) {
        return sendJSON(res, 400, { ok: false, error: 'Поддерживаются png, jpg, webp' });
      }
      for (const f of fs.readdirSync(GLOBAL_ASSETS_DIR)) {
        if (/^avatar\.(png|jpg|jpeg|webp)$/i.test(f)) fs.unlinkSync(path.join(GLOBAL_ASSETS_DIR, f));
      }
      const data = await readBodyBuffer(req, 15 * 1024 * 1024);
      const outName = `avatar${ext}`;
      fs.writeFileSync(path.join(GLOBAL_ASSETS_DIR, outName), data);
      return sendJSON(res, 200, { ok: true, url: `/assets/${encodeURIComponent(outName)}?t=${Date.now()}` });
    }

    // Project avatar upload / delete
    const avMatch = urlPath.match(/^\/api\/projects\/([^/]+)\/avatar$/);
    if (avMatch && req.method === 'POST') {
      const slug = sanitizeSlug(avMatch[1]);
      const pDir = getProjectDir(slug);
      if (!pDir) return sendJSON(res, 400, { ok: false, error: 'Invalid slug' });
      fs.mkdirSync(pDir, { recursive: true });
      const origName = parsedUrl.searchParams.get('filename') || 'avatar.png';
      const ext = path.extname(origName).toLowerCase();
      if (!['.png', '.jpg', '.jpeg', '.webp'].includes(ext)) {
        return sendJSON(res, 400, { ok: false, error: 'Поддерживаются png, jpg, webp' });
      }
      for (const f of fs.readdirSync(pDir)) {
        if (/^avatar\.(png|jpg|jpeg|webp)$/i.test(f)) fs.unlinkSync(path.join(pDir, f));
      }
      const data = await readBodyBuffer(req, 15 * 1024 * 1024);
      const outName = `avatar${ext}`;
      fs.writeFileSync(path.join(pDir, outName), data);
      const pFile = path.join(pDir, 'project.json');
      if (fs.existsSync(pFile)) {
        const p = JSON.parse(fs.readFileSync(pFile, 'utf8'));
        p.avatarFile = outName;
        p.avatarUrl = `/projects/${encodeURIComponent(slug)}/${outName}`;
        p.updatedAt = new Date().toISOString();
        fs.writeFileSync(pFile, JSON.stringify(p, null, 2), 'utf8');
      }
      return sendJSON(res, 200, {
        ok: true,
        avatarFile: outName,
        url: `/projects/${encodeURIComponent(slug)}/${outName}?t=${Date.now()}`,
      });
    }
    if (avMatch && req.method === 'DELETE') {
      const slug = sanitizeSlug(avMatch[1]);
      const pDir = getProjectDir(slug);
      if (pDir && fs.existsSync(pDir)) {
        for (const f of fs.readdirSync(pDir)) {
          if (/^avatar\.(png|jpg|jpeg|webp)$/i.test(f)) fs.unlinkSync(path.join(pDir, f));
        }
        const pFile = path.join(pDir, 'project.json');
        if (fs.existsSync(pFile)) {
          const p = JSON.parse(fs.readFileSync(pFile, 'utf8'));
          p.avatarFile = null;
          p.avatarUrl = null;
          fs.writeFileSync(pFile, JSON.stringify(p, null, 2), 'utf8');
        }
      }
      return sendJSON(res, 200, { ok: true });
    }

    // Project photo/media upload & delete (for placing photos on the video timeline)
    const mediaUploadMatch = urlPath.match(/^\/api\/projects\/([^/]+)\/media$/);
    if (mediaUploadMatch && req.method === 'POST') {
      const slug = sanitizeSlug(mediaUploadMatch[1]);
      const pDir = getProjectDir(slug);
      if (!pDir) return sendJSON(res, 400, { ok: false, error: 'Invalid slug' });
      const mediaDir = path.join(pDir, 'media');
      fs.mkdirSync(mediaDir, { recursive: true });
      const origName = parsedUrl.searchParams.get('filename') || 'photo.png';
      const ext = path.extname(origName).toLowerCase();
      if (!['.png', '.jpg', '.jpeg', '.webp', '.gif'].includes(ext)) {
        return sendJSON(res, 400, { ok: false, error: 'Поддерживаются png, jpg, jpeg, webp, gif' });
      }
      const id = `img-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
      const fileName = `${id}${ext}`;
      const data = await readBodyBuffer(req, 25 * 1024 * 1024);
      fs.writeFileSync(path.join(mediaDir, fileName), data);
      const item = {
        id,
        name: String(origName).slice(0, 60),
        file: fileName,
        url: `/projects/${encodeURIComponent(slug)}/media/${encodeURIComponent(fileName)}`,
        size: data.length,
      };
      const pFile = path.join(pDir, 'project.json');
      if (fs.existsSync(pFile)) {
        const p = JSON.parse(fs.readFileSync(pFile, 'utf8'));
        p.media = Array.isArray(p.media) ? [...p.media, item] : [item];
        p.updatedAt = new Date().toISOString();
        fs.writeFileSync(pFile, JSON.stringify(p, null, 2), 'utf8');
      }
      return sendJSON(res, 200, { ok: true, media: item });
    }

    const mediaDelMatch = urlPath.match(/^\/api\/projects\/([^/]+)\/media\/([^/]+)$/);
    if (mediaDelMatch && req.method === 'DELETE') {
      const slug = sanitizeSlug(mediaDelMatch[1]);
      const id = String(mediaDelMatch[2]).replace(/[^a-zA-Z0-9_-]/g, '');
      const pDir = getProjectDir(slug);
      if (pDir && fs.existsSync(pDir)) {
        const mediaDir = path.join(pDir, 'media');
        if (fs.existsSync(mediaDir)) {
          for (const f of fs.readdirSync(mediaDir)) {
            if (f.startsWith(`${id}.`)) fs.unlinkSync(path.join(mediaDir, f));
          }
        }
        const pFile = path.join(pDir, 'project.json');
        if (fs.existsSync(pFile)) {
          const p = JSON.parse(fs.readFileSync(pFile, 'utf8'));
          p.media = (p.media || []).filter((m) => m.id !== id);
          p.overlays = (p.overlays || []).filter((o) => o.mediaId !== id);
          fs.writeFileSync(pFile, JSON.stringify(p, null, 2), 'utf8');
        }
      }
      return sendJSON(res, 200, { ok: true });
    }

    // Save generated cover/thumbnail PNG (without stickman) directly into project folder
    const coverMatch = urlPath.match(/^\/api\/projects\/([^/]+)\/cover$/);
    if (coverMatch && req.method === 'POST') {
      const slug = sanitizeSlug(coverMatch[1]);
      const pDir = getProjectDir(slug);
      if (!pDir) return sendJSON(res, 400, { ok: false, error: 'Invalid slug' });
      fs.mkdirSync(pDir, { recursive: true });
      const data = await readBodyBuffer(req, 25 * 1024 * 1024);
      const outPath = path.join(pDir, 'cover.png');
      fs.writeFileSync(outPath, data);
      return sendJSON(res, 200, {
        ok: true,
        url: `/projects/${encodeURIComponent(slug)}/cover.png?t=${Date.now()}`,
        filePath: outPath,
        size: data.length,
      });
    }

    // Exact paragraph-by-paragraph montage endpoint
    if (req.method === 'POST' && urlPath === '/api/montage/paragraphs') {
      const body = await readJSON(req);
      const result = mountParagraphs(body);
      return sendJSON(res, 200, result);
    }

    // Projects list
    if (req.method === 'GET' && urlPath === '/api/projects') {
      return sendJSON(res, 200, { ok: true, projects: listProjects() });
    }

    // Save project
    if (req.method === 'POST' && urlPath === '/api/projects') {
      const project = await readJSON(req);
      const slug = sanitizeSlug(project.slug || project.projectName || 'untitled');
      const pDir = getProjectDir(slug);
      if (!pDir) return sendJSON(res, 400, { ok: false, error: 'Invalid slug' });
      fs.mkdirSync(pDir, { recursive: true });
      const normalized = {
        ...project,
        slug,
        projectName: String(project.projectName || slug).slice(0, 120),
        scenes: Array.isArray(project.scenes)
          ? project.scenes.map((s, i) => normalizeScene(s, i, project.defaultStickman || '1'))
          : [],
        updatedAt: new Date().toISOString(),
      };
      fs.writeFileSync(path.join(pDir, 'project.json'), JSON.stringify(normalized, null, 2), 'utf8');
      const outMp4 = path.join(pDir, 'output.mp4');
      normalized.hasExport = fs.existsSync(outMp4);
      normalized.exportUrl = normalized.hasExport ? `/projects/${encodeURIComponent(slug)}/output.mp4` : null;
      return sendJSON(res, 200, { ok: true, project: normalized });
    }

    // Project voiceover upload / delete
    const voMatch = urlPath.match(/^\/api\/projects\/([^/]+)\/voiceover$/);
    if (voMatch && req.method === 'POST') {
      const slug = sanitizeSlug(voMatch[1]);
      const pDir = getProjectDir(slug);
      if (!pDir) return sendJSON(res, 400, { ok: false, error: 'Invalid slug' });
      fs.mkdirSync(pDir, { recursive: true });
      const origName = parsedUrl.searchParams.get('filename') || 'voiceover.mp3';
      const ext = path.extname(origName).toLowerCase();
      if (!['.mp3', '.wav', '.ogg', '.m4a', '.webm'].includes(ext)) {
        return sendJSON(res, 400, { ok: false, error: 'Поддерживаются только mp3, wav, ogg, m4a, webm' });
      }
      // Remove previous voiceovers
      for (const f of fs.readdirSync(pDir)) {
        if (/^voiceover\.(mp3|wav|ogg|m4a|webm)$/i.test(f)) {
          fs.unlinkSync(path.join(pDir, f));
        }
      }
      const data = await readBodyBuffer(req, 80 * 1024 * 1024);
      const outName = `voiceover${ext}`;
      fs.writeFileSync(path.join(pDir, outName), data);
      const pFile = path.join(pDir, 'project.json');
      if (fs.existsSync(pFile)) {
        const p = JSON.parse(fs.readFileSync(pFile, 'utf8'));
        p.voiceoverFile = outName;
        p.updatedAt = new Date().toISOString();
        fs.writeFileSync(pFile, JSON.stringify(p, null, 2), 'utf8');
      }
      return sendJSON(res, 200, {
        ok: true,
        voiceoverFile: outName,
        url: `/projects/${encodeURIComponent(slug)}/${outName}`,
        size: data.length,
      });
    }
    if (voMatch && req.method === 'DELETE') {
      const slug = sanitizeSlug(voMatch[1]);
      const pDir = getProjectDir(slug);
      if (pDir && fs.existsSync(pDir)) {
        for (const f of fs.readdirSync(pDir)) {
          if (/^voiceover\.(mp3|wav|ogg|m4a|webm)$/i.test(f)) {
            fs.unlinkSync(path.join(pDir, f));
          }
        }
        const pFile = path.join(pDir, 'project.json');
        if (fs.existsSync(pFile)) {
          const p = JSON.parse(fs.readFileSync(pFile, 'utf8'));
          p.voiceoverFile = null;
          fs.writeFileSync(pFile, JSON.stringify(p, null, 2), 'utf8');
        }
      }
      return sendJSON(res, 200, { ok: true });
    }

    // Duplicate project
    const dupMatch = urlPath.match(/^\/api\/projects\/([^/]+)\/duplicate$/);
    if (dupMatch && req.method === 'POST') {
      const srcSlug = sanitizeSlug(dupMatch[1]);
      const srcDir = getProjectDir(srcSlug);
      if (!srcDir || !fs.existsSync(path.join(srcDir, 'project.json'))) {
        return sendJSON(res, 404, { ok: false, error: 'Project not found' });
      }
      const newSlug = sanitizeSlug(`${srcSlug}-copy-${Date.now().toString(36).slice(-3)}`);
      const dstDir = getProjectDir(newSlug);
      fs.mkdirSync(dstDir, { recursive: true });
      const data = JSON.parse(fs.readFileSync(path.join(srcDir, 'project.json'), 'utf8'));
      data.slug = newSlug;
      data.projectName = `${data.projectName || srcSlug} (копия)`;
      data.updatedAt = new Date().toISOString();
      if (data.voiceoverFile && fs.existsSync(path.join(srcDir, data.voiceoverFile))) {
        fs.copyFileSync(path.join(srcDir, data.voiceoverFile), path.join(dstDir, data.voiceoverFile));
      }
      fs.writeFileSync(path.join(dstDir, 'project.json'), JSON.stringify(data, null, 2), 'utf8');
      return sendJSON(res, 200, { ok: true, project: data });
    }

    // Single project GET / DELETE
    const projMatch = urlPath.match(/^\/api\/projects\/([^/]+)$/);
    if (projMatch && req.method === 'GET') {
      const slug = sanitizeSlug(projMatch[1]);
      const pDir = getProjectDir(slug);
      const pFile = pDir ? path.join(pDir, 'project.json') : null;
      if (!pFile || !fs.existsSync(pFile)) {
        return sendJSON(res, 404, { ok: false, error: 'Project not found' });
      }
      const p = JSON.parse(fs.readFileSync(pFile, 'utf8'));
      const outMp4 = path.join(pDir, 'output.mp4');
      p.hasExport = fs.existsSync(outMp4);
      p.exportUrl = p.hasExport ? `/projects/${encodeURIComponent(slug)}/output.mp4` : null;
      return sendJSON(res, 200, { ok: true, project: p });
    }
    if (projMatch && req.method === 'DELETE') {
      const slug = sanitizeSlug(projMatch[1]);
      const pDir = getProjectDir(slug);
      if (pDir && fs.existsSync(pDir)) {
        fs.rmSync(pDir, { recursive: true, force: true });
      }
      return sendJSON(res, 200, { ok: true });
    }

    // AI Agent
    if (req.method === 'POST' && urlPath === '/api/agent') {
      const body = await readJSON(req);
      const config = loadConfig();
      const result = await runAgent({
        prompt: body.prompt || '',
        currentProject: body.project || { videoType: body.videoType, defaultStickman: body.defaultStickman, scenes: [] },
        history: Array.isArray(body.history) ? body.history : [],
        config,
      });
      return sendJSON(res, 200, result);
    }

    // Preview generated SFX / ambient WAV
    if (req.method === 'POST' && urlPath === '/api/audio/preview') {
      const body = await readJSON(req);
      const wav = generateProjectAudioWav(body.project || body, {
        musicStyle: body.musicStyle,
        sfxVolume: body.sfxVolume,
      });
      res.writeHead(200, {
        'Content-Type': 'audio/wav',
        'Content-Length': wav.length,
        'Cache-Control': 'no-store',
      });
      res.end(wav);
      return;
    }

    // Open project folder in Explorer
    if (req.method === 'POST' && urlPath === '/api/open-folder') {
      const body = await readJSON(req);
      const target = body.slug ? getProjectDir(body.slug) : PROJECTS_DIR;
      if (!target) return sendJSON(res, 400, { ok: false, error: 'Invalid path' });
      fs.mkdirSync(target, { recursive: true });
      execFile('explorer.exe', [target], () => {});
      return sendJSON(res, 200, { ok: true, path: target });
    }

    // Deterministic FFmpeg MP4 Export
    if (req.method === 'POST' && urlPath === '/api/export/start') {
      if (!ffmpegInfo.available) {
        return sendJSON(res, 400, { ok: false, error: 'FFmpeg не найден на этом компьютере. Используйте экспорт WebM.' });
      }
      const body = await readJSON(req);
      const slug = sanitizeSlug(body.slug || 'untitled');
      const pDir = getProjectDir(slug);
      if (!pDir) return sendJSON(res, 400, { ok: false, error: 'Invalid slug' });
      fs.mkdirSync(pDir, { recursive: true });

      const sessionId = crypto.randomBytes(8).toString('hex');
      const tempDir = path.join(pDir, `.render-${sessionId}`);
      fs.mkdirSync(tempDir, { recursive: true });

      renderSessions.set(sessionId, {
        slug,
        pDir,
        tempDir,
        fps: Math.max(15, Math.min(60, Number(body.fps) || 30)),
        width: Number(body.width) || 1080,
        height: Number(body.height) || 1920,
        project: body.project || null,
        includeAudio: body.includeAudio !== false,
        frameCount: 0,
        createdAt: Date.now(),
      });
      return sendJSON(res, 200, { ok: true, sessionId });
    }

    if (req.method === 'POST' && urlPath === '/api/export/frame') {
      const sessionId = String(req.headers['x-session-id'] || '');
      const frameIdx = parseInt(String(req.headers['x-frame-index'] || '0'), 10);
      const sess = renderSessions.get(sessionId);
      if (!sess) return sendJSON(res, 404, { ok: false, error: 'Render session not found' });
      const buf = await readBodyBuffer(req, 20 * 1024 * 1024);
      const fname = `frame_${String(frameIdx).padStart(6, '0')}.jpg`;
      fs.writeFileSync(path.join(sess.tempDir, fname), buf);
      sess.frameCount = Math.max(sess.frameCount, frameIdx + 1);
      return sendJSON(res, 200, { ok: true, frameIndex: frameIdx });
    }

    if (req.method === 'POST' && urlPath === '/api/export/finish') {
      const body = await readJSON(req);
      const sessionId = String(body.sessionId || '');
      const sess = renderSessions.get(sessionId);
      if (!sess) return sendJSON(res, 404, { ok: false, error: 'Render session not found' });
      try {
        const outMp4 = path.join(sess.pDir, 'output.mp4');
        const durationSec = sess.frameCount / sess.fps;
        const proj = body.project || sess.project || {};
        const includeAudio = body.includeAudio !== false && sess.includeAudio;
        const framePattern = path.join(sess.tempDir, 'frame_%06d.jpg');

        const args = ['-y', '-framerate', String(sess.fps), '-i', framePattern];

        let hasAudioTrack = false;
        let sfxPath = null;
        const voFile =
          proj.voiceoverFile && fs.existsSync(path.join(sess.pDir, path.basename(proj.voiceoverFile)))
            ? path.join(sess.pDir, path.basename(proj.voiceoverFile))
            : null;

        if (includeAudio && (proj.soundEnabled !== false || voFile)) {
          const musicStyle = proj.soundEnabled === false ? 'none' : proj.musicStyle || 'ambient';
          const sfxVol = proj.soundEnabled === false ? 0 : Number(proj.sfxVolume ?? 0.65);
          if (musicStyle !== 'none' || sfxVol > 0) {
            const wavBuf = generateProjectAudioWav(proj, { musicStyle, sfxVolume: sfxVol });
            sfxPath = path.join(sess.tempDir, 'sfx.wav');
            fs.writeFileSync(sfxPath, wavBuf);
          }
        }

        if (voFile && sfxPath) {
          args.push('-i', voFile, '-i', sfxPath);
          const voVol = Number(proj.voiceoverVolume ?? 1.0);
          args.push(
            '-filter_complex',
            `[1:a]volume=${voVol.toFixed(2)}[vo];[2:a]volume=0.55[sfx];[vo][sfx]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.95[aout]`,
            '-map', '0:v:0',
            '-map', '[aout]'
          );
          hasAudioTrack = true;
        } else if (voFile) {
          args.push('-i', voFile, '-map', '0:v:0', '-map', '1:a:0');
          hasAudioTrack = true;
        } else if (sfxPath) {
          args.push('-i', sfxPath, '-map', '0:v:0', '-map', '1:a:0');
          hasAudioTrack = true;
        }

        args.push(
          '-c:v', 'libx264',
          '-pix_fmt', 'yuv420p',
          '-preset', 'medium',
          '-crf', '18',
          '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p',
          '-color_range', 'tv',
          '-movflags', '+faststart'
        );
        if (hasAudioTrack) {
          args.push('-c:a', 'aac', '-b:a', '192k', '-shortest');
        } else {
          args.push('-an');
        }
        args.push('-t', durationSec.toFixed(3), outMp4);

        await runFfmpeg(args);
        const stat = fs.statSync(outMp4);
        const slug = sess.slug;
        cleanupSession(sessionId);

        return sendJSON(res, 200, {
          ok: true,
          url: `/projects/${encodeURIComponent(slug)}/output.mp4?t=${Date.now()}`,
          filePath: outMp4,
          sizeBytes: stat.size,
          duration: durationSec,
          frames: sess.frameCount,
          hasAudio: hasAudioTrack,
        });
      } catch (err) {
        cleanupSession(sessionId);
        return sendJSON(res, 500, { ok: false, error: err.message });
      }
    }

    if (req.method === 'POST' && urlPath === '/api/export/cancel') {
      const body = await readJSON(req);
      cleanupSession(String(body.sessionId || ''));
      return sendJSON(res, 200, { ok: true });
    }

    // Static assets: styles, stickmens, saved project outputs
    if (urlPath.startsWith('/styles/')) {
      const file = safeResolve(STYLES_DIR, path.basename(urlPath));
      return serveFile(req, res, file);
    }

    if (urlPath.startsWith('/stickmens/custom/')) {
      const rel = urlPath.slice('/stickmens/custom/'.length);
      const file = safeResolve(CUSTOM_STICKMENS_DIR, rel);
      return serveFile(req, res, file);
    }

    if (urlPath.startsWith('/stickmens/')) {
      const file = safeResolve(STICKMENS_DIR, path.basename(urlPath));
      return serveFile(req, res, file);
    }

    if (urlPath.startsWith('/assets/')) {
      const file = safeResolve(GLOBAL_ASSETS_DIR, path.basename(urlPath));
      return serveFile(req, res, file);
    }

    if (urlPath.startsWith('/projects/')) {
      const rel = urlPath.slice('/projects/'.length);
      const file = safeResolve(PROJECTS_DIR, rel);
      return serveFile(req, res, file);
    }

    // Public frontend
    const safePath = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
    const fullPath = safeResolve(PUBLIC_DIR, safePath);
    return serveFile(req, res, fullPath);
  } catch (err) {
    console.error('Server error:', err);
    if (!res.headersSent) {
      sendJSON(res, 500, { ok: false, error: err.message || 'Internal error' });
    }
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Motion Studio running at http://127.0.0.1:${PORT}`);
});
