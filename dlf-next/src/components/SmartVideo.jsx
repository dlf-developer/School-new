'use client'

import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import Hls from 'hls.js'

/**
 * SmartVideo — Adaptive HLS (.m3u8) + Progressive MP4 Video Player
 * Supports slow networks with low-latency ABR startup and automatic WebP posters.
 */
const SmartVideo = forwardRef(function SmartVideo(
  {
    src,
    poster,
    autoPlay = false,
    loop = false,
    muted = false,
    controls = false,
    playsInline = true,
    preload = 'metadata',
    className = '',
    style,
    ...rest
  },
  forwardedRef
) {
  const internalRef = useRef(null)
  useImperativeHandle(forwardedRef, () => internalRef.current)

  const resolvedPoster =
    poster ||
    (typeof src === 'string' && src.endsWith('/master.m3u8')
      ? src.replace(/\/master\.m3u8$/, '/poster.webp')
      : undefined)

  const fallbackMp4 =
    typeof src === 'string' && src.endsWith('/master.m3u8')
      ? src.replace(/\/master\.m3u8$/, '/video.mp4')
      : null

  useEffect(() => {
    const video = internalRef.current
    if (!video || !src) return

    let hls = null
    const isHls = typeof src === 'string' && /\.m3u8(\?.*)?$/i.test(src)

    const tryAutoPlay = () => {
      if (autoPlay) {
        const playPromise = video.play()
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {})
        }
      }
    }

    if (isHls) {
      if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = src
        video.addEventListener('loadedmetadata', tryAutoPlay, { once: true })
      } else if (Hls.isSupported()) {
        hls = new Hls({
          enableWorker: true,
          lowLatencyMode: false,
          startLevel: 0,
          abrEwmaDefaultEstimate: 450000,
          maxBufferLength: 15,
          maxMaxBufferLength: 30,
        })
        hls.loadSource(src)
        hls.attachMedia(video)
        hls.on(Hls.Events.MANIFEST_PARSED, tryAutoPlay)
        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (data.fatal && fallbackMp4) {
            hls.destroy()
            hls = null
            video.src = fallbackMp4
            tryAutoPlay()
          }
        })
      } else if (fallbackMp4) {
        video.src = fallbackMp4
        tryAutoPlay()
      }
    } else {
      video.src = src
      tryAutoPlay()
    }

    return () => {
      if (hls) {
        hls.destroy()
      }
    }
  }, [src, autoPlay, fallbackMp4])

  return (
    <video
      ref={internalRef}
      poster={resolvedPoster}
      autoPlay={autoPlay}
      loop={loop}
      muted={muted}
      controls={controls}
      playsInline={playsInline}
      preload={preload}
      className={className}
      style={style}
      {...rest}
    />
  )
})

export default SmartVideo
