import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { execFile, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let val = trimmed.slice(eqIndex + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.join(__dirname, '.env'));

const DIST_DIR = path.join(__dirname, 'dist');
const PORT = Number(process.env.PORT || 3013);
const HOST = process.env.HOST || '127.0.0.1';
const MEDIA_ROOT = process.env.MEDIA_ROOT || '/www/wwwroot/dlf-media';
const MEDIA_VIDEOS_DIR = path.join(MEDIA_ROOT, 'videos');
const MEDIA_IMAGES_DIR = path.join(MEDIA_ROOT, 'images');
const MEDIA_DOCS_DIR = path.join(MEDIA_ROOT, 'documents');
const MEDIA_UPLOADS_DIR = path.join(MEDIA_ROOT, 'uploads');
const MEDIA_TMP_DIR = path.join(MEDIA_ROOT, 'tmp');
const MEDIA_UPLOAD_TOKEN = process.env.MEDIA_UPLOAD_TOKEN || '';
const MEDIA_ADMIN_PASSWORD = process.env.MEDIA_ADMIN_PASSWORD || '';
const MAX_UPLOAD_BYTES = 512 * 1024 * 1024;
const VIDEO_EXTS = new Set(['.mp4', '.mov', '.m4v', '.webm', '.mkv']);
const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif']);
const DOC_EXTS = new Set(['.pdf']);

const transcodeJobs = new Map();

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
};

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk.toString('utf8');
      if (Buffer.byteLength(raw) > maxBytes) {
        reject(new Error('Request body too large'));
      }
    });
    req.on('error', reject);
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
  });
}

function sendFile(req, res, filePath) {
  const stat = fs.statSync(filePath);
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const relPath = path.relative(DIST_DIR, filePath);

  const headers = {
    'Content-Type': contentType,
    'Accept-Ranges': 'bytes',
  };

  if (relPath.startsWith('assets' + path.sep)) {
    headers['Cache-Control'] = 'public, max-age=2592000, immutable';
  } else if (ext === '.html') {
    headers['Cache-Control'] = 'no-cache';
  } else {
    headers['Cache-Control'] = 'public, max-age=604800';
  }

  const range = req.headers.range;
  if (range) {
    const match = /bytes=(\d+)-(\d*)/.exec(range);
    if (match) {
      const start = parseInt(match[1], 10);
      const end = match[2] ? Math.min(parseInt(match[2], 10), stat.size - 1) : stat.size - 1;
      if (start >= stat.size || end < start) {
        res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` });
        res.end();
        return;
      }
      headers['Content-Range'] = `bytes ${start}-${end}/${stat.size}`;
      headers['Content-Length'] = end - start + 1;
      res.writeHead(206, headers);
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      fs.createReadStream(filePath, { start, end }).pipe(res);
      return;
    }
  }

  headers['Content-Length'] = stat.size;
  res.writeHead(200, headers);
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(filePath).pipe(res);
}

function sanitizeSlug(raw) {
  return String(raw || '')
    .toLowerCase()
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function timingMatch(expected, candidate) {
  if (!expected || !candidate) return false;
  const expectedBuf = Buffer.from(String(expected));
  const actualBuf = Buffer.from(String(candidate));
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

function verifyAdminToken(req) {
  if (!MEDIA_UPLOAD_TOKEN) return false;
  const headerToken = req.headers['x-admin-token'];
  const authHeader = req.headers.authorization || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const candidate = String(headerToken || bearerToken || '');
  return timingMatch(MEDIA_UPLOAD_TOKEN, candidate);
}

function getDirSize(dirPath) {
  let total = 0;
  if (!fs.existsSync(dirPath)) return 0;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) total += getDirSize(full);
    else if (entry.isFile()) total += fs.statSync(full).size;
  }
  return total;
}

function listVideos() {
  if (!fs.existsSync(MEDIA_VIDEOS_DIR)) return [];
  const entries = fs.readdirSync(MEDIA_VIDEOS_DIR, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const slug = entry.name;
    const dir = path.join(MEDIA_VIDEOS_DIR, slug);
    const hasHls = fs.existsSync(path.join(dir, 'master.m3u8'));
    const hasMp4 = fs.existsSync(path.join(dir, 'video.mp4'));
    const hasPoster = fs.existsSync(path.join(dir, 'poster.webp'));
    const stat = fs.statSync(dir);
    const sizeBytes = getDirSize(dir);
    results.push({
      id: `video:${slug}`,
      type: 'video',
      name: slug,
      slug,
      path: `videos/${slug}`,
      url: hasHls ? `/media/videos/${slug}/master.m3u8` : `/media/videos/${slug}/video.mp4`,
      hlsUrl: hasHls ? `/media/videos/${slug}/master.m3u8` : null,
      mp4Url: hasMp4 ? `/media/videos/${slug}/video.mp4` : null,
      posterUrl: hasPoster ? `/media/videos/${slug}/poster.webp` : null,
      hasHls,
      hasMp4,
      hasPoster,
      sizeBytes,
      sizeMB: Number((sizeBytes / (1024 * 1024)).toFixed(2)),
      updatedAt: stat.mtime.toISOString(),
    });
  }
  return results.sort((a, b) => a.slug.localeCompare(b.slug));
}

function listFilesInMediaRoot() {
  const images = [];
  const documents = [];
  const skipTopLevel = new Set(['videos', 'uploads', 'tmp']);

  function walk(currentDir, depth = 0) {
    if (!fs.existsSync(currentDir)) return;
    for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
      if (depth === 0 && skipTopLevel.has(entry.name)) continue;
      const full = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        walk(full, depth + 1);
      } else if (entry.isFile()) {
        const rel = path.relative(MEDIA_ROOT, full).replace(/\\/g, '/');
        const ext = path.extname(entry.name).toLowerCase();
        const stat = fs.statSync(full);
        const item = {
          id: `${ext === '.pdf' ? 'document' : 'image'}:${rel}`,
          name: path.basename(entry.name, ext),
          slug: sanitizeSlug(path.basename(entry.name, ext)) || entry.name,
          path: rel,
          url: `/media/${encodeURI(rel)}`,
          rawUrl: `/media/${rel}`,
          sizeBytes: stat.size,
          sizeMB: Number((stat.size / (1024 * 1024)).toFixed(3)),
          updatedAt: stat.mtime.toISOString(),
        };
        if (ext === '.pdf') {
          documents.push({ ...item, type: 'document' });
        } else if (IMAGE_EXTS.has(ext) || ext === '.svg') {
          images.push({ ...item, type: 'image' });
        }
      }
    }
  }

  walk(MEDIA_ROOT, 0);
  images.sort((a, b) => a.path.localeCompare(b.path));
  documents.sort((a, b) => a.path.localeCompare(b.path));
  return { images, documents };
}

function runProcess(bin, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
      if (stderr.length > 8000) stderr = stderr.slice(-8000);
    });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${bin} exited with ${code}: ${stderr.slice(-600)}`));
    });
  });
}

async function probeVideo(inputPath) {
  const { stdout } = await execFileAsync('ffprobe', [
    '-v', 'error',
    '-print_format', 'json',
    '-show_streams',
    '-show_format',
    inputPath,
  ]);
  const info = JSON.parse(stdout);
  const videoStream = (info.streams || []).find((s) => s.codec_type === 'video') || {};
  const audioStream = (info.streams || []).find((s) => s.codec_type === 'audio') || null;
  return {
    width: Number(videoStream.width) || 1280,
    height: Number(videoStream.height) || 720,
    hasAudio: Boolean(audioStream),
  };
}

async function transcodeVideoToMediaVault(inputPath, slug) {
  const jobTmpDir = path.join(MEDIA_TMP_DIR, `${slug}-${Date.now()}`);
  const v0Dir = path.join(jobTmpDir, 'v0');
  const v1Dir = path.join(jobTmpDir, 'v1');
  fs.mkdirSync(v0Dir, { recursive: true });

  try {
    const meta = await probeVideo(inputPath);
    const include720p = meta.height >= 540;

    await runProcess('ffmpeg', [
      '-y', '-ss', '00:00:01', '-i', inputPath,
      '-frames:v', '1',
      '-vf', "scale='min(1280,iw)':-2",
      '-c:v', 'libwebp', '-quality', '82',
      path.join(jobTmpDir, 'poster.webp'),
    ]);

    const mp4Args = [
      '-y', '-i', inputPath,
      '-vf', "scale='min(1280,iw)':'min(720,ih)':force_original_aspect_ratio=decrease,scale=trunc(iw/2)*2:trunc(ih/2)*2",
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '24',
      '-pix_fmt', 'yuv420p', '-profile:v', 'main', '-movflags', '+faststart',
    ];
    if (meta.hasAudio) {
      mp4Args.push('-c:a', 'aac', '-b:a', '96k', '-ac', '2');
    } else {
      mp4Args.push('-an');
    }
    mp4Args.push(path.join(jobTmpDir, 'video.mp4'));
    await runProcess('ffmpeg', mp4Args);

    const hls360Args = [
      '-y', '-i', inputPath,
      '-vf', "scale=-2:'min(360,ih)',scale=trunc(iw/2)*2:trunc(ih/2)*2",
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '26',
      '-maxrate', '650k', '-bufsize', '1300k',
      '-pix_fmt', 'yuv420p', '-profile:v', 'main',
      '-g', '48', '-keyint_min', '48', '-sc_threshold', '0',
    ];
    if (meta.hasAudio) {
      hls360Args.push('-c:a', 'aac', '-b:a', '64k', '-ac', '2');
    } else {
      hls360Args.push('-an');
    }
    hls360Args.push(
      '-f', 'hls', '-hls_time', '4', '-hls_playlist_type', 'vod',
      '-hls_flags', 'independent_segments',
      '-hls_segment_filename', path.join(v0Dir, 'seg_%03d.ts'),
      path.join(v0Dir, 'prog.m3u8'),
    );
    await runProcess('ffmpeg', hls360Args);

    let masterContent = '#EXTM3U\n#EXT-X-VERSION:3\n';
    masterContent += '#EXT-X-STREAM-INF:BANDWIDTH=750000,RESOLUTION=640x360\nv0/prog.m3u8\n';

    if (include720p) {
      fs.mkdirSync(v1Dir, { recursive: true });
      const hls720Args = [
        '-y', '-i', inputPath,
        '-vf', "scale=-2:'min(720,ih)',scale=trunc(iw/2)*2:trunc(ih/2)*2",
        '-c:v', 'libx264', '-preset', 'medium', '-crf', '23',
        '-maxrate', '1800k', '-bufsize', '3600k',
        '-pix_fmt', 'yuv420p', '-profile:v', 'main',
        '-g', '48', '-keyint_min', '48', '-sc_threshold', '0',
      ];
      if (meta.hasAudio) {
        hls720Args.push('-c:a', 'aac', '-b:a', '96k', '-ac', '2');
      } else {
        hls720Args.push('-an');
      }
      hls720Args.push(
        '-f', 'hls', '-hls_time', '4', '-hls_playlist_type', 'vod',
        '-hls_flags', 'independent_segments',
        '-hls_segment_filename', path.join(v1Dir, 'seg_%03d.ts'),
        path.join(v1Dir, 'prog.m3u8'),
      );
      await runProcess('ffmpeg', hls720Args);
      masterContent += '#EXT-X-STREAM-INF:BANDWIDTH=2000000,RESOLUTION=1280x720\nv1/prog.m3u8\n';
    }

    fs.writeFileSync(path.join(jobTmpDir, 'master.m3u8'), masterContent, 'utf8');

    const finalDir = path.join(MEDIA_VIDEOS_DIR, slug);
    const backupDir = path.join(MEDIA_TMP_DIR, `${slug}-prev-${Date.now()}`);
    fs.mkdirSync(MEDIA_VIDEOS_DIR, { recursive: true });
    if (fs.existsSync(finalDir)) {
      fs.renameSync(finalDir, backupDir);
    }
    try {
      fs.renameSync(jobTmpDir, finalDir);
      if (fs.existsSync(backupDir)) {
        fs.rmSync(backupDir, { recursive: true, force: true });
      }
    } catch (moveErr) {
      if (fs.existsSync(backupDir) && !fs.existsSync(finalDir)) {
        fs.renameSync(backupDir, finalDir);
      }
      throw moveErr;
    }

    const sizeBytes = getDirSize(finalDir);
    return {
      ok: true,
      type: 'video',
      name: slug,
      slug,
      path: `videos/${slug}`,
      url: `/media/videos/${slug}/master.m3u8`,
      hlsUrl: `/media/videos/${slug}/master.m3u8`,
      mp4Url: `/media/videos/${slug}/video.mp4`,
      posterUrl: `/media/videos/${slug}/poster.webp`,
      sizeBytes,
      sizeMB: Number((sizeBytes / (1024 * 1024)).toFixed(2)),
    };
  } finally {
    if (fs.existsSync(jobTmpDir)) {
      fs.rmSync(jobTmpDir, { recursive: true, force: true });
    }
    if (fs.existsSync(inputPath)) {
      fs.rmSync(inputPath, { force: true });
    }
  }
}

async function optimizeImageToMediaVault(inputPath, slug) {
  fs.mkdirSync(MEDIA_IMAGES_DIR, { recursive: true });
  const tmpOut = path.join(MEDIA_TMP_DIR, `${slug}-${Date.now()}.webp`);
  const finalOut = path.join(MEDIA_IMAGES_DIR, `${slug}.webp`);

  try {
    await runProcess('ffmpeg', [
      '-y', '-i', inputPath,
      '-frames:v', '1',
      '-vf', "scale='min(1920,iw)':-2:flags=lanczos",
      '-c:v', 'libwebp', '-quality', '84', '-compression_level', '4',
      tmpOut,
    ]);
    fs.renameSync(tmpOut, finalOut);
    const stat = fs.statSync(finalOut);
    return {
      ok: true,
      type: 'image',
      name: slug,
      slug,
      path: `images/${slug}.webp`,
      url: `/media/images/${slug}.webp`,
      sizeBytes: stat.size,
      sizeMB: Number((stat.size / (1024 * 1024)).toFixed(3)),
    };
  } finally {
    if (fs.existsSync(tmpOut)) fs.rmSync(tmpOut, { force: true });
    if (fs.existsSync(inputPath)) fs.rmSync(inputPath, { force: true });
  }
}

async function storeDocumentToMediaVault(inputPath, slug) {
  fs.mkdirSync(MEDIA_DOCS_DIR, { recursive: true });
  const fd = fs.openSync(inputPath, 'r');
  const header = Buffer.alloc(5);
  try {
    fs.readSync(fd, header, 0, 5, 0);
  } finally {
    fs.closeSync(fd);
  }
  if (header.toString('latin1') !== '%PDF-') {
    fs.rmSync(inputPath, { force: true });
    throw new Error('Uploaded file does not have a valid PDF signature');
  }

  const finalOut = path.join(MEDIA_DOCS_DIR, `${slug}.pdf`);
  fs.renameSync(inputPath, finalOut);
  const stat = fs.statSync(finalOut);
  return {
    ok: true,
    type: 'document',
    name: slug,
    slug,
    path: `documents/${slug}.pdf`,
    url: `/media/documents/${slug}.pdf`,
    sizeBytes: stat.size,
    sizeMB: Number((stat.size / (1024 * 1024)).toFixed(3)),
  };
}

async function handleMediaUpload(req, res, parsedUrl) {
  if (!verifyAdminToken(req)) {
    sendJson(res, 401, { ok: false, error: 'Unauthorized: missing or invalid x-admin-token' });
    return;
  }

  const rawName = parsedUrl.searchParams.get('filename') || req.headers['x-file-name'] || 'upload.mp4';
  const ext = path.extname(rawName).toLowerCase();

  let mediaKind = null;
  if (VIDEO_EXTS.has(ext)) mediaKind = 'video';
  else if (IMAGE_EXTS.has(ext)) mediaKind = 'image';
  else if (DOC_EXTS.has(ext)) mediaKind = 'document';

  if (!mediaKind) {
    sendJson(res, 400, {
      ok: false,
      error: `Unsupported file type: ${ext || 'unknown'}. Allowed: mp4, mov, webm, mkv, jpg, png, webp, avif, pdf.`,
    });
    return;
  }

  const requestedSlug = parsedUrl.searchParams.get('slug') || rawName;
  const slug = sanitizeSlug(requestedSlug) || `${mediaKind}-${Date.now()}`;
  const isAsync = parsedUrl.searchParams.get('async') === '1' || parsedUrl.searchParams.get('async') === 'true';

  fs.mkdirSync(MEDIA_UPLOADS_DIR, { recursive: true });
  fs.mkdirSync(MEDIA_TMP_DIR, { recursive: true });

  const jobId = crypto.randomUUID();
  const uploadPath = path.join(MEDIA_UPLOADS_DIR, `${jobId}-${slug}${ext}`);
  let bytesReceived = 0;
  let aborted = false;

  const writeStream = fs.createWriteStream(uploadPath);

  req.on('close', () => {
    if (!req.complete && !aborted) {
      aborted = true;
      req.unpipe(writeStream);
      writeStream.destroy();
      if (fs.existsSync(uploadPath)) fs.rmSync(uploadPath, { force: true });
    }
  });

  req.on('data', (chunk) => {
    bytesReceived += chunk.length;
    if (bytesReceived > MAX_UPLOAD_BYTES && !aborted) {
      aborted = true;
      req.unpipe(writeStream);
      writeStream.destroy();
      if (fs.existsSync(uploadPath)) fs.rmSync(uploadPath, { force: true });
      sendJson(res, 413, { ok: false, error: 'File exceeds 512MB upload limit' });
    }
  });

  req.on('error', () => {
    aborted = true;
    writeStream.destroy();
    if (fs.existsSync(uploadPath)) fs.rmSync(uploadPath, { force: true });
  });

  writeStream.on('error', (err) => {
    if (!aborted) {
      aborted = true;
      sendJson(res, 500, { ok: false, error: err.message });
    }
  });

  writeStream.on('finish', async () => {
    if (aborted) return;
    if (bytesReceived === 0) {
      if (fs.existsSync(uploadPath)) fs.rmSync(uploadPath, { force: true });
      sendJson(res, 400, { ok: false, error: 'Empty request body' });
      return;
    }

    transcodeJobs.set(jobId, {
      jobId,
      slug,
      type: mediaKind,
      status: 'processing',
      createdAt: new Date().toISOString(),
    });

    const runJob = async () => {
      try {
        let result;
        if (mediaKind === 'video') {
          result = await transcodeVideoToMediaVault(uploadPath, slug);
        } else if (mediaKind === 'image') {
          result = await optimizeImageToMediaVault(uploadPath, slug);
        } else {
          result = await storeDocumentToMediaVault(uploadPath, slug);
        }

        transcodeJobs.set(jobId, {
          jobId,
          status: 'ready',
          completedAt: new Date().toISOString(),
          ...result,
        });
        return result;
      } catch (err) {
        transcodeJobs.set(jobId, {
          jobId,
          slug,
          type: mediaKind,
          status: 'error',
          error: err.message,
          completedAt: new Date().toISOString(),
        });
        throw err;
      }
    };

    if (isAsync) {
      runJob().catch((err) => {
        console.error(`[MEDIA] Async processing failed for ${slug}:`, err.message);
      });
      sendJson(res, 202, {
        ok: true,
        jobId,
        slug,
        type: mediaKind,
        status: 'processing',
        statusUrl: `/api/media/status?job=${jobId}`,
      });
      return;
    }

    try {
      const result = await runJob();
      sendJson(res, 200, result);
    } catch (err) {
      sendJson(res, 500, { ok: false, error: `Processing failed: ${err.message}` });
    }
  });

  req.pipe(writeStream);
}

const server = http.createServer(async (req, res) => {
  let parsedUrl;
  try {
    parsedUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain' });
    res.end('Bad Request');
    return;
  }

  const pathname = decodeURIComponent(parsedUrl.pathname);

  if (pathname === '/api/media/auth' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const secret = String(body.password || body.token || '');
      const valid =
        (MEDIA_ADMIN_PASSWORD && timingMatch(MEDIA_ADMIN_PASSWORD, secret)) ||
        (MEDIA_UPLOAD_TOKEN && timingMatch(MEDIA_UPLOAD_TOKEN, secret));
      if (!valid) {
        sendJson(res, 401, { ok: false, error: 'Invalid credentials' });
        return;
      }
      sendJson(res, 200, { ok: true, token: MEDIA_UPLOAD_TOKEN });
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message });
    }
    return;
  }

  if (pathname === '/api/media/list' && req.method === 'GET') {
    try {
      const videos = listVideos();
      const { images, documents } = listFilesInMediaRoot();
      const items = [...videos, ...images, ...documents];
      sendJson(res, 200, {
        ok: true,
        count: videos.length,
        counts: {
          total: items.length,
          video: videos.length,
          image: images.length,
          document: documents.length,
        },
        items,
        videos,
      });
    } catch (err) {
      sendJson(res, 500, { ok: false, error: err.message });
    }
    return;
  }

  if (pathname === '/api/media/status' && req.method === 'GET') {
    const jobId = parsedUrl.searchParams.get('job') || '';
    const job = transcodeJobs.get(jobId);
    if (!job) {
      sendJson(res, 404, { ok: false, error: 'Job not found' });
      return;
    }
    sendJson(res, 200, { ok: true, ...job });
    return;
  }

  if (pathname === '/api/media/upload' && req.method === 'POST') {
    handleMediaUpload(req, res, parsedUrl);
    return;
  }

  if (pathname === '/api/media/delete' && (req.method === 'DELETE' || req.method === 'POST')) {
    if (!verifyAdminToken(req)) {
      sendJson(res, 401, { ok: false, error: 'Unauthorized: missing or invalid x-admin-token' });
      return;
    }

    const relParam = parsedUrl.searchParams.get('path') || '';
    const slugParam = sanitizeSlug(parsedUrl.searchParams.get('slug') || '');
    const typeParam = parsedUrl.searchParams.get('type') || 'video';

    let targetPath = '';
    if (relParam) {
      const normalized = relParam.replace(/^\/+/, '');
      if (normalized.startsWith('uploads/') || normalized.startsWith('tmp/')) {
        sendJson(res, 403, { ok: false, error: 'Cannot delete internal folder' });
        return;
      }
      targetPath = path.resolve(MEDIA_ROOT, normalized);
    } else if (slugParam) {
      if (typeParam === 'video') {
        targetPath = path.resolve(MEDIA_VIDEOS_DIR, slugParam);
      } else if (typeParam === 'image') {
        targetPath = path.resolve(MEDIA_IMAGES_DIR, `${slugParam}.webp`);
      } else if (typeParam === 'document') {
        targetPath = path.resolve(MEDIA_DOCS_DIR, `${slugParam}.pdf`);
      }
    }

    if (!targetPath || targetPath === MEDIA_ROOT || !targetPath.startsWith(MEDIA_ROOT + path.sep)) {
      sendJson(res, 400, { ok: false, error: 'Missing valid path or slug query parameter' });
      return;
    }

    if (!fs.existsSync(targetPath)) {
      sendJson(res, 404, { ok: false, error: 'Media item not found' });
      return;
    }

    fs.rmSync(targetPath, { recursive: true, force: true });
    sendJson(res, 200, { ok: true, deleted: relParam || slugParam });
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain' });
    res.end('Method Not Allowed');
    return;
  }

  const candidate = path.resolve(DIST_DIR, '.' + pathname);
  if (candidate !== DIST_DIR && !candidate.startsWith(DIST_DIR + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('Forbidden');
    return;
  }

  try {
    if (fs.existsSync(candidate)) {
      const stat = fs.statSync(candidate);
      if (stat.isDirectory()) {
        const dirIndex = path.join(candidate, 'index.html');
        if (fs.existsSync(dirIndex) && fs.statSync(dirIndex).isFile()) {
          sendFile(req, res, dirIndex);
          return;
        }
      } else if (stat.isFile()) {
        sendFile(req, res, candidate);
        return;
      }
    }

    if (pathname.startsWith('/assets/')) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not Found');
      return;
    }

    const indexPath = path.join(DIST_DIR, 'index.html');
    sendFile(req, res, indexPath);
  } catch (err) {
    res.writeHead(500, { 'Content-Type': 'text/plain' });
    res.end('Internal Server Error');
  }
});

server.requestTimeout = 15 * 60 * 1000;

server.listen(PORT, HOST, () => {
  console.log(`[INFO] DLF School server listening on http://${HOST}:${PORT}`);
});
