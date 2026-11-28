import { useState } from 'react'
import type { Food } from '../types'
import { useT } from '../lib/i18n'
import { useStore } from '../lib/store'
import { FoodForm } from './FoodForm'
import { FoodRow, Section, Sheet } from './ui'

export function downloadJson(name: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

export async function readJson(file: File) {
  return JSON.parse(await file.text())
}

export function MyFoods() {
  const t = useT()
  const foods = useStore((s) => s.customFoods)
  const upsert = useStore((s) => s.upsertCustomFood)
  const remove = useStore((s) => s.removeCustomFood)
  const [editing, setEditing] = useState<Food | 'new' | null>(null)
  const [msg, setMsg] = useState('')

  const importPack = async (file: File) => {
    try {
      const data = await readJson(file)
      const list: Food[] = Array.isArray(data) ? data : data.foods
      let n = 0
      for (const f of list) {
        if (f && f.id && f.name && f.per100) {
          upsert({ ...f, source: 'custom' })
          n++
        }
      }
      setMsg(`${t('imported')}: ${n}`)
    } catch (e) {
      setMsg(String(e))
    }
  }

  return (
    <div className="pt-safe pb-24">
      <div className="flex items-end justify-between px-4 pt-3">
        <h1 className="text-[34px] font-bold">{t('foods')}</h1>
        <button className="link mb-2 text-[17px]" onClick={() => setEditing('new')}>
          {t('createFood')}
        </button>
      </div>

      {foods.length ? (
        <Section>
          {foods.map((f) => (
            <FoodRow key={f.id} food={f} onClick={() => setEditing(f)} />
          ))}
        </Section>
      ) : (
        <p className="section-foot mx-4 mt-6 text-center">{t('noCustomFoods')}</p>
      )}

      <Section title={t('sharing')} foot={msg || t('foodsPackHint')}>
        <button className="row link disabled:opacity-40" disabled={!foods.length} onClick={() => downloadJson(`macau-foods-pack-${foods.length}.json`, { kind: 'macau-macros-foods', version: 1, foods })}>
          {t('exportFoods')}
        </button>
        <label className="row link cursor-pointer">
          {t('importFoods')}
          <input type="file" accept="application/json,.json" className="hidden" onChange={(e) => e.target.files?.[0] && importPack(e.target.files[0])} />
        </label>
      </Section>

      <Sheet open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? t('createFood') : t('edit')}>
        {editing && (
          <>
            <FoodForm
              initial={editing === 'new' ? undefined : editing}
              onSave={(f) => {
                upsert(f)
                setEditing(null)
              }}
            />
            {editing !== 'new' && (
              <div className="mx-4 -mt-4 pb-10">
                <button
                  className="btn w-full bg-cell text-bad"
                  onClick={() => {
                    remove(editing.id)
                    setEditing(null)
                  }}
                >
                  {t('delete')}
                </button>
              </div>
            )}
          </>
        )}
      </Sheet>
    </div>
  )
}
