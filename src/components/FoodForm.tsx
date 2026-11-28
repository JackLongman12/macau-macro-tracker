import { useState } from 'react'
import { Camera, ChevronDown, Loader2 } from 'lucide-react'
import type { Food, Nutrients } from '../types'
import { nameOf, useLang, useT } from '../lib/i18n'
import { uid } from '../lib/store'
import { parseLabel, toPer100 } from '../lib/labelParser'
import { STORES } from '../data/stores'
import { NumberRow, Section, Segmented, TextRow } from './ui'

/** 'g' / 'ml' = values per 100 g/ml; 'serving' = values for one serving of `servingSize` g */
type Basis = 'g' | 'ml' | 'serving'

/** Grayscale, contrast and resize to help Tesseract. */
async function preprocess(file: File): Promise<HTMLCanvasElement> {
  const img = await createImageBitmap(file)
  const longSide = Math.max(img.width, img.height)
  const s = longSide > 2200 ? 2200 / longSide : longSide < 1200 ? 1.8 : 1
  const w = Math.round(img.width * s)
  const h = Math.round(img.height * s)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')!
  ctx.drawImage(img, 0, 0, w, h)
  const d = ctx.getImageData(0, 0, w, h)
  for (let i = 0; i < d.data.length; i += 4) {
    const g = 0.299 * d.data[i] + 0.587 * d.data[i + 1] + 0.114 * d.data[i + 2]
    const v = Math.max(0, Math.min(255, (g - 128) * 1.4 + 128))
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v
  }
  ctx.putImageData(d, 0, 0)
  return c
}

// Only shops that sell packaged products make sense to tag here.
const TAGGABLE = STORES.filter((s) => ['supermarket', 'convenience', 'pharmacy'].includes(s.type))

export function FoodForm({ initial, barcode, onSave }: { initial?: Food; barcode?: string; onSave: (f: Food) => void }) {
  const t = useT()
  const lang = useLang()
  const [name, setName] = useState(initial ? nameOf(initial.name, lang) : '')
  const [brand, setBrand] = useState(initial?.brand ?? '')
  const code = initial?.barcode ?? barcode ?? ''
  const [basis, setBasis] = useState<Basis>(initial?.unit ?? 'g')
  const [servingSize, setServingSize] = useState<number | undefined>(initial?.servings[0]?.amount)
  const [n, setN] = useState<Partial<Nutrients>>(initial?.per100 ?? {})
  const [stores, setStores] = useState<string[]>(initial?.stores ?? [])
  const [more, setMore] = useState(false)
  const [ocr, setOcr] = useState<{ busy: boolean; progress: number; done?: boolean; error?: boolean }>({ busy: false, progress: 0 })

  const setK = (k: keyof Nutrients) => (v: number | undefined) => setN((x) => ({ ...x, [k]: v }))
  const unit: 'g' | 'ml' = basis === 'ml' ? 'ml' : 'g'

  const runOcr = async (file: File) => {
    setOcr({ busy: true, progress: 0 })
    try {
      const { createWorker } = await import('tesseract.js')
      const worker = await createWorker(['eng', 'chi_tra'], 1, {
        logger: (m: { status: string; progress: number }) => {
          if (m.status === 'recognizing text') setOcr((o) => ({ ...o, progress: m.progress }))
        },
      })
      const { data } = await worker.recognize(await preprocess(file))
      await worker.terminate()
      const parsed = parseLabel(data.text)
      if (parsed.servingSize) setServingSize(parsed.servingSize)
      setBasis(parsed.unit)
      setN((x) => ({ ...x, ...toPer100(parsed, parsed.servingSize ?? servingSize) }))
      setOcr({ busy: false, progress: 1, done: true })
    } catch {
      setOcr({ busy: false, progress: 0, error: true })
    }
  }

  const factor = basis === 'serving' && servingSize ? 100 / servingSize : 1
  const valid = name.trim() && n.kcal != null && (basis !== 'serving' || !!servingSize)
  const hasExtras = n.sugar != null || n.fiber != null || n.satFat != null || n.sodium != null

  const save = () => {
    const r = (v?: number) => (v == null ? undefined : Math.round(v * factor * 10) / 10)
    const label = (s: number) => ({ en: `1 serving (${s} ${unit})`, zh: `1份（${s}${unit === 'g' ? '克' : '毫升'}）` })
    onSave({
      id: initial?.id ?? 'my:' + uid(),
      name: { en: name.trim(), zh: /[㐀-鿿]/.test(name) ? name.trim() : initial?.name.zh },
      brand: brand.trim() || undefined,
      barcode: code || undefined,
      category: initial?.category ?? 'packaged',
      unit,
      per100: {
        kcal: Math.round((n.kcal ?? 0) * factor),
        protein: r(n.protein) ?? 0,
        carbs: r(n.carbs) ?? 0,
        fat: r(n.fat) ?? 0,
        sugar: r(n.sugar),
        fiber: r(n.fiber),
        satFat: r(n.satFat),
        sodium: r(n.sodium),
      },
      servings: servingSize ? [{ label: label(servingSize), amount: servingSize }] : [],
      source: 'custom',
      stores,
    })
  }

  return (
    <div className="pb-10">
      {/* Fastest path: photograph the label */}
      <div className="mx-4 mt-4">
        <label className={`btn-primary w-full cursor-pointer ${ocr.busy ? 'pointer-events-none opacity-80' : ''}`}>
          {ocr.busy ? <Loader2 size={20} className="animate-spin" /> : <Camera size={20} />}
          {ocr.busy ? `${t('readingLabel')} ${Math.round(ocr.progress * 100)}%` : t('scanLabel')}
          <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => e.target.files?.[0] && runOcr(e.target.files[0])} />
        </label>
        <p className={`section-foot px-0 text-center ${ocr.error ? 'text-bad' : ''}`}>{ocr.error ? t('ocrFailed') : ocr.done ? t('ocrCheck') : t('scanLabelHint')}</p>
      </div>

      <Section>
        <TextRow label={t('name')} value={name} onChange={setName} placeholder={t('required')} />
        <TextRow label={t('brand')} value={brand} onChange={setBrand} placeholder={t('optional')} />
        {code && (
          <div className="row">
            <span className="flex-1">{t('barcode')}</span>
            <span className="text-2 font-mono">{code}</span>
          </div>
        )}
      </Section>

      <div className="mx-4 mt-6">
        <h3 className="section-title px-0">{t('valuesPer')}</h3>
        <Segmented<Basis>
          value={basis}
          onChange={setBasis}
          options={[
            { value: 'g', label: '100 g' },
            { value: 'ml', label: '100 ml' },
            { value: 'serving', label: t('oneServing') },
          ]}
        />
      </div>

      <Section>
        {basis === 'serving' && <NumberRow label={t('servingSize')} value={servingSize} onChange={setServingSize} suffix="g" placeholder={t('required')} />}
        <NumberRow label={t('calories')} value={n.kcal} onChange={setK('kcal')} suffix="kcal" placeholder={t('required')} />
        <NumberRow label={t('carbs')} value={n.carbs} onChange={setK('carbs')} step={0.1} suffix="g" />
        <NumberRow label={t('protein')} value={n.protein} onChange={setK('protein')} step={0.1} suffix="g" />
        <NumberRow label={t('fat')} value={n.fat} onChange={setK('fat')} step={0.1} suffix="g" />
        {(more || hasExtras) && (
          <>
            <NumberRow label={t('sugar')} value={n.sugar} onChange={setK('sugar')} step={0.1} suffix="g" />
            <NumberRow label={t('fiber')} value={n.fiber} onChange={setK('fiber')} step={0.1} suffix="g" />
            <NumberRow label={t('satFat')} value={n.satFat} onChange={setK('satFat')} step={0.1} suffix="g" />
            <NumberRow label={t('sodium')} value={n.sodium} onChange={setK('sodium')} suffix="mg" />
          </>
        )}
      </Section>
      {!more && !hasExtras && (
        <button className="text-2 mx-8 mt-2 flex items-center gap-1 text-[15px]" onClick={() => setMore(true)}>
          {t('moreNutrition')} <ChevronDown size={16} />
        </button>
      )}

      <div className="mx-4 mt-6">
        <h3 className="section-title px-0">
          {t('boughtAt')} <span className="normal-case">({t('optional')})</span>
        </h3>
        <div className="flex flex-wrap gap-2">
          {TAGGABLE.map((s) => {
            const on = stores.includes(s.id)
            return (
              <button
                key={s.id}
                onClick={() => setStores((x) => (on ? x.filter((i) => i !== s.id) : [...x, s.id]))}
                className={`rounded-full px-3 py-1.5 text-[14px] ${on ? 'bg-accent text-white' : 'bg-cell'}`}
              >
                {nameOf(s.name, lang)}
              </button>
            )
          })}
        </div>
      </div>

      <div className="mx-4 mt-8">
        <button className="btn-primary w-full" disabled={!valid} onClick={save}>
          {t('save')}
        </button>
      </div>
    </div>
  )
}
