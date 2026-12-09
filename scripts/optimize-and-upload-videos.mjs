#!/usr/bin/env node
/**
 * Transcodes local videos into slow-network-ready Adaptive HLS (360p + 720p) + faststart MP4 + WebP poster,
 * then syncs them to /www/wwwroot/dlf-media/videos/ on the server.
 *
 * Usage:
 *   node scripts/optimize-and-upload-videos.mjs [--skip-upload]
 */

import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ROOT = path.resolve(__dirname, '..')

const FFMPEG = process.env.FFMPEG_BIN || '/opt/homebrew/bin/ffmpeg'
const FFPROBE = process.env.FFPROBE_BIN || '/opt/homebrew/bin/ffprobe'
const CWEBP = process.env.CWEBP_BIN || '/opt/homebrew/bin/cwebp'

const SERVER_IP = '148.135.136.129'
const SERVER_USER = 'root'
const REMOTE_VIDEOS_DIR = '/www/wwwroot/dlf-media/videos'
const STAGING_DIR = '/tmp/dlf-media-staging/videos'

const skipUpload = process.argv.includes('--skip-upload')

export const VIDEO_MANIFEST = [
  { source: 'public/1786617107481119.mov', slug: 'master-hero', muteAudio: false },
  { source: 'public/School_dlws.mp4', slug: 'school-dlws', muteAudio: false },
  { source: 'public/parent-video.mp4', slug: 'parent-video', muteAudio: false },
  { source: 'public/Cambridge Day.mp4', slug: 'cambridge-day', muteAudio: false },
  { source: 'public/FIM.mp4', slug: 'fim', muteAudio: false },
  { source: 'public/Fireless Cooking.mp4', slug: 'fireless-cooking', muteAudio: false },
  { source: 'public/Margdarshak.mp4', slug: 'margdarshak', muteAudio: false },
  { source: 'public/mothers_day.mp4', slug: 'mothers-day', muteAudio: false },
  { source: 'public/pedagogy/primary-years/Junior DIML.mp4', slug: 'pedagogy-junior-diml', muteAudio: false },
  { source: 'public/pedagogy/primary-years/Sneh Bhoj.mp4', slug: 'pedagogy-sneh-bhoj', muteAudio: false },
  { source: 'public/pedagogy/middle-years/Class X Results.mp4', slug: 'pedagogy-class-x-results', muteAudio: false },
  { source: 'public/pedagogy/middle-years/Martyr’s Day.mp4', slug: 'pedagogy-martyrs-day', muteAudio: false },
  { source: 'public/pedagogy/middle-years/Russian Delegation.mp4', slug: 'pedagogy-russian-delegation', muteAudio: false },
  { source: 'public/pedagogy/senior-years/Senior DIML.mp4', slug: 'pedagogy-senior-diml', muteAudio: false },
  { source: 'public/pedagogy/senior-years/Voices of Achievement.mp4', slug: 'pedagogy-voices-of-achievement', muteAudio: false },
]

function hasAudioStream(inputPath) {
  try {
    const out = execFileSync(FFPROBE, [
      '-v', 'error',
      '-select_streams', 'a',
      '-show_entries', 'stream=codec_type',
      '-of', 'csv=p=0',
      inputPath,
    ], { encoding: 'utf8' })
    return out.trim().length > 0
  } catch {
    return false
  }
}

function getDuration(inputPath) {
  try {
    const out = execFileSync(FFPROBE, [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1',
      inputPath,
    ], { encoding: 'utf8' })
    const val = parseFloat(out.trim())
    return Number.isFinite(val) ? val : 0
  } catch {
    return 0
  }
}

function encodePoster(inputPath, outWebp) {
  const duration = getDuration(inputPath)
  const seekSec = duration > 3 ? '1.5' : '0.2'
  const tmpPng = `${outWebp}.tmp.png`
  execFileSync(FFMPEG, [
    '-y',
    '-ss', seekSec,
    '-i', inputPath,
    '-vframes', '1',
    '-vf', "scale='if(gt(iw,ih),min(1280,iw),-2)':'if(gt(iw,ih),-2,min(1280,ih))'",
    tmpPng,
  ], { stdio: 'pipe' })
  execFileSync(CWEBP, ['-q', '82', '-m', '6', '-quiet', tmpPng, '-o', outWebp], { stdio: 'pipe' })
  if (fs.existsSync(tmpPng)) fs.unlinkSync(tmpPng)
}

function encodeVariantHls({ inputPath, outDir, maxEdge, crf, maxrate, bufsize, withAudio, audioBitrate }) {
  fs.mkdirSync(outDir, { recursive: true })
  const args = [
    '-y',
    '-i', inputPath,
    '-vf', `scale='if(gt(iw,ih),min(${maxEdge},iw),-2)':'if(gt(iw,ih),-2,min(${maxEdge},ih))',format=yuv420p`,
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-profile:v', 'main',
    '-crf', String(crf),
    '-maxrate', maxrate,
    '-bufsize', bufsize,
    '-g', '48',
    '-keyint_min', '48',
    '-sc_threshold', '0',
  ]

  if (withAudio) {
    args.push('-c:a', 'aac', '-b:a', audioBitrate, '-ac', '2', '-ar', '44100')
  } else {
    args.push('-an')
  }

  args.push(
    '-hls_time', '4',
    '-hls_playlist_type', 'vod',
    '-hls_flags', 'independent_segments',
    '-hls_segment_filename', path.join(outDir, 'seg_%03d.ts'),
    path.join(outDir, 'prog.m3u8')
  )

  execFileSync(FFMPEG, args, { stdio: 'pipe' })
}

function encodeFaststartMp4({ inputPath, outMp4, withAudio }) {
  const args = [
    '-y',
    '-i', inputPath,
    '-vf', "scale='if(gt(iw,ih),min(1280,iw),-2)':'if(gt(iw,ih),-2,min(1280,ih))',format=yuv420p",
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-profile:v', 'main',
    '-crf', '26',
    '-maxrate', '1600k',
    '-bufsize', '3200k',
    '-movflags', '+faststart',
  ]
  if (withAudio) {
    args.push('-c:a', 'aac', '-b:a', '96k', '-ac', '2', '-ar', '44100')
  } else {
    args.push('-an')
  }
  args.push(outMp4)
  execFileSync(FFMPEG, args, { stdio: 'pipe' })
}

function getDirBytes(dir) {
  let total = 0
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name)
    if (entry.isDirectory()) total += getDirBytes(p)
    else if (entry.isFile()) total += fs.statSync(p).size
  }
  return total
}

function findSshKey() {
  const home = process.env.HOME || ''
  for (const candidate of ['.ssh/id_rsa', '.ssh/id_ed25519', '.ssh/aaPanel.pem']) {
    const p = path.join(home, candidate)
    if (fs.existsSync(p)) return p
  }
  return ''
}

function main() {
  fs.mkdirSync(STAGING_DIR, { recursive: true })

  let totalSourceBytes = 0
  let totalEncodedBytes = 0

  for (const item of VIDEO_MANIFEST) {
    const absInput = path.join(ROOT, item.source)
    if (!fs.existsSync(absInput)) {
      console.warn(`[WARN] Source video missing, skipping: ${item.source}`)
      continue
    }

    const srcBytes = fs.statSync(absInput).size
    totalSourceBytes += srcBytes

    const slugDir = path.join(STAGING_DIR, item.slug)
    const masterPlaylist = path.join(slugDir, 'master.m3u8')
    const mp4File = path.join(slugDir, 'video.mp4')
    const posterFile = path.join(slugDir, 'poster.webp')

    if (fs.existsSync(masterPlaylist) && fs.existsSync(mp4File) && fs.existsSync(posterFile)) {
      const encodedBytes = getDirBytes(slugDir)
      totalEncodedBytes += encodedBytes
      console.log(`[CACHED] ${item.slug} (${(encodedBytes / 1024 / 1024).toFixed(2)} MB)`)
      continue
    }

    fs.mkdirSync(slugDir, { recursive: true })
    const withAudio = !item.muteAudio && hasAudioStream(absInput)

    console.log(`[ENCODE] ${item.slug} <- ${item.source} (${(srcBytes / 1024 / 1024).toFixed(1)} MB)`)
    encodePoster(absInput, posterFile)
    encodeVariantHls({
      inputPath: absInput,
      outDir: path.join(slugDir, 'v0'),
      maxEdge: 640,
      crf: 28,
      maxrate: '450k',
      bufsize: '900k',
      withAudio,
      audioBitrate: '64k',
    })
    encodeVariantHls({
      inputPath: absInput,
      outDir: path.join(slugDir, 'v1'),
      maxEdge: 1280,
      crf: 25,
      maxrate: '1500k',
      bufsize: '3000k',
      withAudio,
      audioBitrate: '96k',
    })
    encodeFaststartMp4({ inputPath: absInput, outMp4: mp4File, withAudio })

    const masterContent = [
      '#EXTM3U',
      '#EXT-X-VERSION:3',
      '#EXT-X-STREAM-INF:BANDWIDTH=550000,NAME="360p"',
      'v0/prog.m3u8',
      '#EXT-X-STREAM-INF:BANDWIDTH=1700000,NAME="720p"',
      'v1/prog.m3u8',
      '',
    ].join('\n')
    fs.writeFileSync(masterPlaylist, masterContent, 'utf8')

    const encodedBytes = getDirBytes(slugDir)
    totalEncodedBytes += encodedBytes
    console.log(`[OK] ${item.slug}: ${(srcBytes / 1024 / 1024).toFixed(1)} MB -> ${(encodedBytes / 1024 / 1024).toFixed(2)} MB`)
  }

  console.log('--- ENCODING SUMMARY ---')
  console.log(
    `[DONE] Total encoded: ${(totalSourceBytes / 1024 / 1024).toFixed(1)} MB -> ${(totalEncodedBytes / 1024 / 1024).toFixed(1)} MB`
  )

  if (skipUpload) {
    console.log('[INFO] --skip-upload passed; skipping remote sync.')
    return
  }

  const keyPath = findSshKey()
  const sshCmd = `ssh -o BatchMode=yes -o StrictHostKeyChecking=no -o ServerAliveInterval=15 -o ServerAliveCountMax=10 -o IPQoS=throughput${keyPath ? ` -i ${keyPath}` : ''}`

  console.log(`[UPLOAD] Syncing ${STAGING_DIR}/ to ${SERVER_USER}@${SERVER_IP}:${REMOTE_VIDEOS_DIR}/...`)
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      execFileSync(
        'rsync',
        ['-a', '--partial', '--stats', '-e', sshCmd, `${STAGING_DIR}/`, `${SERVER_USER}@${SERVER_IP}:${REMOTE_VIDEOS_DIR}/`],
        { stdio: 'inherit' }
      )
      break
    } catch (err) {
      if (attempt === 5) throw err
      console.warn(`[WARN] Upload interrupted (attempt ${attempt}/5), resuming...`)
    }
  }

  execFileSync(
    'ssh',
    [
      '-o', 'BatchMode=yes',
      '-o', 'StrictHostKeyChecking=no',
      ...(keyPath ? ['-i', keyPath] : []),
      `${SERVER_USER}@${SERVER_IP}`,
      `chown -R www:www '${REMOTE_VIDEOS_DIR}' && chmod -R 755 '${REMOTE_VIDEOS_DIR}'`,
    ],
    { stdio: 'inherit' }
  )

  console.log('[DONE] All optimized videos & HLS streams uploaded to /www/wwwroot/dlf-media/videos/')
}

main()
