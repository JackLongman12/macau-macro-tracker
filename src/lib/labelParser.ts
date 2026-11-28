/**
 * Parses OCR text from a nutrition label into numbers.
 * Built for the Hong Kong / Macau "1+7" format (營養資料 / Nutrition Information),
 * mainland Chinese labels (营养成分表), and Portuguese/EU labels (Informação nutricional).
 */
export interface ParsedLabel {
  /** which column the first number of each row belongs to */
  columns: ('per100' | 'serving')[]
  values: Partial<Record<NutrientKey, number[]>>
  servingSize?: number
  unit: 'g' | 'ml'
  raw: string
}

export type NutrientKey = 'kcal' | 'protein' | 'fat' | 'satFat' | 'carbs' | 'sugar' | 'fiber' | 'sodium'

// order matters: more specific first
const ROWS: [NutrientKey | 'trans' | 'salt' | 'energy', RegExp][] = [
  ['satFat', /(saturated|satura|飽和|饱和|saturad)/i],
  ['trans', /(trans|反式)/i],
  ['sugar', /(sugar|糖|açúcar|acucar)/i],
  ['fiber', /(fib|纖維|纤维)/i],
  ['sodium', /(sodium|鈉|钠|sódio|sodio)/i],
  ['salt', /(\bsalt\b|\bsal\b|食鹽|鹽)/i],
  ['protein', /(protein|蛋白|proteína|proteina)/i],
  ['carbs', /(carbo|碳水|hidratos|glúcid|glucid)/i],
  ['fat', /(fat|脂肪|lípid|lipid|gordura|總脂|总脂)/i],
  ['energy', /(energy|能量|熱量|热量|energia|calor|卡路里|kcal|kj\b|千卡|千焦)/i],
]

const NUM = /(<\s*)?(\d+(?:[.,]\d+)?)\s*(kcal|千卡|大卡|kj|千焦|mg|毫克|g|克|ml|毫升)?/gi

function clean(text: string) {
  return (
    text
      // collapse spaces between CJK characters (tesseract loves "能 量")
      .replace(/([㐀-鿿])\s+(?=[㐀-鿿])/g, '$1')
      // common OCR confusions inside numbers
      .replace(/(\d)[oO](?=\d|\b)/g, '$10')
      .replace(/[oO](?=\.\d)/g, '0')
      .replace(/(\d),(\d{1,2})(?!\d)/g, '$1.$2')
      .replace(/[|]/g, ' ')
  )
}

export function parseLabel(rawText: string): ParsedLabel {
  const text = clean(rawText)
  const lower = text.toLowerCase()

  // which column comes first?
  const iHundred = lower.search(/(per\s*100|每\s*100|100\s*(g|ml|克|毫升)|por\s*100)/)
  const iServing = lower.search(/(per\s*serving|每食用分量|每份|por\s*por[çc][ãa]o|每\s*\d+\s*(g|ml|克|毫升))/)
  let columns: ParsedLabel['columns']
  if (iHundred >= 0 && iServing >= 0) columns = iHundred < iServing ? ['per100', 'serving'] : ['serving', 'per100']
  else if (iServing >= 0) columns = ['serving']
  else columns = ['per100']

  const unit: 'g' | 'ml' = /100\s*(ml|毫升)|per\s*100\s*ml/i.test(text) ? 'ml' : 'g'

  const sm = text.match(/(serving\s*size|食用分量|每份份量|每份|porção|porcao)[^\d\n]{0,20}(\d+(?:\.\d+)?)\s*(g|ml|克|毫升)/i)
  const servingSize = sm ? parseFloat(sm[2]) : undefined

  const values: ParsedLabel['values'] = {}
  const energyCandidates: { nums: number[]; kind: 'kcal' | 'kj' | '?' }[] = []

  for (const line of text.split(/\n+/)) {
    const row = ROWS.find(([, re]) => re.test(line))
    if (!row) continue
    const key = row[0]
    if (key === 'trans') continue

    // strip the label part so "100g" in a header does not count; keep numbers after the keyword
    const matches = [...line.matchAll(NUM)]
      .map((m) => ({ lt: !!m[1], n: parseFloat(m[2].replace(',', '.')), u: (m[3] || '').toLowerCase() }))
      // ignore the "100" from "per 100g" headers living on the same line
      .filter((m, i, arr) => !(m.n === 100 && arr.length > 2 && i === 0 && /(per|每|por)/i.test(line)))

    if (!matches.length) continue

    if (key === 'energy') {
      const kcal = matches.filter((m) => /kcal|千卡|大卡/.test(m.u)).map((m) => m.n)
      const kj = matches.filter((m) => /kj|千焦/.test(m.u)).map((m) => m.n)
      if (kcal.length) energyCandidates.push({ nums: kcal, kind: 'kcal' })
      else if (kj.length) energyCandidates.push({ nums: kj, kind: 'kj' })
      else if (/kcal|千卡|大卡|calor/i.test(line)) energyCandidates.push({ nums: matches.map((m) => m.n), kind: 'kcal' })
      else if (/kj|千焦/i.test(line)) energyCandidates.push({ nums: matches.map((m) => m.n), kind: 'kj' })
      else energyCandidates.push({ nums: matches.map((m) => m.n), kind: '?' })
      continue
    }

    let nums = matches.map((m) => (m.lt ? 0 : m.n))
    if (key === 'sodium') {
      // sodium is usually mg; if given in g convert
      nums = matches.map((m) => (m.lt ? 0 : /^(g|克)$/.test(m.u) ? m.n * 1000 : m.n))
    }
    if (key === 'salt') {
      if (!values.sodium) values.sodium = matches.map((m) => Math.round((m.lt ? 0 : m.n) * 400))
      continue
    }
    if (!values[key]) values[key] = nums
  }

  const best = energyCandidates.find((c) => c.kind === 'kcal') ?? energyCandidates.find((c) => c.kind === 'kj') ?? energyCandidates[0]
  if (best) {
    const toKcal = (n: number) => (best.kind === 'kj' || (best.kind === '?' && n > 900) ? n / 4.184 : n)
    values.kcal = best.nums.map((n) => Math.round(toKcal(n)))
  }
  // fill in kcal from macros if missing
  if (!values.kcal && (values.protein || values.carbs || values.fat)) {
    values.kcal = [Math.round((values.protein?.[0] ?? 0) * 4 + (values.carbs?.[0] ?? 0) * 4 + (values.fat?.[0] ?? 0) * 9)]
  }

  return { columns, values, servingSize, unit, raw: rawText }
}

/** Returns per-100 values from a parse, using whichever column is available. */
export function toPer100(p: ParsedLabel, servingSizeOverride?: number): Partial<Record<NutrientKey, number>> {
  const out: Partial<Record<NutrientKey, number>> = {}
  const size = servingSizeOverride ?? p.servingSize
  // A label that mentions both bases but only prints one number per row
  // (e.g. "Per serving: 250ml" as a note, then a per-100ml table) is a per-100 table.
  const oneColumn = Object.values(p.values).every((v) => !v || v.length <= 1)
  const columns: ParsedLabel['columns'] = oneColumn && p.columns.includes('per100') ? ['per100'] : p.columns
  const i100 = columns.indexOf('per100')
  const iServ = columns.indexOf('serving')
  for (const [k, nums] of Object.entries(p.values) as [NutrientKey, number[]][]) {
    if (!nums?.length) continue
    if (i100 >= 0 && nums[i100] != null) out[k] = nums[i100]
    else if (iServ >= 0 && nums[iServ] != null && size) out[k] = Math.round((nums[iServ] / size) * 1000) / 10
    else out[k] = nums[0]
  }
  return out
}
