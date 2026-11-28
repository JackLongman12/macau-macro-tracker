import { Check, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import type { Food } from '../types'
import { altNameOf, nameOf, useLang, useT } from '../lib/i18n'
import { fmt } from '../lib/nutrition'

/** Back handlers of open sheets, innermost last — used by the Android back button. */
export const backStack: (() => void)[] = []

/** Full-height modal with an iOS-style navigation bar. */
export function Sheet({
  open,
  onClose,
  title,
  children,
  onBack,
  right,
}: {
  open: boolean
  onClose: () => void
  title?: ReactNode
  children: ReactNode
  /** shows a back chevron instead of "Cancel" */
  onBack?: () => void
  right?: ReactNode
  full?: boolean
}) {
  const t = useT()
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    const handler = () => (onBack ?? onClose)()
    window.addEventListener('keydown', onKey)
    backStack.push(handler)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      backStack.splice(backStack.indexOf(handler), 1)
      document.body.style.overflow = ''
    }
  }, [open, onClose, onBack])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="sheet-in bg-app relative flex h-[96dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-xl sm:h-[88dvh] sm:rounded-xl">
        <div className="bg-bar border-sep grid h-12 shrink-0 grid-cols-[1fr_auto_1fr] items-center border-b px-2 backdrop-blur">
          <div>
            {onBack ? (
              <button onClick={onBack} className="link flex items-center py-2 pr-2 text-[17px]">
                <ChevronLeft size={26} strokeWidth={2.2} className="-mr-0.5" />
                {t('back')}
              </button>
            ) : (
              <button onClick={onClose} className="link px-2 py-2 text-[17px]">
                {t('cancel')}
              </button>
            )}
          </div>
          <div className="head max-w-[55vw] truncate text-center text-[16px] sm:max-w-xs">{title}</div>
          <div className="flex justify-end">{right}</div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  )
}

export function Section({ title, foot, children, className = '' }: { title?: ReactNode; foot?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`mx-4 mt-6 ${className}`}>
      {title && <h2 className="section-title">{title}</h2>}
      <div className="group-list rows">{children}</div>
      {foot && <p className="section-foot">{foot}</p>}
    </section>
  )
}

export function NavRow({ icon, label, detail, onClick }: { icon?: ReactNode; label: ReactNode; detail?: ReactNode; onClick?: () => void }) {
  return (
    <button className="row" onClick={onClick}>
      {icon && <span className="flex h-7 w-7 shrink-0 items-center justify-center ctl bg-accent text-on-accent">{icon}</span>}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {detail && <span className="text-2 shrink-0 text-[15px]">{detail}</span>}
      <ChevronRight size={18} className="text-3 shrink-0" />
    </button>
  )
}

export function SourceLabel({ food }: { food: Food }) {
  const t = useT()
  if (food.source === 'off') return <span>{t('fromOff')}</span>
  if (food.source === 'usda') return <span>{t('srcUsda')}</span>
  if (food.source === 'dsld') return <span>{t('srcDsld')}</span>
  if (food.source === 'custom') return <span>{t('fromCustom')}</span>
  return <span>{t('fromMacau')}</span>
}

export function FoodRow({ food, onClick, onQuickAdd, added }: { food: Food; onClick?: () => void; onQuickAdd?: () => void; added?: boolean }) {
  const lang = useLang()
  const s = food.servings[0]
  const kcal = s ? (food.per100.kcal * s.amount) / 100 : food.per100.kcal
  const sLabel = s ? nameOf(s.label, lang) : `100 ${food.unit}`
  const sub = [food.brand || altNameOf(food.name, lang), sLabel].filter(Boolean).join(' · ')
  return (
    <div className="row py-2">
      <button onClick={onClick} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[17px]">{nameOf(food.name, lang)}</span>
          <span className="text-2 block truncate text-[13px]">{sub}</span>
        </span>
        <span className="num shrink-0 text-[18px]">{fmt(kcal)}</span>
      </button>
      {onQuickAdd && (
        <button
          onClick={onQuickAdd}
          className={`ctl -mr-1 flex h-8 w-8 shrink-0 items-center justify-center transition ${added ? 'bg-accent text-on-accent' : 'bg-fill link'}`}
          aria-label="add one serving"
        >
          {added ? <Check size={18} strokeWidth={2.6} /> : <Plus size={18} strokeWidth={2.6} />}
        </button>
      )}
    </div>
  )
}

export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[] }) {
  return (
    <div className="ctl bg-fill flex p-1">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`ctl flex-1 truncate px-2 py-1.5 text-[13px] font-medium transition ${value === o.value ? 'chip-on' : 'text-2'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** A list row with a label on the left and a numeric input on the right. */
export function NumberRow({ label, value, onChange, step = 1, suffix, placeholder = '0' }: { label: ReactNode; value: number | undefined; onChange: (v: number | undefined) => void; step?: number; suffix?: string; placeholder?: string }) {
  return (
    <label className="row">
      <span className="shrink-0">{label}</span>
      <input
        type="number"
        inputMode="decimal"
        step={step}
        className="row-input"
        onFocus={(e) => e.currentTarget.select()}
        value={value ?? ''}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value === '' ? undefined : parseFloat(e.target.value))}
      />
      {suffix && <span className="text-2 shrink-0">{suffix}</span>}
    </label>
  )
}

export function TextRow({ label, value, onChange, placeholder, mono }: { label: ReactNode; value: string; onChange: (v: string) => void; placeholder?: string; mono?: boolean }) {
  return (
    <label className="row">
      <span className="shrink-0">{label}</span>
      <input className={`row-input ${mono ? 'font-mono' : ''}`} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  )
}

export function SelectRow<T extends string>({ label, value, onChange, options }: { label: ReactNode; value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <label className="row">
      <span className="shrink-0 whitespace-nowrap">{label}</span>
      <select className="text-2 min-w-0 flex-1 appearance-none truncate bg-transparent text-right outline-none" style={{ textAlignLast: 'right' }} value={value} onChange={(e) => onChange(e.target.value as T)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronRight size={18} className="text-3 shrink-0" />
    </label>
  )
}

export function ProgressBar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.min((value / max) * 100, 100) : 0
  return (
    <div className="bg-fill h-1 overflow-hidden rounded-full">
      <div className="h-full rounded-full" style={{ width: `${pct}%`, background: value > max ? 'var(--bad)' : color, transition: 'width .4s' }} />
    </div>
  )
}
