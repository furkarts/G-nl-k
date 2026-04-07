import { useState } from 'react'
import { useAppStore } from '../App'
import ProgressBar from '../components/ProgressBar'
import { getMonthDays, formatDate, formatTime, today, isFuture } from '../utils/date'
import { getCompletionRate, getWaterTotal } from '../utils/stats'

const MONTHS = [
  'Ocak','Şubat','Mart','Nisan','Mayıs','Haziran',
  'Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık',
]
const DAYS = ['Paz','Pzt','Sal','Çar','Per','Cum','Cmt']

function dotClass(entry) {
  if (!entry || !entry.tasks.length) return 'gray'
  const pct = getCompletionRate(entry)
  if (pct >= 80) return 'green'
  if (pct >= 40) return 'amber'
  return 'red'
}

export default function HistoryView() {
  const { entries, settings } = useAppStore()
  const now = new Date()
  const [year, setYear]     = useState(now.getFullYear())
  const [month, setMonth]   = useState(now.getMonth())
  const [selected, setSelected] = useState(null)
  const todayStr = today()

  const days = getMonthDays(year, month)

  function prevMonth() {
    if (month === 0) { setMonth(11); setYear(y => y - 1) }
    else setMonth(m => m - 1)
  }
  function nextMonth() {
    if (month === 11) { setMonth(0); setYear(y => y + 1) }
    else setMonth(m => m + 1)
  }

  const selEntry = selected ? entries[selected] : null

  return (
    <div className="view">
      <div className="view-header">
        <div className="h1" style={{ marginBottom: 6 }}>Geçmiş</div>
        <div className="muted">Geçmiş herhangi bir günü incele. Detaylar için bir tarihe tıkla.</div>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        {/* Ay navigasyonu */}
        <div className="month-nav">
          <button className="btn-icon" onClick={prevMonth}>‹</button>
          <div className="month-nav-label">{MONTHS[month]} {year}</div>
          <button
            className="btn-icon"
            onClick={nextMonth}
            disabled={year === now.getFullYear() && month === now.getMonth()}
          >
            ›
          </button>
        </div>

        {/* Gün isimleri */}
        <div className="cal-grid" style={{ marginBottom: 4 }}>
          {DAYS.map(d => <div key={d} className="cal-day-label">{d}</div>)}
        </div>

        {/* Takvim hücreleri */}
        <div className="cal-grid">
          {days.map((dateStr, i) => {
            if (!dateStr) return <div key={`e${i}`} className="cal-cell empty" />
            const future = isFuture(dateStr) && dateStr !== todayStr
            const entry  = entries[dateStr]
            const dc     = future ? 'gray' : dotClass(entry)
            const isToday = dateStr === todayStr

            return (
              <button
                key={dateStr}
                className={`cal-cell${future ? ' future' : ''}${isToday ? ' today-cell' : ''}${selected === dateStr ? ' selected' : ''}`}
                onClick={() => !future && setSelected(s => s === dateStr ? null : dateStr)}
                disabled={future}
                title={dateStr}
              >
                {new Date(dateStr + 'T12:00:00').getDate()}
                {entry && !future && <span className={`cal-dot ${dc}`} />}
              </button>
            )
          })}
        </div>

        {/* Açıklama */}
        <div className="row" style={{ marginTop: 14, gap: 14, flexWrap: 'wrap' }}>
          {[
            { cls: 'green', text: '≥%80 görev' },
            { cls: 'amber', text: '%40–79' },
            { cls: 'red',   text: '<%40' },
            { cls: 'gray',  text: 'Veri yok' },
          ].map(l => (
            <div key={l.cls} className="row" style={{ gap: 5 }}>
              <span className={`cal-dot ${l.cls}`} style={{ position: 'static', transform: 'none', width: 8, height: 8, display: 'inline-block', borderRadius: '50%' }} />
              <span style={{ fontSize: 11, color: 'var(--text-2)' }}>{l.text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Gün detayı */}
      {selected && (
        <div>
          <div className="h3" style={{ marginBottom: 14 }}>
            {formatDate(selected)}
          </div>

          {!selEntry ? (
            <div className="empty-state">
              <div className="empty-icon">📭</div>
              <p>Bu gün için kayıtlı veri yok.</p>
            </div>
          ) : (
            <div className="gap-16">
              {/* Görev özeti */}
              <div className="card">
                <div className="card-title">✅ Görevler — %{getCompletionRate(selEntry)} tamamlandı</div>
                <ProgressBar pct={getCompletionRate(selEntry)} color="green" height={8} />
                <div className="gap-8 mt-12">
                  {selEntry.tasks.length === 0 ? (
                    <div className="muted">Görev kaydı yok.</div>
                  ) : selEntry.tasks.map(t => (
                    <div key={t.id} className="row" style={{ gap: 8 }}>
                      <span style={{ fontSize: 14, color: t.completed ? 'var(--green)' : 'var(--text-2)', fontWeight: 500 }}>
                        {t.completed ? '✓' : '○'} {t.title}
                      </span>
                      {t.isOneTime && <span className="badge badge-blue" style={{ fontSize: 10 }}>tek seferlik</span>}
                    </div>
                  ))}
                </div>
              </div>

              {/* Su özeti */}
              <div className="card">
                <div className="card-title">💧 Su — {(getWaterTotal(selEntry) / 1000).toFixed(2)}L</div>
                {selEntry.waterEntries?.length ? (
                  <>
                    <ProgressBar
                      pct={Math.min(100, Math.round((getWaterTotal(selEntry) / settings.waterGoalMl) * 100))}
                      color="water"
                      height={8}
                    />
                    <div className="gap-8 mt-12">
                      {selEntry.waterEntries.map(w => (
                        <div key={w.id} className="water-entry-row">
                          <span style={{ fontWeight: 600 }}>+{w.amount} ml</span>
                          <span className="muted">{formatTime(w.time)}</span>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="muted">Su girişi kaydı yok.</div>
                )}
              </div>

              {/* Günlük */}
              {selEntry.journal && (
                <div className="card">
                  <div className="card-title">📓 Günlük</div>
                  <div className="gap-12">
                    {[
                      { key: 'generalNotes', label: 'Notlar' },
                      { key: 'wentWell',     label: 'İyi gidenler' },
                      { key: 'struggled',    label: 'Zorluklar' },
                      { key: 'improve',      label: 'Geliştirilecekler' },
                    ].map(f => selEntry.journal[f.key] ? (
                      <div key={f.key}>
                        <div className="label" style={{ marginBottom: 4 }}>{f.label}</div>
                        <div style={{ fontSize: 13.5, color: 'var(--text-0)', lineHeight: 1.7 }}>
                          {selEntry.journal[f.key]}
                        </div>
                      </div>
                    ) : null)}

                    {(selEntry.journal.mood || selEntry.journal.energy || selEntry.journal.productivity) > 0 && (
                      <div className="row" style={{ gap: 16, flexWrap: 'wrap' }}>
                        {[
                          { label: 'Ruh Hali',    val: selEntry.journal.mood },
                          { label: 'Enerji',       val: selEntry.journal.energy },
                          { label: 'Üretkenlik',   val: selEntry.journal.productivity },
                        ].filter(r => r.val > 0).map(r => (
                          <div key={r.label}>
                            <div className="stat-label">{r.label}</div>
                            <div style={{ fontSize: 20, fontWeight: 700 }}>
                              {r.val}<span style={{ fontSize: 12, color: 'var(--text-2)' }}>/10</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Değerlendirme */}
              {selEntry.review && (
                <div className="card">
                  <div className="card-title">🔍 Öz Değerlendirme</div>
                  <div className="gap-8">
                    {[
                      { key: 'stayedDisciplined', label: 'Disiplinli kaldı' },
                      { key: 'wastedTime',         label: 'Zaman kaybetti' },
                      { key: 'keptPromises',        label: 'Sözlerini tuttu' },
                      { key: 'tookCareOfSelf',      label: 'Kendine baktı' },
                    ].map(q => {
                      const v = selEntry.review[q.key]
                      if (v === null || v === undefined) return null
                      const cls  = v === true ? 'badge-green' : v === false ? 'badge-red' : 'badge-amber'
                      const text = v === true ? 'Evet' : v === false ? 'Hayır' : 'Kısmen'
                      return (
                        <div key={q.key} className="row-between">
                          <span style={{ fontSize: 13, color: 'var(--text-1)' }}>{q.label}</span>
                          <span className={`badge ${cls}`}>{text}</span>
                        </div>
                      )
                    })}
                    {selEntry.review.notes && (
                      <div style={{ fontSize: 13, color: 'var(--text-1)', marginTop: 4, fontStyle: 'italic' }}>
                        "{selEntry.review.notes}"
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
