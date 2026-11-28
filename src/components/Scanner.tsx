import { useEffect, useRef, useState } from 'react'
import { BrowserMultiFormatReader, type IScannerControls } from '@zxing/browser'
import { BarcodeFormat, DecodeHintType } from '@zxing/library'
import { CameraOff, Flashlight } from 'lucide-react'
import { useT } from '../lib/i18n'
import { Section } from './ui'

const hints = new Map()
hints.set(DecodeHintType.POSSIBLE_FORMATS, [
  BarcodeFormat.EAN_13,
  BarcodeFormat.EAN_8,
  BarcodeFormat.UPC_A,
  BarcodeFormat.UPC_E,
  BarcodeFormat.CODE_128,
  BarcodeFormat.ITF,
])
hints.set(DecodeHintType.TRY_HARDER, true)

export function Scanner({ onDetected }: { onDetected: (code: string) => void }) {
  const t = useT()
  const videoRef = useRef<HTMLVideoElement>(null)
  const controlsRef = useRef<IScannerControls | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [manual, setManual] = useState('')
  const [torch, setTorch] = useState(false)
  const done = useRef(false)

  useEffect(() => {
    const reader = new BrowserMultiFormatReader(hints, { delayBetweenScanAttempts: 120 })
    let cancelled = false
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(t('cameraError'))
      return
    }
    reader
      .decodeFromConstraints(
        { video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } },
        videoRef.current!,
        (result) => {
          if (result && !done.current) {
            done.current = true
            navigator.vibrate?.(50)
            controlsRef.current?.stop()
            onDetected(result.getText())
          }
        },
      )
      .then((c) => {
        if (cancelled) c.stop()
        else controlsRef.current = c
      })
      .catch(() => setError(t('cameraError')))
    return () => {
      cancelled = true
      controlsRef.current?.stop()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const toggleTorch = async () => {
    try {
      await controlsRef.current?.switchTorch?.(!torch)
      setTorch(!torch)
    } catch {
      /* not supported on this device */
    }
  }

  const fromPhoto = async (file: File) => {
    const url = URL.createObjectURL(file)
    try {
      const res = await new BrowserMultiFormatReader(hints).decodeFromImageUrl(url)
      onDetected(res.getText())
    } catch {
      setError(t('noBarcodeInPhoto'))
    } finally {
      URL.revokeObjectURL(url)
    }
  }

  return (
    <div className="pb-10">
      <div className="relative aspect-[3/4] max-h-[55dvh] w-full overflow-hidden bg-black">
        <video ref={videoRef} className="h-full w-full object-cover" muted playsInline />
        {!error ? (
          <>
            <div className="pointer-events-none absolute inset-x-10 top-1/2 h-36 -translate-y-1/2 rounded-lg shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]">
              {/* corner brackets */}
              {['top-0 left-0 border-t-[3px] border-l-[3px] rounded-tl-lg', 'top-0 right-0 border-t-[3px] border-r-[3px] rounded-tr-lg', 'bottom-0 left-0 border-b-[3px] border-l-[3px] rounded-bl-lg', 'bottom-0 right-0 border-b-[3px] border-r-[3px] rounded-br-lg'].map((c) => (
                <span key={c} className={`absolute h-6 w-6 border-white ${c}`} />
              ))}
              <div className="scanline absolute inset-x-3 h-px bg-red-500" />
            </div>
            <div className="absolute inset-x-0 bottom-4 text-center text-[15px] text-white">{t('pointCamera')}</div>
            <button onClick={toggleTorch} className="absolute top-3 right-3 rounded-full bg-black/50 p-2.5 text-white" aria-label="torch">
              <Flashlight size={20} className={torch ? 'fill-white' : ''} />
            </button>
          </>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-8 text-center text-[15px] text-white/80">
            <CameraOff size={32} />
            {error}
          </div>
        )}
      </div>

      <Section>
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault()
            const code = manual.replace(/\D/g, '')
            if (code.length >= 6) onDetected(code)
          }}
        >
          <input className="row-input text-left font-mono" inputMode="numeric" placeholder={t('typeBarcode')} value={manual} onChange={(e) => setManual(e.target.value)} />
          <button className="link font-semibold" type="submit">
            {t('lookup')}
          </button>
        </form>
        <label className="row link cursor-pointer">
          {t('scanFromPhoto')}
          <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && fromPhoto(e.target.files[0])} />
        </label>
      </Section>
      <p className="section-foot mx-4">{t('scanFoot')}</p>
    </div>
  )
}
