import { useState } from 'react'
import { Camera, Loader2 } from 'lucide-react'
import type { Category, Food, Nutrients } from '../types'
import { nameOf, useLang, useT } from '../lib/i18n'
import { uid } from '../lib/store'
import { parseLabel, toPer100, type ParsedLabel } from '../lib/labelParser'
import { offContributeUrl } from '../lib/off'
import { CATEGORY_META } from '../data/macauFoods'
import { STORES, STORE_TYPE_META } from '../data/stores'
import { NumberRow, Section, Segmented, SelectRow, TextRow } from './ui'

type Basis = 'per100' | 'serving'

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

export function FoodForm({ initial, barcode, onSave }: { initial?: Food; barcode?: string; onSave: (f: Food) => void }) {
  const t = useT()
  const lang = useLang()
  const [en, setEn] = useState(initial?.name.en ?? '')
  const [zh, setZh] = useState(initial?.name.zh ?? '')
  const [brand, setBrand] = useState(initial?.brand ?? '')
  const [code, setCode] = useState(initial?.barcode ?? barcode ?? '')
  const [unit, setUnit] = useState<'g' | 'ml'>(initial?.unit ?? 'g')
  const [category, setCategory] = useState<Category>(initial?.category ?? 'packaged')
  const [basis, setBasis] = useState<Basis>('per100')
  const [servingSize, setServingSize] = useState<number | undefined>(initial?.servings[0]?.amount)
  const [n, setN] = useState<Partial<Nutrients>>(initial?.per100 ?? {})
  const [stores, setStores] = useState<string[]>(initial?.stores ?? [])
  const [ocr, setOcr] = useState<{ busy: boolean; progress: number; parsed?: ParsedLabel; error?: string }>({ busy: false, progress: 0 })

  const setK = (k: keyof Nutrients) => (v: number | undefined) => setN((x) => ({ ...x, [k]: v }))

  const runOcr = async (file: File) => {
    setOcr({ busy: true, progress: 0 })
    try {
      const { createWorker } = await import('tesseract.js')
      const worker = await createWorker(['eng', 'chi_tra'], 1, {
        logger: (m: { status: string; progress: number }) => {
          if (m.status === 'recognizing text') setOcr((o) => ({ ...o, progress: m.progress }))
        },
      })
      const canvas = await preprocess(file)
      const { data } = await worker.recognize(canvas)
      await worker.terminate()
      const parsed = parseLabel(data.text)
      const size = parsed.servingSize ?? servingSize
      if (parsed.servingSize) setServingSize(parsed.servingSize)
      setUnit(parsed.unit)
      setBasis('per100')
      setN((x) => ({ ...x, ...toPer100(parsed, size) }))
      setOcr({ busy: false, progress: 1, parsed })
    } catch (e) {
      setOcr({ busy: false, progress: 0, error: String(e) })
    }
  }

  const factor = basis === 'serving' && servingSize ? 100 / servingSize : 1
  const valid = (en.trim() || zh.trim()) && n.kcal != null && (basis === 'per100' || !!servingSize)

  const save = () => {
    const r = (v?: number) => (v == null ? undefined : Math.round(v * factor * 10) / 10)
    onSave({
      id: initial?.id ?? 'my:' + uid(),
      name: { en: en.trim() || zh.trim(), zh: zh.trim() || undefined },
      brand: brand.trim() || undefined,
      barcode: code.trim() || undefined,
      category,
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
      servings: servingSize ? [{ label: { en: `1 serving (${servingSize} ${unit})`, zh: `1份（${servingSize}${unit === 'g' ? '克' : '毫升'}）` }, amount: servingSize }] : [],
      source: 'custom',
      stores,
    })
  }

  return (
    <div className="pb-10">
      {/* OCR */}
      <Section foot={ocr.parsed ? t('ocrCheck') : t('scanLabelHint')}>
        <label className={`row link cursor-pointer ${ocr.busy ? 'pointer-events-none' : ''}`}>
          {ocr.busy ? <Loader2 size={20} className="animate-spin" /> : <Camera size={20} />}
          <span className="flex-1">{ocr.busy ? `${t('readingLabel')} ${Math.round(ocr.progress * 100)}%` : t('scanLabel')}</span>
          <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => e.target.files?.[0] && runOcr(e.target.files[0])} />
        </label>
      </Section>
      {ocr.error && <p className="section-foot mx-4 text-bad">{ocr.error}</p>}
      {ocr.parsed && (
        <details className="section-foot mx-4">
          <summary>OCR text</summary>
          <pre className="mt-1 max-h-40 overflow-auto font-mono text-[11px] whitespace-pre-wrap">{ocr.parsed.raw}</pre>
        </details>
      )}

      <Section title={t('product')}>
        <TextRow label={t('name')} value={en} onChange={setEn} placeholder={t('required')} />
        <TextRow label={t('nameZh')} value={zh} onChange={setZh} placeholder={t('optional')} />
        <TextRow label={t('brand')} value={brand} onChange={setBrand} placeholder={t('optional')} />
        <TextRow label={t('barcode')} value={code} onChange={setCode} placeholder={t('optional')} mono />
        <SelectRow
          label={t('category')}
          value={category}
          onChange={setCategory}
          options={Object.entries(CATEGORY_META).map(([k, v]) => ({ value: k as Category, label: v[lang] }))}
        />
      </Section>

      <div className="mx-4 mt-6 space-y-2">
        <Segmented<Basis>
          value={basis}
          onChange={setBasis}
          options={[
            { value: 'per100', label: `${t('per100')} ${unit}` },
            { value: 'serving', label: t('perServing') },
          ]}
        />
        <Segmented value={unit} onChange={setUnit} options={[{ value: 'g', label: 'g' }, { value: 'ml', label: 'ml' }]} />
      </div>

      <Section title={t('nutrition')} foot="kJ ÷ 4.184 = kcal">
        <NumberRow label={t('servingSize')} value={servingSize} onChange={setServingSize} suffix={unit} placeholder={basis === 'serving' ? t('required') : t('optional')} />
        <NumberRow label={t('energy')} value={n.kcal} onChange={setK('kcal')} suffix="kcal" placeholder={t('required')} />
        <NumberRow label={t('fat')} value={n.fat} onChange={setK('fat')} step={0.1} suffix="g" />
        <NumberRow label={<span className="text-2 pl-4">{t('satFat')}</span>} value={n.satFat} onChange={setK('satFat')} step={0.1} suffix="g" />
        <NumberRow label={t('carbs')} value={n.carbs} onChange={setK('carbs')} step={0.1} suffix="g" />
        <NumberRow label={<span className="text-2 pl-4">{t('sugar')}</span>} value={n.sugar} onChange={setK('sugar')} step={0.1} suffix="g" />
        <NumberRow label={<span className="text-2 pl-4">{t('fiber')}</span>} value={n.fiber} onChange={setK('fiber')} step={0.1} suffix="g" />
        <NumberRow label={t('protein')} value={n.protein} onChange={setK('protein')} step={0.1} suffix="g" />
        <NumberRow label={t('sodium')} value={n.sodium} onChange={setK('sodium')} suffix="mg" />
      </Section>

      {Object.entries(STORE_TYPE_META).map(([type, meta]) => {
        const list = STORES.filter((s) => s.type === type)
        if (!list.length) return null
        return (
          <Section key={type} title={`${t('boughtAt')} · ${meta[lang]}`}>
            {list.map((s) => {
              const on = stores.includes(s.id)
              return (
                <button key={s.id} className="row" onClick={() => setStores((x) => (on ? x.filter((i) => i !== s.id) : [...x, s.id]))}>
                  <span className="flex-1">{nameOf(s.name, lang)}</span>
                  {on && <span className="link font-semibold">✓</span>}
                </button>
              )
            })}
          </Section>
        )
      })}

      <div className="mx-4 mt-6 space-y-3">
        <button className="btn-primary w-full" disabled={!valid} onClick={save}>
          {t('save')}
        </button>
        {code && (
          <a href={offContributeUrl(code)} target="_blank" rel="noreferrer" className="link block text-center text-[15px]">
            {t('contributeOff')}
          </a>
        )}
      </div>
    </div>
  )
}
