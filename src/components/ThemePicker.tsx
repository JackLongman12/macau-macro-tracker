import type { Theme } from '../types'
import { useT, type TKey } from '../lib/i18n'
import { useStore } from '../lib/store'

/** Each tile is a tiny, literal preview of the theme — its own colours, its own number font. */
const PREVIEWS: { id: Theme; label: TKey; bg: string; text: string; accent: string; numFont: string; numWeight: number; radius: string; card?: string }[] = [
  { id: 'sport', label: 'themeSport', bg: '#0c0c0d', text: '#f4f4f2', accent: '#c6f432', numFont: "'Barlow Condensed'", numWeight: 700, radius: '4px' },
  { id: 'editorial', label: 'themeEditorial', bg: '#f6f1e7', text: '#1d1b17', accent: '#2f6b4f', numFont: 'Fraunces', numWeight: 600, radius: '3px' },
  { id: 'material', label: 'themeMaterial', bg: '#f7f9f3', text: '#1a1c18', accent: '#3f6a1f', numFont: 'Roboto', numWeight: 500, radius: '14px', card: '#dde8cf' },
]

export function ThemePicker() {
  const t = useT()
  const theme = useStore((s) => s.theme)
  const setTheme = useStore((s) => s.setTheme)
  return (
    <div className="mx-4 mt-6">
      <h2 className="section-title !px-0">{t('theme')}</h2>
      <div className="grid grid-cols-3 gap-3">
        {PREVIEWS.map((p) => {
          const on = p.id === theme
          return (
            <button key={p.id} onClick={() => setTheme(p.id)} className="text-left" aria-pressed={on}>
              <div
                className="overflow-hidden p-3"
                style={{
                  background: p.bg,
                  color: p.text,
                  borderRadius: p.radius,
                  boxShadow: on ? `0 0 0 2px var(--app-bg), 0 0 0 4px var(--accent)` : '0 0 0 1px var(--sep)',
                }}
              >
                <div style={{ background: p.card, borderRadius: p.card ? 10 : 0, padding: p.card ? 6 : 0 }}>
                  <div style={{ fontFamily: p.numFont, fontWeight: p.numWeight, fontSize: 30, lineHeight: 1 }}>860</div>
                  <div style={{ height: 3, marginTop: 6, background: p.text + '22' }}>
                    <div style={{ width: '40%', height: 3, background: p.accent }} />
                  </div>
                </div>
                <div style={{ marginTop: 8, height: 1, background: p.text + '22' }} />
                <div style={{ marginTop: 6, height: 5, width: '70%', background: p.text + '33', borderRadius: 2 }} />
                <div style={{ marginTop: 5, height: 5, width: '50%', background: p.text + '22', borderRadius: 2 }} />
              </div>
              <div className={`mt-2 text-center text-[13px] ${on ? 'font-semibold' : 'text-2'}`}>{t(p.label)}</div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
