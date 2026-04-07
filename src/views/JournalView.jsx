import { useAppStore } from '../App'
import RatingInput from '../components/RatingInput'
import { formatDate } from '../utils/date'

const FIELDS = [
  { key: 'generalNotes', label: 'Genel Notlar',               icon: '📝', placeholder: 'Bugün neler oldu? Ne düşünüyorsun?' },
  { key: 'wentWell',     label: 'Bugün ne iyi gitti?',         icon: '✅', placeholder: 'Somut ol. Küçük başarılar da önemli.' },
  { key: 'struggled',   label: 'Neyle mücadele ettim?',       icon: '🧱', placeholder: 'Dürüst ol. Farkındalık değişimin ilk adımıdır.' },
  { key: 'improve',     label: 'Yarın ne geliştirmeliyim?',   icon: '🎯', placeholder: 'Alabileceğin tek somut bir adım yaz.' },
]

export default function JournalView({ selectedDate }) {
  const { entries, todayStr, updateJournal, openDate } = useAppStore()
  const date = selectedDate || todayStr

  if (!entries[date]) openDate(date)
  const entry = entries[date]
  if (!entry) return null

  const j = entry.journal || {}
  const upd = (changes) => updateJournal(date, changes)

  const filled = FIELDS.filter(f => j[f.key]?.trim()).length
  const filledPct = Math.round((filled / FIELDS.length) * 100)

  return (
    <div className="view">
      <div className="view-header">
        <div className="date-label">{formatDate(date)}</div>
        <div className="h1" style={{ marginBottom: 6 }}>Günlük</div>
        <div className="muted">
          Dürüstçe yansıt. {filled}/{FIELDS.length} bölüm dolduruldu.
        </div>
      </div>

      {/* Yansıma alanları */}
      <div className="gap-16">
        {FIELDS.map(f => (
          <div key={f.key} className="card">
            <div className="card-title">{f.icon} {f.label}</div>
            <textarea
              className="input"
              placeholder={f.placeholder}
              value={j[f.key] || ''}
              onChange={e => upd({ [f.key]: e.target.value })}
              style={{ minHeight: 100 }}
            />
          </div>
        ))}

        {/* Puanlama */}
        <div className="card">
          <div className="card-title">📊 Günlük Puanlama</div>
          <div className="gap-16">
            <RatingInput
              label="Ruh Hali"
              value={j.mood || 0}
              onChange={v => upd({ mood: v })}
            />
            <RatingInput
              label="Enerji"
              value={j.energy || 0}
              onChange={v => upd({ energy: v })}
            />
            <RatingInput
              label="Üretkenlik"
              value={j.productivity || 0}
              onChange={v => upd({ productivity: v })}
            />
          </div>
        </div>
      </div>

      <div className="mt-20 muted" style={{ fontSize: 12, textAlign: 'center' }}>
        Günlüğün otomatik olarak kaydedilir.
        {filledPct === 100 && (
          <span style={{ color: 'var(--green)', marginLeft: 6 }}>✓ Bugünkü günlük tamamlandı.</span>
        )}
      </div>
    </div>
  )
}
