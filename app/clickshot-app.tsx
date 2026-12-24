'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { Camera, Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Download, Film, ImagePlus, Link2, Menu, RectangleHorizontal, RectangleVertical, RefreshCw, RotateCcw, Share2, Sparkles, Trash2, Upload, Volume2, VolumeX, X } from 'lucide-react'
import { AuthControl } from '../components/auth-control'
import { createClient } from '../lib/supabase/client'
import { deleteSyncedStrip, saveSyncedStrip, syncGallery, type SavedStrip } from '../lib/supabase/gallery'

type Shot = { id: string; src: string }
type View = 'home' | 'studio' | 'templates' | 'gallery' | 'preview' | 'about' | 'share'
type CameraFacingMode = 'user' | 'environment'
type FrameOrientation = 'portrait' | 'landscape'
const templates = ['Classic 35mm Filmstrip', 'Vintage Polaroid Portrait', 'Vintage Polaroid Landscape', 'Bayya Family Xmas', 'Candy Cane Christmas', 'Winter Wonderland', 'New Year 2027', 'Neon Glow', 'Confetti Party', '1 Grid', '2 Grid', '3 Grid', '4 Grid']
const gridTemplateCounts: Record<string, number> = { '1 Grid': 1, '2 Grid': 2, '3 Grid': 3, '4 Grid': 4 }
const gridStyles = [
  { id: 'ivory', name: 'Ivory' },
  { id: 'noir', name: 'Noir' },
  { id: 'gilded', name: 'Gilded' },
  { id: 'rose', name: 'Rose' },
  { id: 'family-xmas', name: 'Bayya Family Xmas' },
  { id: 'candy-cane', name: 'Candy Cane Christmas' },
  { id: 'winter-wonderland', name: 'Winter Wonderland' },
  { id: 'new-year-2027', name: 'New Year 2027' },
] as const
type GridStyle = typeof gridStyles[number]['id']
const gridStylePalette: Record<GridStyle, {
  background: string
  band: string
  ink: string
  mat: string
  border: string
  photoBorder: string
  gap: number
}> = {
  ivory: {
    background: '#172027',
    band: '#d6bd7d',
    ink: '#172027',
    mat: '#f2eadb',
    border: 'rgba(213,190,133,.75)',
    photoBorder: 'rgba(255,255,255,.75)',
    gap: 14,
  },
  noir: {
    background: '#111619',
    band: '#39494d',
    ink: '#f1f0e9',
    mat: '#263338',
    border: '#82979a',
    photoBorder: 'rgba(220,239,237,.65)',
    gap: 16,
  },
  gilded: {
    background: '#241d14',
    band: '#d7bc77',
    ink: '#251d12',
    mat: '#ead7a5',
    border: '#b68c3b',
    photoBorder: 'rgba(255,248,225,.9)',
    gap: 18,
  },
  rose: {
    background: '#302329',
    band: '#d7a7a1',
    ink: '#35252a',
    mat: '#f0ddd5',
    border: '#b7797c',
    photoBorder: 'rgba(255,244,238,.9)',
    gap: 14,
  },
  'family-xmas': {
    background: '#183b32',
    band: '#a63843',
    ink: '#fff2d2',
    mat: '#f5e7c2',
    border: '#a63843',
    photoBorder: 'rgba(245,231,194,.85)',
    gap: 14,
  },
  'candy-cane': {
    background: '#fff5e5',
    band: '#b8323d',
    ink: '#fff7e9',
    mat: '#fff8ea',
    border: '#286148',
    photoBorder: 'rgba(40,97,72,.85)',
    gap: 14,
  },
  'winter-wonderland': {
    background: '#dceaf3',
    band: '#8bb8d3',
    ink: '#173c56',
    mat: '#f5f8f8',
    border: '#8bb8d3',
    photoBorder: 'rgba(255,255,255,.9)',
    gap: 14,
  },
  'new-year-2027': {
    background: '#17223c',
    band: '#d6bd7d',
    ink: '#17223c',
    mat: '#ead7a5',
    border: '#d6bd7d',
    photoBorder: 'rgba(255,248,225,.9)',
    gap: 16,
  },
}
const filters = ['Normal', 'Vintage', 'B&W', 'Warm', 'Cool', 'Retro']
const stickerOptions = ['✦', '♥', '★', '❄', '2027', 'Christmas Banner', 'Christmas Tree', 'Christmas Holly', 'Happy New Year']
const stickerImageSources: Record<string, string> = {
  'Christmas Banner': '/merry christmas 2.png',
  'Christmas Tree': '/merry christmas1.png',
  'Christmas Holly': '/images.png',
  'Happy New Year': '/happynewyear1.png',
}
const sampleStrip = 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-zRpmxKpEmYUCYY7x6ehqkIVY9r5snn.png'
const studioReference = 'https://hebbkx1anhila5yf.public.blob.vercel-storage.com/image-uDsxOVvj8SwKKhni9U1O4aYIvpgnPz.png'

function getGridLayout(count: number, isLandscape: boolean) {
  if (count === 1) return [{ x: 0, y: 0, width: 1, height: 1 }]
  if (count === 2) return isLandscape
    ? [
        { x: 0, y: 0, width: .5, height: 1 },
        { x: .5, y: 0, width: .5, height: 1 },
      ]
    : [
        { x: 0, y: 0, width: 1, height: .5 },
        { x: 0, y: .5, width: 1, height: .5 },
      ]
  if (count === 3) return isLandscape
    ? [
        { x: 0, y: 0, width: .5, height: 1 },
        { x: .5, y: 0, width: .5, height: .5 },
        { x: .5, y: .5, width: .5, height: .5 },
      ]
    : [
        { x: 0, y: 0, width: .5, height: .5 },
        { x: .5, y: 0, width: .5, height: .5 },
        { x: 0, y: .5, width: 1, height: .5 },
      ]
  return [
    { x: 0, y: 0, width: .5, height: .5 },
    { x: .5, y: 0, width: .5, height: .5 },
    { x: 0, y: .5, width: .5, height: .5 },
    { x: .5, y: .5, width: .5, height: .5 },
  ]
}

function getPolaroidLayout(isLandscape: boolean) {
  return Array.from({ length: 3 }, (_, index) => isLandscape
    ? { x: index / 3, y: 0, width: 1 / 3, height: 1 }
    : { x: 0, y: index / 3, width: 1, height: 1 / 3 })
}

function getShotLimit(template: string) {
  return template.includes('Polaroid') ? 3 : 4
}

function getTemplateArtIndex(template: string) {
  if (template === 'Vintage Polaroid Landscape') return 12
  const index = templates.indexOf(template)
  return index > 1 ? index - 1 : index
}

function loadStickerAsset(src: string): Promise<HTMLCanvasElement | null> {
  return new Promise(resolve => {
    const image = new Image()
    image.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = image.naturalWidth
      canvas.height = image.naturalHeight
      const context = canvas.getContext('2d', { willReadFrequently: true })
      if (!context) {
        resolve(null)
        return
      }

      context.drawImage(image, 0, 0)
      const imageData = context.getImageData(0, 0, canvas.width, canvas.height)
      const { data } = imageData
      const visited = new Uint8Array(canvas.width * canvas.height)
      const queue = new Int32Array(canvas.width * canvas.height)
      let queueEnd = 0
      let queueStart = 0

      const addBackgroundPixel = (index: number) => {
        if (visited[index]) return
        visited[index] = 1
        const pixel = index * 4
        const red = data[pixel]
        const green = data[pixel + 1]
        const blue = data[pixel + 2]
        if (Math.min(red, green, blue) < 180 || Math.max(red, green, blue) - Math.min(red, green, blue) > 24) return
        data[pixel + 3] = 0
        queue[queueEnd++] = index
      }

      for (let x = 0; x < canvas.width; x++) {
        addBackgroundPixel(x)
        addBackgroundPixel((canvas.height - 1) * canvas.width + x)
      }
      for (let y = 0; y < canvas.height; y++) {
        addBackgroundPixel(y * canvas.width)
        addBackgroundPixel(y * canvas.width + canvas.width - 1)
      }
      while (queueStart < queueEnd) {
        const index = queue[queueStart++]
        const x = index % canvas.width
        if (x > 0) addBackgroundPixel(index - 1)
        if (x < canvas.width - 1) addBackgroundPixel(index + 1)
        if (index >= canvas.width) addBackgroundPixel(index - canvas.width)
        if (index < canvas.width * (canvas.height - 1)) addBackgroundPixel(index + canvas.width)
      }

      context.putImageData(imageData, 0, 0)
      resolve(canvas)
    }
    image.onerror = () => resolve(null)
    image.src = src
  })
}

function getGuestStrips(): SavedStrip[] {
  try {
    const stored = JSON.parse(localStorage.getItem('clickshot-strips') || '[]')
    return Array.isArray(stored) ? stored : []
  } catch {
    return []
  }
}

function storeGuestStrips(strips: SavedStrip[]) {
  localStorage.setItem('clickshot-strips', JSON.stringify(strips.filter(strip => !strip.synced)))
}

export function ClickshotApp() {
  const [view, setView] = useState<View>('home')
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [shots, setShots] = useState<Shot[]>([])
  const [saved, setSaved] = useState<SavedStrip[]>([])
  const [userId, setUserId] = useState<string | null>(null)
  const [isSyncingGallery, setIsSyncingGallery] = useState(false)
  const [gallerySyncError, setGallerySyncError] = useState('')
  const [syncRetry, setSyncRetry] = useState(0)
  const [activeTab, setActiveTab] = useState('Frames')
  const [template, setTemplate] = useState(templates[0])
  const [orientation, setOrientation] = useState<FrameOrientation>('portrait')
  const [gridStyle, setGridStyle] = useState<GridStyle>('ivory')
  const [filter, setFilter] = useState('Normal')
  const [stickers, setStickers] = useState<string[]>([])
  const [pendingShot, setPendingShot] = useState<Shot | null>(null)
  const [caption, setCaption] = useState('Clickshot Memories')
  const [showDate, setShowDate] = useState(true)
  const [mirror, setMirror] = useState(true)
  const [muted, setMuted] = useState(false)
  const [countdown, setCountdown] = useState(3)
  const [seconds, setSeconds] = useState(3)
  const [isCounting, setIsCounting] = useState(false)
  const [flash, setFlash] = useState(false)
  const [autoSnap, setAutoSnap] = useState(false)
  const [gif, setGif] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [cameraError, setCameraError] = useState('')
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraStarting, setCameraStarting] = useState(false)
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null)
  const [cameraList, setCameraList] = useState<MediaDeviceInfo[]>([])
  const [facingMode, setFacingMode] = useState<CameraFacingMode>('user')
  const [deviceId, setDeviceId] = useState('')
  const [galleryFilter, setGalleryFilter] = useState('All Templates')
  const [shareSlug, setShareSlug] = useState('')
  const [sharedImage, setSharedImage] = useState('')
  const [qrCode, setQrCode] = useState('')
  const shotLimit = getShotLimit(template)
  const cancelRef = useRef(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const cameraRequestRef = useRef(0)
  const facingModeRef = useRef<CameraFacingMode>('user')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const reviewResolveRef = useRef<((keep: boolean) => void) | null>(null)

  useEffect(() => {
    if (!isMobileMenuOpen) return

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMobileMenuOpen(false)
    }

    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [isMobileMenuOpen])

  useEffect(() => {
    setSaved(getGuestStrips())
    const path = window.location.pathname.replace(/^\//, '')
    if (path.startsWith('s/')) { const slug = path.split('/')[1] || ''; setShareSlug(slug); setSharedImage(localStorage.getItem(`clickshot-share-${slug}`) || ''); setView('share') }
    else if (path === 'studio' || path === 'templates' || path === 'gallery' || path === 'preview' || path === 'about') { setView(path); if (path === 'gallery') setGalleryFilter('My Saved Strips') }
    const onPop = () => { const p = window.location.pathname.replace(/^\//, '') as View; if (p.startsWith('s/')) { const slug = p.split('/')[1] || ''; setShareSlug(slug); setSharedImage(localStorage.getItem(`clickshot-share-${slug}`) || ''); setView('share') } else { setView(['studio','templates','gallery','preview','about'].includes(p) ? p : 'home'); if (p === 'gallery') setGalleryFilter('My Saved Strips') } }
    window.addEventListener('popstate', onPop)
    return () => { window.removeEventListener('popstate', onPop); streamRef.current?.getTracks().forEach(track => track.stop()); if (timerRef.current) clearInterval(timerRef.current) }
  }, [])

  useEffect(() => {
    let active = true
    let currentUserId: string | null | undefined
    let requestId = 0
    const supabase = createClient()

    const loadGallery = async (nextUserId: string | null) => {
      if (currentUserId === nextUserId) return
      currentUserId = nextUserId
      const currentRequestId = ++requestId
      setUserId(nextUserId)
      setGallerySyncError('')

      if (!nextUserId) {
        setSaved(getGuestStrips())
        setIsSyncingGallery(false)
        const currentPath = window.location.pathname
        if (['/studio', '/gallery', '/preview'].includes(currentPath)) {
          const nextPath = currentPath === '/preview' ? '/studio' : currentPath
          window.location.replace(`/auth/login?next=${encodeURIComponent(nextPath)}`)
        }
        return
      }

      setIsSyncingGallery(true)
      try {
        const strips = await syncGallery(nextUserId, getGuestStrips())
        if (!active || currentRequestId !== requestId) return
        localStorage.removeItem('clickshot-strips')
        setSaved(strips)
      } catch (error) {
        console.error('Could not sync the Clickshot gallery.', error)
        if (!active || currentRequestId !== requestId) return
        setSaved(getGuestStrips())
        setGallerySyncError('Could not sync your gallery. Check the Supabase gallery setup, then retry. Your browser copies are kept.')
      } finally {
        if (active && currentRequestId === requestId) setIsSyncingGallery(false)
      }
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUserId = session?.user.id ?? null
      window.setTimeout(() => void loadGallery(nextUserId), 0)
    })

    void supabase.auth.getSession().then(({ data, error }) => {
      if (error) throw error
      return loadGallery(data.session?.user.id ?? null)
    }).catch(error => {
      console.error('Could not read the Clickshot auth session.', error)
      if (active) setGallerySyncError('Could not check your account session. Refresh the page and try again.')
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [syncRetry])

  const navigate = (next: View) => {
    const showView = () => {
      if (next === 'gallery') setGalleryFilter('My Saved Strips')
      setView(next)
      window.history.pushState({}, '', next === 'home' ? '/' : `/${next}`)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }

    if (['studio', 'gallery', 'preview'].includes(next) && !userId) {
      void createClient().auth.getSession().then(({ data, error }) => {
        if (error) {
          console.error('Could not verify the Clickshot account.', error)
          window.alert('Could not verify your account. Please try again.')
          return
        }

        if (!data.session?.user) {
          const nextPath = next === 'preview' ? '/studio' : `/${next}`
          window.location.assign(`/auth/login?next=${encodeURIComponent(nextPath)}`)
          return
        }

        setUserId(data.session.user.id)
        showView()
      }).catch(error => {
        console.error('Could not verify the Clickshot account.', error)
        window.alert('Could not verify your account. Please try again.')
      })
      return
    }

    showView()
  }
  const startCamera = useCallback(async (
    wantedDevice?: string,
    wantedFacingMode: CameraFacingMode = facingModeRef.current,
    requireFacingMode = false,
  ) => {
    const requestId = ++cameraRequestRef.current
    streamRef.current?.getTracks().forEach(track => track.stop())
    streamRef.current = null
    setCameraStream(null)
    setCameraActive(false)
    setCameraError('')

    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setCameraStarting(false)
      const localUrl = new URL(window.location.href)
      localUrl.hostname = 'localhost'
      setCameraError(`Camera access is blocked on this HTTP address. On the computer running Clickshot, open ${localUrl.origin}${localUrl.pathname}. For another device, use a trusted HTTPS address.`)
      return
    }

    setCameraStarting(true)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: wantedDevice
          ? { deviceId: { exact: wantedDevice } }
          : requireFacingMode
            ? { facingMode: { exact: wantedFacingMode } }
            : { facingMode: wantedFacingMode },
        audio: false,
      })
      if (requestId !== cameraRequestRef.current) {
        stream.getTracks().forEach(track => track.stop())
        return
      }

      streamRef.current = stream
      setCameraStream(stream)
      const devices = await navigator.mediaDevices.enumerateDevices()
      if (requestId !== cameraRequestRef.current) return
      setCameraList(devices.filter(device => device.kind === 'videoinput'))
      const trackSettings = stream.getVideoTracks()[0]?.getSettings()
      setDeviceId(trackSettings?.deviceId || '')
      if (trackSettings?.facingMode === 'user' || trackSettings?.facingMode === 'environment') {
        facingModeRef.current = trackSettings.facingMode
        setFacingMode(trackSettings.facingMode)
      }
    } catch (error) {
      if (requestId === cameraRequestRef.current) {
        setCameraActive(false)
        setCameraStarting(false)
        setCameraError(
          error instanceof Error && error.name === 'OverconstrainedError'
            ? `The ${wantedFacingMode === 'environment' ? 'back' : 'front'} camera is unavailable. Choose another camera or upload photos instead.`
            : 'Camera access is unavailable. Allow camera permission or upload photos instead.',
        )
      }
    }
  }, [])

  const flipCamera = () => {
    const nextFacingMode = facingModeRef.current === 'user' ? 'environment' : 'user'
    facingModeRef.current = nextFacingMode
    setFacingMode(nextFacingMode)
    setDeviceId('')
    setMirror(nextFacingMode === 'user')
    void startCamera(undefined, nextFacingMode, true)
  }

  useEffect(() => {
    if (view === 'studio') {
      void startCamera(deviceId || undefined)
      return
    }

    if (reviewResolveRef.current) {
      cancelRef.current = true
      const resolve = reviewResolveRef.current
      reviewResolveRef.current = null
      resolve(false)
    }
    cameraRequestRef.current += 1
    streamRef.current?.getTracks().forEach(track => track.stop())
    streamRef.current = null
    setCameraStream(null)
    setCameraActive(false)
    setCameraStarting(false)
  }, [view, startCamera])

  useEffect(() => {
    const video = videoRef.current
    if (view !== 'studio' || !cameraStream || !video) return

    video.srcObject = cameraStream
    void video.play().then(() => {
      setCameraActive(true)
      setCameraStarting(false)
      setCameraError('')
    }).catch(() => {
      cameraStream.getTracks().forEach(track => track.stop())
      if (streamRef.current === cameraStream) streamRef.current = null
      setCameraStream(null)
      setCameraActive(false)
      setCameraStarting(false)
      setCameraError('The camera connected, but the live preview could not start. Reconnect the camera or upload photos instead.')
    })

    return () => {
      video.pause()
      video.srcObject = null
    }
  }, [cameraStream, view])

  const playTone = (frequency = 880) => {
    if (muted || typeof window === 'undefined') return
    try { const audio = new AudioContext(); const oscillator = audio.createOscillator(); const gain = audio.createGain(); oscillator.frequency.value = frequency; gain.gain.setValueAtTime(0.04, audio.currentTime); gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.14); oscillator.connect(gain); gain.connect(audio.destination); oscillator.start(); oscillator.stop(audio.currentTime + 0.14); oscillator.onended = () => void audio.close() } catch { /* Audio is optional when unavailable. */ }
  }
  const resolveShotReview = useCallback((keep: boolean) => {
    const resolve = reviewResolveRef.current
    if (!resolve) return
    reviewResolveRef.current = null
    resolve(keep)
  }, [])
  const snap = () => {
    const video = videoRef.current
    if (!video || !video.videoWidth) { fileRef.current?.click(); return null }
    const canvas = document.createElement('canvas'); canvas.width = video.videoWidth; canvas.height = video.videoHeight
    const context = canvas.getContext('2d'); if (!context) return null
    if (mirror) { context.translate(canvas.width, 0); context.scale(-1, 1) }
    context.drawImage(video, 0, 0, canvas.width, canvas.height)
    const shot = { id: crypto.randomUUID(), src: canvas.toDataURL('image/jpeg', 0.86) }
    setFlash(true); playTone(400); window.setTimeout(() => setFlash(false), 180)
    return shot
  }
  const runCountdown = async () => {
    if (isCounting) { cancelRef.current = true; resolveShotReview(false); return }
    const shotLimit = getShotLimit(template)
    if (shots.length >= shotLimit) return
    if (!cameraActive) { fileRef.current?.click(); return }
    cancelRef.current = false
    setIsCounting(true)
    const total = autoSnap ? shotLimit - shots.length : 1
    for (let pose = 0; pose < total; pose++) {
      let accepted = false
      while (!accepted && !cancelRef.current) {
        for (let remaining = seconds; remaining > 0; remaining--) {
          if (cancelRef.current) break
          setCountdown(remaining); playTone(760)
          await new Promise(resolve => { timerRef.current = setTimeout(resolve, 1000) })
        }
        if (cancelRef.current) break
        const shot = snap()
        if (!shot) break
        if (autoSnap) {
          setShots(current => [...current, shot].slice(0, shotLimit))
          accepted = true
          continue
        }

        setPendingShot(shot)
        const keep = await new Promise<boolean>(resolve => { reviewResolveRef.current = resolve })
        setPendingShot(null)
        if (keep) {
          setShots(current => [...current, shot].slice(0, shotLimit))
          accepted = true
        }
      }
      if (cancelRef.current) break
      if (pose < total - 1) await new Promise(resolve => { timerRef.current = setTimeout(resolve, 700) })
    }
    setIsCounting(false)
  }
  const onFiles = (files: FileList | null) => {
    if (!files) return
    const shotLimit = getShotLimit(template)
    const availableSlots = Math.max(0, shotLimit - shots.length)
    Array.from(files).slice(0, availableSlots).forEach(file => { if (!file.type.startsWith('image/')) return; const reader = new FileReader(); reader.onload = () => setShots(current => [...current, { id: crypto.randomUUID(), src: String(reader.result) }].slice(0, shotLimit)); reader.readAsDataURL(file) })
  }
  const renderStrip = useCallback(async (): Promise<HTMLCanvasElement | null> => {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d'); if (!context) return null
    const gridCount = gridTemplateCounts[template]
    const isPolaroid = template.includes('Polaroid')
    const isLandscape = orientation === 'landscape'
    const isLandscapeFilmstrip = isLandscape && !gridCount && !isPolaroid
    const width = isLandscape ? 900 : 600
    const height = isLandscape ? 600 : 900
    const exportScale = 2
    canvas.width = width * exportScale
    canvas.height = height * exportScale
    context.scale(exportScale, exportScale)
    const isChristmas = template === 'Bayya Family Xmas' || (Boolean(gridCount) && gridStyle === 'family-xmas')
    const isCandyCane = template === 'Candy Cane Christmas' || (Boolean(gridCount) && gridStyle === 'candy-cane')
    const isWinterWonderland = template === 'Winter Wonderland' || (Boolean(gridCount) && gridStyle === 'winter-wonderland')
    const isNewYear = template === 'New Year 2027' || (Boolean(gridCount) && gridStyle === 'new-year-2027')
    const gridPalette = gridStylePalette[gridStyle]
    const background = gridCount ? gridPalette.background : isChristmas ? '#183b32' : isCandyCane ? '#fff5e5' : isWinterWonderland ? '#dceaf3' : isNewYear ? '#17223c' : isPolaroid ? '#f4f1e9' : '#172027'
    const band = gridCount ? gridPalette.band : isChristmas ? '#a63843' : isCandyCane ? '#b8323d' : isWinterWonderland ? '#8bb8d3' : '#d6bd7d'
    const ink = gridCount ? gridPalette.ink : isChristmas ? '#fff2d2' : isCandyCane ? '#fff7e9' : isWinterWonderland ? '#173c56' : isNewYear ? '#17223c' : '#172027'
    context.fillStyle = background; context.fillRect(0, 0, width, height)
    context.fillStyle = band; context.fillRect(20, 20, width - 40, 54); context.fillRect(20, height - 70, width - 40, 48)
    context.fillStyle = ink; context.font = 'bold 22px sans-serif'; context.textAlign = 'center'; context.fillText(caption.slice(0, 44), width / 2, 54)
    if (isChristmas) {
      context.strokeStyle = '#f5e7c2'; context.lineWidth = 6; context.strokeRect(11, 11, width - 22, height - 22)
      context.strokeStyle = '#a63843'; context.lineWidth = 3; context.strokeRect(22, 22, width - 44, height - 44)
      context.strokeStyle = 'rgba(245,231,194,.55)'; context.lineWidth = 1; context.strokeRect(31, 31, width - 62, height - 62)
      for (let y = 53; y < height - 45; y += 34) {
        for (const x of [36, width - 36]) {
          context.fillStyle = '#f5e7c2'; context.fillRect(x - 8, y - 9, 16, 18)
          context.fillStyle = '#a63843'; context.fillRect(x - 5, y - 6, 10, 12)
        }
      }
      const drawSnowflake = (cx: number, cy: number, size: number) => {
        context.save(); context.strokeStyle = '#fff2d2'; context.lineWidth = 3; context.lineCap = 'round'
        for (let angle = 0; angle < Math.PI; angle += Math.PI / 3) { context.beginPath(); context.moveTo(cx - Math.cos(angle) * size, cy - Math.sin(angle) * size); context.lineTo(cx + Math.cos(angle) * size, cy + Math.sin(angle) * size); context.stroke() }
        context.restore()
      }
      const drawHolly = (cx: number, cy: number, scale = 1) => {
        context.save(); context.translate(cx, cy); context.scale(scale, scale)
        context.fillStyle = '#285c43'
        for (const angle of [-.72, -.18, .38, .88]) {
          context.save(); context.rotate(angle); context.beginPath(); context.ellipse(0, -13, 6, 15, 0, 0, Math.PI * 2); context.fill(); context.restore()
        }
        context.fillStyle = '#bd4148'
        for (const [x, y] of [[-5, 1], [5, 1], [0, 7]] as const) { context.beginPath(); context.arc(x, y, 4, 0, Math.PI * 2); context.fill() }
        context.restore()
      }
      context.save(); context.strokeStyle = '#285c43'; context.lineWidth = 6; context.lineCap = 'round'
      context.beginPath(); context.moveTo(width * .1, 48); context.bezierCurveTo(width * .24, 76, width * .35, 30, width * .5, 50); context.bezierCurveTo(width * .65, 70, width * .76, 32, width * .9, 48); context.stroke()
      context.beginPath(); context.moveTo(width * .1, height - 46); context.bezierCurveTo(width * .24, height - 24, width * .35, height - 67, width * .5, height - 44); context.bezierCurveTo(width * .65, height - 21, width * .76, height - 65, width * .9, height - 46); context.stroke()
      context.restore()
      for (let x = 86; x < width - 70; x += 44) {
        context.fillStyle = x % 2 ? '#bd4148' : '#e2c56e'; context.beginPath(); context.arc(x, 49 + Math.sin(x / 28) * 8, 5, 0, Math.PI * 2); context.fill()
        context.fillStyle = x % 2 ? '#e2c56e' : '#bd4148'; context.beginPath(); context.arc(x, height - 46 + Math.sin(x / 28) * 8, 5, 0, Math.PI * 2); context.fill()
      }
      drawHolly(47, 47, .8); drawHolly(width - 47, 47, .8); drawHolly(47, height - 47, .8); drawHolly(width - 47, height - 47, .8)
      drawSnowflake(44, 108, 10); drawSnowflake(width - 44, 108, 10); drawSnowflake(44, height - 105, 10); drawSnowflake(width - 44, height - 105, 10)
    } else if (isCandyCane) {
      context.strokeStyle = '#b8323d'; context.lineWidth = 7; context.strokeRect(12, 12, width - 24, height - 24)
      context.strokeStyle = '#286148'; context.lineWidth = 3; context.strokeRect(24, 24, width - 48, height - 48)
      for (const sideX of [42, width - 42]) {
        context.save(); context.beginPath(); context.rect(sideX - 13, 70, 26, height - 140); context.clip()
        for (let y = 54; y < height; y += 34) {
          context.save(); context.translate(sideX, y); context.rotate(-Math.PI / 5)
          context.fillStyle = '#b8323d'; context.fillRect(-20, -7, 40, 14)
          context.restore()
        }
        context.restore()
      }
      for (const y of [height * .22, height * .44, height * .66, height * .88]) {
        for (const x of [42, width - 42]) {
          context.fillStyle = '#fff8ea'; context.beginPath(); context.arc(x, y, 15, 0, Math.PI * 2); context.fill()
          context.strokeStyle = '#b8323d'; context.lineWidth = 4; context.beginPath(); context.arc(x, y, 10, -.8, Math.PI * 1.1); context.stroke()
          context.fillStyle = '#b8323d'; context.beginPath(); context.arc(x, y, 3, 0, Math.PI * 2); context.fill()
        }
      }
      context.fillStyle = '#286148'; context.font = 'bold 15px sans-serif'; context.textAlign = 'center'
      context.fillText('MERRY & BRIGHT', width / 2, height - 40)
    } else if (isWinterWonderland) {
      context.strokeStyle = '#8bb8d3'; context.lineWidth = 7; context.strokeRect(12, 12, width - 24, height - 24)
      context.strokeStyle = '#fff'; context.lineWidth = 3; context.strokeRect(24, 24, width - 48, height - 48)
      context.strokeStyle = 'rgba(104,157,190,.7)'; context.lineWidth = 1; context.strokeRect(32, 32, width - 64, height - 64)
      const drawIceflake = (cx: number, cy: number, size: number) => {
        context.save(); context.strokeStyle = '#4f88ad'; context.lineWidth = 3; context.lineCap = 'round'
        for (let angle = 0; angle < Math.PI; angle += Math.PI / 3) {
          context.beginPath(); context.moveTo(cx - Math.cos(angle) * size, cy - Math.sin(angle) * size); context.lineTo(cx + Math.cos(angle) * size, cy + Math.sin(angle) * size); context.stroke()
          for (const direction of [-1, 1]) {
            const bx = cx + direction * Math.cos(angle) * size * .62; const by = cy + direction * Math.sin(angle) * size * .62
            context.beginPath(); context.moveTo(bx, by); context.lineTo(bx - direction * Math.sin(angle) * 5, by + direction * Math.cos(angle) * 5); context.stroke()
          }
        }
        context.restore()
      }
      for (let i = 0; i < 7; i++) {
        const y = 90 + i * ((height - 180) / 6)
        drawIceflake(43, y, i % 2 ? 11 : 8); drawIceflake(width - 43, y + 38, i % 2 ? 8 : 11)
      }
      context.fillStyle = '#4f88ad'; context.font = 'bold 16px sans-serif'; context.textAlign = 'center'
      context.fillText('LET IT SNOW', width / 2, height - 40)
    } else if (isNewYear) {
      context.strokeStyle = '#d6bd7d'; context.lineWidth = 5; context.strokeRect(11, 11, width - 22, height - 22)
      context.strokeStyle = '#73d6d1'; context.lineWidth = 2; context.strokeRect(22, 22, width - 44, height - 44)
      const drawSparkle = (cx: number, cy: number, size: number) => {
        context.save(); context.fillStyle = '#fff2c7'; context.beginPath(); context.moveTo(cx, cy - size); context.lineTo(cx + size * .22, cy - size * .22); context.lineTo(cx + size, cy); context.lineTo(cx + size * .22, cy + size * .22); context.lineTo(cx, cy + size); context.lineTo(cx - size * .22, cy + size * .22); context.lineTo(cx - size, cy); context.lineTo(cx - size * .22, cy - size * .22); context.closePath(); context.fill(); context.restore()
      }
      drawSparkle(43, 47, 10); drawSparkle(width - 43, 47, 10); drawSparkle(43, height - 46, 10); drawSparkle(width - 43, height - 46, 10)
    }
    const photoTop = gridCount ? 100 : 88
    const photoBottom = height - (gridCount ? 92 : 74)
    const photoLeft = gridCount ? 58 : isPolaroid ? 44 : 54
    const photoWidth = width - photoLeft * 2
    const photoHeight = photoBottom - photoTop
    const legacyPhotoHeight = (height - 70 - photoTop - 12 * 3 - 16) / 4
    const photoFrame = isPolaroid ? '#fffdf7' : isChristmas ? '#f5e7c2' : isCandyCane ? '#b8323d' : isWinterWonderland ? '#8bb8d3' : isNewYear ? '#d6bd7d' : '#323b40'
    const loaded = await Promise.all(shots.map(shot => new Promise<HTMLImageElement>(resolve => { const image = new Image(); image.onload = () => resolve(image); image.onerror = () => resolve(image); image.src = shot.src })))
    const loadedStickers = await Promise.all(stickers.map(sticker => {
      const source = stickerImageSources[sticker]
      if (!source) return Promise.resolve(null)
      return loadStickerAsset(source)
    }))
    const slots = gridCount ? getGridLayout(gridCount, isLandscape) : isPolaroid ? getPolaroidLayout(isLandscape) : isLandscapeFilmstrip
      ? Array.from({ length: 4 }, (_, index) => ({
          x: index / 4,
          y: 0,
          width: .25,
          height: 1,
        }))
      : Array.from({ length: 4 }, (_, index) => ({
          x: 0,
          y: index * ((legacyPhotoHeight + 12) / photoHeight),
          width: 1,
          height: legacyPhotoHeight / photoHeight,
        }))
    const gap = gridCount ? gridPalette.gap : isPolaroid ? 24 : 12
    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i]
      const hasSlotLayout = Boolean(gridCount || isPolaroid)
      const cellX = photoLeft + slot.x * photoWidth + (hasSlotLayout || isLandscapeFilmstrip ? gap / 2 : 0)
      const cellY = photoTop + slot.y * photoHeight + (hasSlotLayout || isLandscapeFilmstrip ? gap / 2 : 0)
      const photoW = hasSlotLayout || isLandscapeFilmstrip ? slot.width * photoWidth - gap : width - 108
      const photoH = hasSlotLayout ? slot.height * photoHeight - gap : isLandscapeFilmstrip ? photoHeight - gap : legacyPhotoHeight
      context.save()
      context.shadowColor = hasSlotLayout ? 'rgba(0,0,0,.32)' : 'transparent'
      context.shadowBlur = hasSlotLayout ? 18 : 0
      context.shadowOffsetY = hasSlotLayout ? 7 : 0
      context.fillStyle = isPolaroid ? photoFrame : gridCount ? gridPalette.mat : photoFrame
      context.beginPath()
      context.roundRect(cellX - 10, cellY - 10, photoW + 20, photoH + 20, hasSlotLayout ? 12 : 0)
      context.fill()
      context.restore()
      if (hasSlotLayout) {
        context.strokeStyle = isPolaroid ? 'rgba(86,75,53,.18)' : gridCount ? gridPalette.border : 'rgba(213,190,133,.75)'
        context.lineWidth = 2
        context.beginPath()
        context.roundRect(cellX - 10, cellY - 10, photoW + 20, photoH + 20, 12)
        context.stroke()
      }
      const image = loaded[i]
      if (image?.naturalWidth) {
        context.save()
        context.beginPath()
        if (hasSlotLayout) context.roundRect(cellX, cellY, photoW, photoH, 9)
        else context.rect(cellX, cellY, photoW, photoH)
        context.clip()
        context.filter = filter === 'B&W' ? 'grayscale(1)' : filter === 'Vintage' ? 'sepia(.45)' : filter === 'Warm' ? 'saturate(1.25)' : filter === 'Cool' ? 'hue-rotate(15deg)' : filter === 'Retro' ? 'sepia(.22) contrast(1.18)' : 'none'
        const scale = Math.max(photoW / image.width, photoH / image.height)
        const drawW = image.width * scale
        const drawH = image.height * scale
        context.drawImage(image, cellX + (photoW - drawW) / 2, cellY + (photoH - drawH) / 2, drawW, drawH)
        context.restore()
      }
      if (hasSlotLayout) {
        context.strokeStyle = isPolaroid ? 'rgba(86,75,53,.18)' : gridCount ? gridPalette.photoBorder : 'rgba(255,255,255,.75)'
        context.lineWidth = 2
        context.beginPath()
        context.roundRect(cellX, cellY, photoW, photoH, 9)
        context.stroke()
      }
      if (image?.naturalWidth && stickers.length) {
        const maxStickerSide = Math.min(photoW, photoH) * .26
        const margin = Math.max(12, maxStickerSide * .1)
        const gap = Math.min(8, maxStickerSide * .12)
        const availableWidth = photoW - margin * 2
        const stickerSide = Math.min(maxStickerSide, (availableWidth - gap * (stickers.length - 1)) / stickers.length)
        const firstX = cellX + photoW - margin - stickerSide * stickers.length - gap * (stickers.length - 1)
        for (let stickerIndex = 0; stickerIndex < stickers.length; stickerIndex++) {
          const sticker = stickers[stickerIndex]
          const stickerImage = loadedStickers[stickerIndex]
          const stickerX = firstX + stickerIndex * (stickerSide + gap)
          const stickerY = cellY + photoH - stickerSide - margin
          context.save()
          context.shadowColor = 'rgba(0,0,0,.42)'
          context.shadowBlur = 9
          context.shadowOffsetY = 3
          if (stickerImage?.width) {
            const scale = stickerSide / Math.max(stickerImage.width, stickerImage.height)
            const stickerWidth = stickerImage.width * scale
            const stickerHeight = stickerImage.height * scale
            context.drawImage(stickerImage, stickerX + (stickerSide - stickerWidth) / 2, stickerY + (stickerSide - stickerHeight) / 2, stickerWidth, stickerHeight)
          } else if (!stickerImageSources[sticker]) {
            context.font = `${Math.max(12, stickerSide * .72)}px sans-serif`
            context.textAlign = 'center'
            context.textBaseline = 'middle'
            context.fillStyle = '#fff8e4'
            context.fillText(sticker, stickerX + stickerSide / 2, stickerY + stickerSide / 2, stickerSide)
          }
          context.restore()
        }
      }
    }
    context.fillStyle = ink; context.font = 'bold 19px sans-serif'; context.fillText(showDate ? `${caption} · ${new Date().toLocaleDateString()}`.slice(0, 46) : caption.slice(0, 46), width / 2, height - 39)
    return canvas
  }, [caption, filter, gridStyle, orientation, shots, showDate, stickers, template])
  useEffect(() => {
    if (view !== 'preview' || !shots.length) return
    let active = true
    void renderStrip().then(rendered => {
      const preview = canvasRef.current
      if (!active || !preview || !rendered) return
      preview.width = rendered.width
      preview.height = rendered.height
      preview.getContext('2d')?.drawImage(rendered, 0, 0)
    })
    return () => { active = false }
  }, [view, shots, template, orientation, gridStyle, filter, stickers, caption, showDate, renderStrip])
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (view !== 'studio' || event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLSelectElement) return
      if (event.code === 'Space' && !pendingShot) { event.preventDefault(); if (!isCounting) void runCountdown() }
      if (event.key === 'Escape' && isCounting) { cancelRef.current = true; resolveShotReview(false) }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [view, isCounting, runCountdown, resolveShotReview, pendingShot])
  const downloadStrip = async () => { const canvas = await renderStrip(); const url = canvas?.toDataURL('image/png'); if (!url) return; const link = document.createElement('a'); link.href = url; link.download = 'clickshot-photo-strip.png'; link.click() }
  const saveToDeviceGallery = async () => {
    const canvas = await renderStrip()
    if (!canvas?.width || !canvas.height) {
      window.alert('The photo strip could not be rendered. Please try again.')
      return
    }

    const dataUrl = canvas.toDataURL('image/png')
    const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1)
    const binary = window.atob(base64)
    const bytes = new Uint8Array(binary.length)
    for (let index = 0; index < binary.length; index++) {
      bytes[index] = binary.charCodeAt(index)
    }
    const file = new File([bytes], 'clickshot-photo-strip.png', { type: 'image/png' })
    const downloadFile = () => {
      const url = URL.createObjectURL(file)
      const link = document.createElement('a')
      link.href = url
      link.download = file.name
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    }

    if (navigator.share && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Clickshot photo strip' })
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return
        console.error('Could not open the device share sheet for this photo strip.', error)
        downloadFile()
        window.alert('Could not open the photo save menu. The PNG was downloaded instead.')
      }
      return
    }

    downloadFile()
    window.alert('The PNG was downloaded. Open it and choose Save Image or Save to Photos to add it to your gallery.')
  }
  const saveStrip = async () => {
    const canvas = await renderStrip()
    const image = canvas?.toDataURL('image/jpeg', .72)
    if (!image) return

    const strip: SavedStrip = {
      id: crypto.randomUUID(),
      caption,
      image,
      createdAt: new Date().toISOString(),
    }

    if (!userId) {
      try {
        const next = [strip, ...getGuestStrips()].slice(0, 12)
        localStorage.setItem('clickshot-strips', JSON.stringify(next))
        setSaved(next)
        window.alert('Saved to this browser’s gallery.')
      } catch {
        window.alert('This strip is too large to save in browser storage. Download it instead.')
      }
      return
    }

    try {
      const syncedStrip = await saveSyncedStrip(userId, strip)
      setSaved(current => [syncedStrip, ...current.filter(item => item.id !== strip.id)])
      setGallerySyncError('')
      window.alert('Saved and synced to your account.')
    } catch (error) {
      console.error('Could not sync this Clickshot strip.', error)
      const localStrip = { ...strip, synced: false }
      try {
        const nextGuestStrips = [localStrip, ...getGuestStrips()].slice(0, 12)
        localStorage.setItem('clickshot-strips', JSON.stringify(nextGuestStrips))
        setSaved(current => [localStrip, ...current.filter(item => item.id !== strip.id)])
        setGallerySyncError('This strip was saved on this browser but could not sync. Retry from My Gallery.')
        window.alert('Saved on this browser only. Cloud sync failed; retry from My Gallery.')
      } catch (storageError) {
        console.error('Could not save the Clickshot strip locally.', storageError)
        window.alert('Could not sync or save this strip. Download it instead.')
      }
    }
  }

  const deleteSaved = async (id: string) => {
    const strip = saved.find(item => item.id === id)
    if (!strip) return

    if (userId && strip.synced) {
      try {
        const cleanupError = await deleteSyncedStrip(userId, id)
        setSaved(current => current.filter(item => item.id !== id))
        setGallerySyncError(cleanupError ? 'The strip was deleted, but its stored image could not be cleaned up.' : '')
        if (cleanupError) console.error('Could not remove the deleted strip image from storage.', cleanupError)
      } catch (error) {
        console.error('Could not delete the synced Clickshot strip.', error)
        window.alert('Could not delete this synced strip. Please try again.')
      }
      return
    }

    const next = saved.filter(item => item.id !== id)
    try {
      if (userId) {
        storeGuestStrips(getGuestStrips().filter(item => item.id !== id))
      } else {
        localStorage.setItem('clickshot-strips', JSON.stringify(next))
      }
      setSaved(next)
    } catch (error) {
      console.error('Could not update the local Clickshot gallery.', error)
      window.alert('Could not delete this strip from browser storage. Please try again.')
    }
  }
  const chooseTemplate = (chosen: string) => {
    setTemplate(chosen)
    setOrientation(chosen === 'Vintage Polaroid Landscape' ? 'landscape' : 'portrait')
  }
  const startStudio = (chosen?: string) => { if (chosen) chooseTemplate(chosen); setShots([]); navigate('studio') }
  const finishPreview = async () => {
    const slug = crypto.randomUUID().replaceAll('-', '').slice(0, 20)
    setShareSlug(slug)
    const canvas = await renderStrip()
    const image = canvas?.toDataURL('image/jpeg', .7)
    if (image) { try { localStorage.setItem(`clickshot-share-${slug}`, image) } catch { setSharedImage('') } }
    setSharedImage(image || '')
    navigate('preview')
  }
  const shareUrl = typeof window !== 'undefined' ? `${window.location.origin}/s/${shareSlug}` : ''
  useEffect(() => {
    if (!shareUrl) return
    let cancelled = false
    void QRCode.toDataURL(shareUrl, { width: 180, margin: 1, errorCorrectionLevel: 'M' }).then(value => { if (!cancelled) setQrCode(value) }).catch(() => { if (!cancelled) setQrCode('') })
    return () => { cancelled = true }
  }, [shareUrl])
  return <div className="app-shell">
    <header className="topbar">
      <button
        className="brand"
        onClick={() => {
          setIsMobileMenuOpen(false)
          navigate('home')
        }}
        aria-label="Clickshot home"
      >
        <span className="brand-word">clickshot</span>
        <Camera size={27} strokeWidth={3} />
        <span className="byline">by Rap Bayya</span>
      </button>
      <nav
        id="primary-navigation"
        className={`nav-links${isMobileMenuOpen ? ' mobile-open' : ''}`}
        aria-label="Main navigation"
      >
        {(['home', 'studio', 'gallery', 'templates', 'about'] as View[]).map(item => (
          <button
            key={item}
            className={view === item ? 'nav-active' : ''}
            aria-current={view === item ? 'page' : undefined}
            onClick={() => {
              navigate(item)
              setIsMobileMenuOpen(false)
            }}
          >
            {item === 'home' ? 'Home' : item[0].toUpperCase() + item.slice(1)}
          </button>
        ))}
        <AuthControl />
      </nav>
      <button
        className="mobile-menu"
        type="button"
        aria-controls="primary-navigation"
        aria-expanded={isMobileMenuOpen}
        aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
        onClick={() => setIsMobileMenuOpen(open => !open)}
      >
        {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
      </button>
    </header>
    {view === 'home' && <>
      <main className="hero hero-home">
        <div className="film-mark film-one"/>
        <div className="film-mark film-two"/>
        <section className="hero-copy">
          <p className="eyebrow">✦ YOUR PERSONAL PHOTO BOOTH ✦</p>
          <h1>Little moments.<br/><span>Big memories.</span></h1>
          <p className="hero-subtitle">Turn your camera into a photo booth. Capture four poses, choose a frame, and make a strip you’ll want to keep.</p>
          <div className="hero-actions">
            <button className="primary-button hero-cta" onClick={() => startStudio()}>
              <Camera size={19}/> Start your photo booth <ChevronRight size={18}/>
            </button>
            <button className="secondary-button hero-secondary" onClick={() => navigate('templates')}>
              Explore frames
            </button>
          </div>
          <p className="hero-access-note">Create an account or sign in to use the booth.</p>
          <div className="feature-list">
            <span><Check/> Four photo moments</span>
            <span><Check/> Frames & filters</span>
            <span><Check/> Download to keep</span>
          </div>
        </section>
        <div className="hero-showcase">
          <div className="showcase-photo">
            <img src={sampleStrip} alt="A sample Clickshot photo strip"/>
            <span className="showcase-label">YOUR NEXT FAVORITE MEMORY</span>
          </div>
          <div className="holiday-stamp">SNAP<br/>STYLE<br/>KEEP</div>
        </div>
      </main>
      <section className="workflow">
        <div className="workflow-inner">{['Choose a frame','Strike a pose','Add your style','Save & share'].map((step,i)=><div className="workflow-step" key={step}><span className="step-icon">{[<Film key="film"/>,<Camera key="camera"/>,<Sparkles key="sparkles"/>,<Share2 key="share"/>][i]}</span><span><small>STEP 0{i+1}</small><strong>{step}</strong></span>{i<3&&<ChevronRight className="step-arrow"/>}</div>)}</div>
      </section>
      <section className="below-fold">
        <p className="eyebrow">MADE FOR THE MOMENTS IN BETWEEN</p>
        <h2>Bring your people.<br/>We’ll frame the memory.</h2>
        <div className="value-row">
          <p>Pick a look, take four quick poses, and leave with a photo strip that feels like yours. No editing experience needed.</p>
          <button className="secondary-button" onClick={() => navigate('templates')}>Explore templates <ChevronRight/></button>
        </div>
      </section>
    </>}
    {view === 'studio' && <main className="studio-page">
      <div className="page-heading">
        <div><p className="eyebrow">THE CLICKSHOT STUDIO</p><h1>Let’s make a little magic.</h1></div>
        <span className="studio-status"><i/> PRIVATE SESSION</span>
      </div>
      <div className="studio-grid">
        <aside className="glass-panel shot-panel">
          <div className="panel-title">
            <div><strong>CAPTURED SHOTS</strong><span>{shots.length} / {shotLimit} snaps</span></div>
            <button className="icon-button" aria-label="Clear all photos" onClick={() => setShots([])}><Trash2 size={16}/></button>
          </div>
          <div className="shot-list">
            {shots.map((shot, index) => (
              <div className="shot-thumb" key={shot.id}>
                <img src={shot.src} alt={`Captured photo ${index + 1}`}/>
                <span>Photo #{index + 1}</span>
                <div>
                  <button aria-label={`Retake photo ${index + 1}`} onClick={() => { setShots(shots.filter(current => current.id !== shot.id)); fileRef.current?.click() }}><RotateCcw size={14}/></button>
                  <button aria-label={`Delete photo ${index + 1}`} onClick={() => setShots(current => current.filter(item => item.id !== shot.id))}><Trash2 size={14}/></button>
                </div>
              </div>
            ))}
            {shots.length === 0 && <div className="empty-shots"><Camera/><span>Your captured moments<br/>will show up here.</span></div>}
          </div>
          <div className="shot-footer">{shots.length > shotLimit ? `FIRST ${shotLimit} PHOTOS USED IN THIS LAYOUT` : `UP TO ${shotLimit} POSES`}</div>
        </aside>
        <section className="glass-panel viewfinder">
          <div className="viewfinder-top">
            <span><i className={cameraActive ? '' : 'inactive'}/>{cameraActive ? 'CAMERA READY' : cameraStarting ? 'CONNECTING CAMERA' : 'UPLOAD MODE'}</span>
            <button className="icon-button" onClick={() => setMuted(!muted)} aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}>{muted ? <VolumeX size={17}/> : <Volume2 size={17}/>}</button>
          </div>
          <div className="video-stage">
            {cameraStream
              ? <video ref={videoRef} autoPlay playsInline muted className={mirror ? 'mirror-video' : ''} aria-label="Live camera preview"/>
              : <div className="camera-fallback">
                  <Camera size={38}/>
                  <strong>{cameraError || 'Ready when you are.'}</strong>
                  <span>Camera stays on this device.</span>
                  <button className="upload-button" onClick={() => void startCamera(deviceId || undefined)}><Camera size={17}/> Try camera again</button>
                  <button className="upload-button" onClick={() => fileRef.current?.click()}><Upload size={17}/> Upload photos instead</button>
                </div>}
            {isCounting && <div className="countdown-overlay" key={countdown}>{countdown}</div>}
            {flash && <div className="shutter-flash"/>}
            <div className="frame-corner corner-tl"/>
            <div className="frame-corner corner-tr"/>
            <div className="frame-corner corner-bl"/>
            <div className="frame-corner corner-br"/>
          </div>
          <div className="camera-options">
            <label>
              <span>Camera</span>
              <select
                aria-label="Camera device"
                value={deviceId}
                disabled={cameraStarting || isCounting}
                onChange={event => { setDeviceId(event.target.value); void startCamera(event.target.value) }}
              >
                {cameraList.length ? cameraList.map((device, index) => <option key={device.deviceId} value={device.deviceId}>{device.label || `Camera ${index + 1}`}</option>) : <option>Default camera</option>}
              </select>
              <ChevronDown size={13}/>
            </label>
            <button
              type="button"
              onClick={flipCamera}
              disabled={cameraStarting || isCounting}
              aria-label={`Switch to ${facingMode === 'user' ? 'back' : 'front'} camera`}
            >
              <RefreshCw size={14}/>{facingMode === 'user' ? 'Back camera' : 'Front camera'}
            </button>
            <button className={mirror ? 'setting-on' : ''} onClick={() => setMirror(!mirror)}><span className="toggle-dot"/> Mirror camera</button>
            <button onClick={() => setSeconds(seconds === 3 ? 5 : seconds === 5 ? 10 : 3)}>Timer · {seconds}s</button>
          </div>
          <div className="capture-row">
            <button className="primary-button capture-button" onClick={runCountdown} disabled={shots.length >= shotLimit}><Camera size={19}/>{isCounting ? 'Cancel countdown' : 'Capture Photo'}</button>
            <label className="auto-snap" title="Automatically keep each captured photo without asking for review">
              <input type="checkbox" checked={autoSnap} onChange={event => setAutoSnap(event.target.checked)}/>
              <span className="toggle-track"/>
              Auto-snap {shotLimit} poses · no review
            </label>
            <span className="shortcuts">SPACE capture · ESC cancel</span>
          </div>
          <div className="studio-steps"><span>1. Choose frame <ChevronRight/></span><b>2. Strike a pose</b><span>3. Add your style <ChevronRight/></span><span>4. Save & share</span></div>
        </section>
        <aside className="glass-panel customize-panel">
          <div className="tabs" role="tablist" aria-label="Photo customization">
            {['Frames', 'Filters', 'Stickers'].map(tab => <button role="tab" aria-selected={activeTab === tab} className={activeTab === tab ? 'tab-active' : ''} onClick={() => setActiveTab(tab)} key={tab}>{tab}</button>)}
          </div>
          {activeTab === 'Frames' && <>
            <h3>Choose a frame</h3>
            <div className="frame-grid">{templates.map(item => <button className={`frame-choice ${template === item ? 'selected' : ''}`} onClick={() => chooseTemplate(item)} key={item}><span className={`frame-art frame-art-${getTemplateArtIndex(item)}`}><Film size={22}/>{item === 'Bayya Family Xmas' && <span>✦</span>}</span><small>{item}</small></button>)}</div>
            <section className="orientation-section" aria-labelledby="orientation-title">
              <h3 id="orientation-title">Frame orientation</h3>
              <div className="orientation-options" role="group" aria-label="Frame orientation">
                <button type="button" className={orientation === 'portrait' ? 'selected' : ''} aria-pressed={orientation === 'portrait'} onClick={() => setOrientation('portrait')}>
                  <RectangleVertical size={16}/> Portrait
                </button>
                <button type="button" className={orientation === 'landscape' ? 'selected' : ''} aria-pressed={orientation === 'landscape'} onClick={() => setOrientation('landscape')}>
                  <RectangleHorizontal size={16}/> Landscape
                </button>
              </div>
              <p className="orientation-ratio">{orientation === 'portrait' ? '2:3 portrait ratio' : '3:2 landscape ratio'}</p>
            </section>
            {gridTemplateCounts[template] && (
              <section className="grid-style-section" aria-labelledby="grid-style-title">
                <h3 id="grid-style-title">Grid finish</h3>
                <p className="grid-style-description">Choose a mat and border for your {gridTemplateCounts[template]}-photo layout.</p>
                <div className="grid-style-options" role="group" aria-label="Grid border style">
                  {gridStyles.map(style => (
                    <button
                      type="button"
                      className={`grid-style-choice ${gridStyle === style.id ? 'selected' : ''}`}
                      aria-pressed={gridStyle === style.id}
                      onClick={() => setGridStyle(style.id)}
                      key={style.id}
                    >
                      <span className={`grid-style-preview grid-style-preview-${style.id}`} data-count={gridTemplateCounts[template]} aria-hidden="true">
                        <i/><i/><i/><i/>
                      </span>
                      <span>{style.name}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </>}
          {activeTab === 'Filters' && <>
            <h3>Make it a mood</h3>
            <div className="filter-list">{filters.map((item, index) => <button className={filter === item ? 'selected' : ''} onClick={() => setFilter(item)} key={item}><span className={`filter-swatch filter-${index}`}>Aa</span><small>{item}</small></button>)}</div>
          </>}
          {activeTab === 'Stickers' && <>
            <h3>Add a little extra</h3>
            <div className="sticker-list">{stickerOptions.map(item => <button className={stickers.includes(item) ? 'selected' : ''} aria-pressed={stickers.includes(item)} key={item} onClick={() => setStickers(current => current.includes(item) ? current.filter(sticker => sticker !== item) : [...current, item])}>{item}</button>)}</div>
            <p className="dock-hint">Tap a sticker to add or remove it.</p>
          </>}
          {activeTab !== 'Frames' && <div className="dock-divider"/>}
          <label className="caption-label">Strip caption<input value={caption} maxLength={44} onChange={event => setCaption(event.target.value)} placeholder="Add a caption"/></label>
          <label className="date-toggle"><input type="checkbox" checked={showDate} onChange={event => setShowDate(event.target.checked)}/> Include date stamp</label>
          <button className="primary-button finish-button" onClick={() => void finishPreview()} disabled={!shots.length}>Finish & Preview <ChevronRight size={17}/></button>
          <button className="text-action" onClick={() => { setShots([]); navigate('studio') }}>Retake all</button>
        </aside>
      </div>
    </main>}
    {view === 'templates' && <main className="content-page">
      <p className="eyebrow">A FRAME FOR EVERY FEELING</p>
      <h1>Templates & My Gallery</h1>
      <p className="content-intro">Create a new photo booth strip or revisit the memories you’ve saved.</p>
      <div className="gallery-tabs">
        {['All Templates', 'Classic Filmstrips', 'Polaroid Grids', 'My Saved Strips'].map(item => (
          <button className={galleryFilter === item ? 'selected' : ''} onClick={() => { setGalleryFilter(item); if (item === 'My Saved Strips') navigate('gallery') }} key={item}>{item}</button>
        ))}
      </div>
      <h2>Choose a template</h2>
      <div className="template-grid">
        {templates.filter(item => galleryFilter === 'Classic Filmstrips' ? !item.includes('Polaroid') && !gridTemplateCounts[item] : galleryFilter === 'Polaroid Grids' ? item.includes('Polaroid') || Boolean(gridTemplateCounts[item]) : true).map(item => (
          <article className="template-card" key={item}>
            <div className={`template-art art-${getTemplateArtIndex(item)}`}>
              <img src={item.includes('Polaroid') ? studioReference : sampleStrip} alt=""/>
              <span>{item}</span>
            </div>
            <div className="template-card-copy">
              <div>
                <h3>{item}</h3>
                <p>{item.includes('Polaroid')
                  ? `3 photos · ${item.endsWith('Landscape') ? 'Landscape' : 'Portrait'} layout.`
                  : gridTemplateCounts[item]
                    ? `${gridTemplateCounts[item]} photo${gridTemplateCounts[item] === 1 ? '' : 's'} in a grid layout.`
                    : 'Four photos, styled your way.'}</p>
              </div>
              <button className="secondary-button" onClick={() => startStudio(item)}>Use template <ChevronRight size={15}/></button>
            </div>
          </article>
        ))}
      </div>
      <button className="text-action gallery-link" onClick={() => navigate('gallery')}>Browse my saved strips <ChevronRight size={16}/></button>
    </main>}
    {view === 'gallery' && <main className="content-page">
      <p className="eyebrow">YOUR LITTLE KEEPSAKES</p>
      <h1>My Gallery</h1>
      <p className="content-intro">
        {userId
          ? 'Your saved strips sync privately to your account. Guest strips on this browser are imported when you sign in.'
          : 'Your guest strips are saved in this browser. Sign in to sync them to your account.'}
      </p>
      {isSyncingGallery && <p role="status">Syncing your gallery…</p>}
      {gallerySyncError && (
        <p role="alert">
          {gallerySyncError}{' '}
          <button className="text-action" type="button" onClick={() => setSyncRetry(retry => retry + 1)}>
            Retry sync
          </button>
        </p>
      )}
      <div className="gallery-tabs">{['All Templates','Classic Filmstrips','Polaroid Grids','My Saved Strips'].map(item=><button className={galleryFilter===item?'selected':''} onClick={()=>{setGalleryFilter(item);if(item!=='My Saved Strips')navigate('templates')}} key={item}>{item}</button>)}</div>
      {saved.length
        ? <div className="saved-grid">{saved.map(strip=><article className="saved-card" key={strip.id}><img src={strip.image} alt={`Saved photo strip: ${strip.caption}`}/><div className="saved-meta"><div><strong>{strip.caption}</strong><small>{new Date(strip.createdAt).toLocaleDateString()}</small></div><button aria-label="Delete saved strip" className="icon-button" onClick={()=>void deleteSaved(strip.id)}><Trash2 size={16}/></button></div><button className="secondary-button" onClick={()=>{const a=document.createElement('a');a.href=strip.image;a.download='clickshot-strip.png';a.click()}}><Download size={15}/> Download PNG</button></article>)}</div>
        : <div className="gallery-empty"><div className="empty-camera"><ImagePlus/></div><h2>Your gallery is waiting for a first snap.</h2><p>Make a strip, then save it here to keep it close.</p><button className="primary-button" onClick={()=>startStudio()}>Start a photo booth <ChevronRight size={17}/></button></div>}
    </main>}
    {view === 'preview' && (
      <main className="content-page preview-page">
        <button className="back-link" onClick={() => navigate('studio')}><ChevronLeft size={17}/> Back to studio</button>
        <div className="preview-layout">
          <div className="strip-preview">
            <span className="preview-tag">HIGH-RES PREVIEW</span>
            <canvas ref={canvasRef} aria-label="Rendered photo strip preview"/>
            <div className="preview-actions">
              <button className="secondary-button" onClick={() => navigate('studio')}><RotateCcw size={15}/> Retake photos</button>
              <button className="secondary-button" onClick={() => startStudio()}><Camera size={15}/> New session</button>
            </div>
          </div>
          <section className="ready-card">
            <p className="eyebrow">✦ READY TO KEEP ✦</p>
            <h1>Your photo strip is ready!</h1>
            <p>Your moments, framed and ready to share. The original photos stay on this device.</p>
            <div className="qr-box">
              {qrCode ? <img src={qrCode} alt="QR code linking to this browser's preview page"/> : <span role="status">Preparing QR code</span>}
              <span>Scan to open this preview</span>
            </div>
            <button className="primary-button wide-button" onClick={downloadStrip}>
              <Download size={17}/> Download high-res PNG
            </button>
            <button className="secondary-button wide-button" onClick={saveToDeviceGallery}>
              <Share2 size={17}/> Save to phone gallery
            </button>
            <p className="device-save-hint">On phone, choose "Save Image" or "Save to Photos" in the share menu.</p>
            <button className="secondary-button wide-button" onClick={saveStrip}>Save to Clickshot Gallery</button>
            <button className={`secondary-button wide-button gif-button ${gif ? 'selected' : ''}`} onClick={() => setGif(!gif)}>
              <Film size={17}/>{gif ? 'GIF preview on' : 'Create animated GIF'}<span className="beta-tag">PREVIEW</span>
            </button>
            {gif && (
              <div className="gif-preview">
                <img src={shots[0]?.src || sampleStrip} alt="Animated preview of your photo strip"/>
                <span>Animated preview · use PNG download for the full-resolution strip</span>
              </div>
            )}
            <div className="share-block">
              <strong>Share with friends</strong>
              <div className="share-buttons">
                <button title="Copy link" aria-label="Copy link" onClick={() => void navigator.clipboard?.writeText(shareUrl).then(() => window.alert('Preview link copied.'))}><Link2/></button>
                <button title="Share" aria-label="Share" onClick={() => setShareOpen(true)}><Share2/></button>
                <button title="Instagram" aria-label="Share a photo strip" onClick={() => setShareOpen(true)}><Camera/></button>
              </div>
            </div>
            <button className="text-action" onClick={() => navigate('home')}><ChevronLeft size={16}/> Start a new session</button>
            <p className="local-note"><CircleHelp size={14}/> QR and links open this preview on this device. Add Supabase later to enable public sharing.</p>
          </section>
        </div>
      </main>
    )}
    {view==='share'&&<main className="content-page public-share"><p className="eyebrow">A CLICKSHOT KEEPSAKE</p><h1>A little moment, saved.</h1>{sharedImage?<div className="public-share-card"><img src={sharedImage} alt="Shared Clickshot photo strip"/><p>This strip is stored in the browser that created it.</p><a className="primary-button" href={sharedImage} download="clickshot-photo-strip.jpg"><Download size={16}/> Download this strip</a></div>:<div className="gallery-empty"><div className="empty-camera"><ImagePlus/></div><h2>This strip isn’t available here.</h2><p>Guest share links are local to the browser where the photo strip was created.</p><button className="primary-button" onClick={()=>navigate('home')}>Make your own strip <ChevronRight size={17}/></button></div>}</main>}
    {view==='about'&&<main className="content-page about-page"><p className="eyebrow">A BOOTH IN YOUR BROWSER</p><h1>Good light. Great company. Click.</h1><p className="content-intro">Clickshot turns a camera and a few good poses into a photo strip worth keeping.</p><div className="about-grid"><article><span>01</span><h2>Choose your frame</h2><p>Start with a filmstrip, a little nostalgia, or something more celebratory.</p></article><article><span>02</span><h2>Make it yours</h2><p>Take up to four poses, then choose a filter, sticker, caption, and date stamp.</p></article><article><span>03</span><h2>Keep the memory</h2><p>Render a high-resolution photo strip and download it or save it to this browser.</p></article></div><section className="privacy-card"><Camera/><div><h2>Your camera stays yours.</h2><p>Camera access is requested only in the studio. Photos are processed in your browser; guest sessions are not uploaded. Use Space to capture and Escape to cancel a countdown.</p></div></section><button className="primary-button" onClick={()=>startStudio()}>Start Photo Booth <ChevronRight size={17}/></button></main>}
    <footer className="footer"><button className="brand footer-brand" onClick={()=>navigate('home')}><span className="brand-word">clickshot</span><Camera size={21}/></button><span>Made for the moments in between.</span><button onClick={()=>navigate('about')}>A little about us <ChevronRight size={14}/></button></footer>
    {shareOpen&&<div className="modal-backdrop" role="presentation" onClick={()=>setShareOpen(false)}><section className="share-modal" role="dialog" aria-modal="true" aria-labelledby="share-title" onClick={e=>e.stopPropagation()}><button className="modal-close" aria-label="Close share dialog" onClick={()=>setShareOpen(false)}><X/></button><span className="modal-icon"><Share2/></span><h2 id="share-title">Send a little joy.</h2><p>This preview link works in this browser. Save a PNG to share your strip anywhere.</p><button className="primary-button wide-button" onClick={()=>void navigator.clipboard?.writeText(shareUrl).then(()=>{setShareOpen(false);window.alert('Preview link copied.')})}><Link2 size={17}/> Copy preview link</button><button className="secondary-button wide-button" onClick={()=>void downloadStrip()}><Download size={16}/> Download your strip</button></section></div>}
    <div className="sr-only" aria-live="polite">{isCounting?`Photo in ${countdown}`:''}{flash?'Photo captured':''}</div>
    <input className="sr-only" ref={fileRef} type="file" accept="image/*" multiple onChange={e=>onFiles(e.target.files)}/>
    {pendingShot && <div className="modal-backdrop">
      <section className="share-modal photo-review-modal" role="dialog" aria-modal="true" aria-labelledby="photo-review-title">
        <h2 id="photo-review-title">Review your photo</h2>
        <p>Retake it or keep it in your strip.</p>
        <img src={pendingShot.src} alt="Preview of the photo you just captured"/>
        <div className="photo-review-actions">
          <button className="secondary-button" type="button" onClick={() => resolveShotReview(false)}>Retake</button>
          <button className="primary-button" type="button" autoFocus onClick={() => resolveShotReview(true)}>Use this photo</button>
        </div>
      </section>
    </div>}
  </div>
}
