import { useAppStore } from '../App'
import { formatDate } from '../utils/date'
import { generateReviewSummary, getCompletionRate, getWaterTotal } from '../utils/stats'

const QUESTIONS = [
  {
    key: 'stayedDisciplined',
    label: 'Bugün disiplinli kaldım mı?',
    icon: '🎯',
    options: [
      { value: true,      label: 'Evet',     cls: 'active-yes' },
      { value: 'partial', label: 'Kısmen',   cls: 'active-part' },
      { value: false,     label: 'Hayır',    cls: 'active-no' },
    ],
  },
  {
    key: 'wastedTime',
    label: 'Bugün önemli miktarda zaman boşa harcadım mı?',
    icon: '⏳',
    options: [
      { value: false, label: 'Hayır', cls: 'active-yes' },
      { value: true,  label: 'Evet',  cls: 'active-no' },
    ],
  },
  {
    key: 'keptPromises',
    label: 'Kendime verdiğim sözleri tuttum mu?',
    icon: '🤝',
    options: [
      { value: true,      label: 'Evet',   cls: 'active-yes' },
      { value: 'partial', label: 'Kısmen', cls: 'active-part' },
      { value: false,     label: 'Hayır',  cls: 'active-no' },
    ],
  },
  {
    key: 'tookCareOfSelf',
    label: 'Bugün kendime iyi baktım mı?',
    icon: '💚',
    options: [
      { value: true,      label: 'Evet',   cls: 'active-yes' },
      { value: 'partial', label: 'Kısmen', cls: 'active-part' },
      { value: false,     label: 'Hayır',  cls: 'active-no' },
    ],
  },
]

function ToggleQuestion({ question, value, onChange }) {
  return (
    <div className="card">
      <div className="card-title">{question.icon} {question.label}</div>
      <div className="toggle-group">
        {question.options.map(opt => {
          const isActive = value === opt.value
          return (
            <button
              key={String(opt.value)}
              className={`toggle-btn${isActive ? ` ${opt.cls}` : ''}`}
              onClick={() => onChange(isActive ? null : opt.value)}
            >
              {opt.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default function ReviewView({ selectedDate }) {
  const { entries, settings, todayStr, updateReview, openDate } = useAppStore()
  const date = selectedDate || todayStr

  if (!entries[date]) openDate(date)
  const entry = entries[date]
  if (!entry) return null

  const r = entry.review || {}
  const upd = (changes) => updateReview(date, changes)

  const summaryLines = generateReviewSummary(entry, settings.waterGoalMl)
  const pct = getCompletionRate(entry)
  const waterTotal = getWaterTotal(entry)
  const waterPct = settings.waterGoalMl
    ? Math.round((waterTotal / settings.waterGoalMl) * 100)
    : 0

  return (
    <div className="view">
      <div className="view-header">
        <div className="date-label">{formatDate(date)}</div>
        <div className="h1" style={{ marginBottom: 6 }}>Günlük Değerlendirme</div>
        <div className="muted">Dürüst öz-değerlendirme uzun vadeli disiplin inşa eder.</div>
      </div>

      {/* Anlık istatistik özeti */}
      <div className="stat-grid" style={{ marginBottom: 24 }}>
        <div className="stat-card">
          <div className="stat-label">Görevler</div>
          <div className="stat-value" style={{ color: pct >= 80 ? 'var(--green)' : pct >= 50 ? 'var(--amber)' : 'var(--red)' }}>
            %{pct}
          </div>
          <div className="stat-sub">{entry.tasks.filter(t => t.completed).length}/{entry.tasks.length} tamamlandı</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Su</div>
          <div className="stat-value" style={{ color: waterPct >= 100 ? 'var(--green)' : 'var(--blue)' }}>
            {(waterTotal / 1000).toFixed(1)}L
          </div>
          <div className="stat-sub">Hedefin %{waterPct}'i</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Ruh Hali</div>
          <div className="stat-value">{entry.journal?.mood || '—'}</div>
          <div className="stat-sub">{entry.journal?.mood ? '/10' : 'puanlanmadı'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Üretkenlik</div>
          <div className="stat-value">{entry.journal?.productivity || '—'}</div>
          <div className="stat-sub">{entry.journal?.productivity ? '/10' : 'puanlanmadı'}</div>
        </div>
      </div>

      {/* Sorular */}
      <div className="gap-12" style={{ marginBottom: 24 }}>
        {QUESTIONS.map(q => (
          <ToggleQuestion
            key={q.key}
            question={q}
            value={r[q.key] ?? null}
            onChange={val => upd({ [q.key]: val })}
          />
        ))}

        {/* Ek notlar */}
        <div className="card">
          <div className="card-title">💬 Ek Notlar</div>
          <textarea
            className="input"
            placeholder="Bugün hakkında eklemek istediğin başka bir şey var mı?"
            value={r.notes || ''}
            onChange={e => upd({ notes: e.target.value })}
            style={{ minHeight: 80 }}
          />
        </div>
      </div>

      {/* Otomatik oluşturulan özet */}
      <div className="section">
        <div className="h3" style={{ marginBottom: 12 }}>📋 Gün Özeti</div>
        {summaryLines.length > 0 ? (
          <div className="review-summary">
            {summaryLines.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </div>
        ) : (
          <div className="card-sm muted">Özet oluşturmak için görevlerini ve günlüğünü tamamla.</div>
        )}
      </div>

      <div className="muted" style={{ fontSize: 12, textAlign: 'center', marginTop: 8 }}>
        Değerlendirmen otomatik olarak kaydedilir.
      </div>
    </div>
  )
}
