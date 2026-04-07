import {
  BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine,
} from 'recharts'
import { useAppStore } from '../App'
import {
  getCompletionRate, getWaterTotal,
  calcStreak, calcBestStreak,
  calcWaterStreak, calcJournalStreak,
  avgOf,
} from '../utils/stats'
import { getLast7Days, getLast30Days, formatDateShort } from '../utils/date'

const TOOLTIP_STYLE = {
  background: '#1f1f28',
  border: '1px solid #2c2c38',
  borderRadius: 8,
  color: '#f2f2f5',
  fontSize: 12,
}

function StreakCard({ icon, count, label, best, color }) {
  return (
    <div className="streak-card">
      <div className="streak-icon">{icon}</div>
      <div>
        <div className="streak-num" style={{ color }}>{count}</div>
        <div className="streak-label">{label}</div>
        {best !== undefined && (
          <div style={{ fontSize: 11, color: 'var(--text-2)', marginTop: 2 }}>En iyi: {best} gün</div>
        )}
      </div>
    </div>
  )
}

export default function StatsView() {
  const { entries, settings } = useAppStore()

  const last7  = getLast7Days()
  const last30 = getLast30Days()
  const allDates = Object.keys(entries).sort()

  // Seriler
  const taskStreak    = calcStreak(entries, allDates, settings.streakThreshold)
  const taskBest      = calcBestStreak(entries, allDates, settings.streakThreshold)
  const waterStreak   = calcWaterStreak(entries, allDates, settings.waterGoalMl)
  const journalStreak = calcJournalStreak(entries, allDates)

  // Son 7 gün grafik verisi
  const last7Data = last7.map(d => {
    const e = entries[d]
    return {
      date: formatDateShort(d),
      gorevler: getCompletionRate(e),
      su: e && settings.waterGoalMl ? Math.round((getWaterTotal(e) / settings.waterGoalMl) * 100) : 0,
    }
  })

  // Son 30 gün ruh hali / enerji / üretkenlik
  const ratingData = last30
    .filter(d => {
      const j = entries[d]?.journal
      return j && (j.mood || j.energy || j.productivity)
    })
    .map(d => {
      const j = entries[d].journal
      return {
        date: formatDateShort(d),
        ruhHali: j.mood || null,
        enerji: j.energy || null,
        uretkenlik: j.productivity || null,
      }
    })

  // Özet istatistikler
  const completedDays   = allDates.filter(d => entries[d]?.tasks.length > 0)
  const avgCompletion   = avgOf(completedDays.map(d => getCompletionRate(entries[d])))
  const avgWater        = avgOf(allDates.map(d => getWaterTotal(entries[d])))
  const waterGoalDays   = allDates.filter(d => getWaterTotal(entries[d]) >= settings.waterGoalMl).length
  const avgMood         = avgOf(allDates.map(d => entries[d]?.journal?.mood || 0).filter(v => v > 0))
  const avgProductivity = avgOf(allDates.map(d => entries[d]?.journal?.productivity || 0).filter(v => v > 0))
  const totalTasks      = allDates.reduce((s, d) => s + (entries[d]?.tasks.filter(t => t.completed).length || 0), 0)
  const thisWeekTasks   = last7.reduce((s, d) => s + (entries[d]?.tasks.filter(t => t.completed).length || 0), 0)

  // Odaklanılacak alan (kural tabanlı)
  function topImprovementArea() {
    const recent = last7.map(d => entries[d]).filter(Boolean)
    if (!recent.length) return null
    const taskAvg  = avgOf(recent.map(e => getCompletionRate(e)))
    const waterAvg = avgOf(recent.map(e => settings.waterGoalMl ? Math.round((getWaterTotal(e) / settings.waterGoalMl) * 100) : 0))
    const journalFilled = recent.filter(e => e.journal?.generalNotes || e.journal?.wentWell).length
    if (taskAvg < 60)       return { area: 'Görev Tamamlama', note: `Bu hafta görev tamamlama ortalamanız %${taskAvg}. Şablon sayısını azaltmayı dene.` }
    if (waterAvg < 70)      return { area: 'Hidrasyon', note: `Su hedefinin yalnızca %${waterAvg}'sine ulaşıyorsun. Yanında bir bardak su bulundur.` }
    if (journalFilled < 4)  return { area: 'Günlük Yansıma', note: `Bu hafta yalnızca ${journalFilled}/7 günde günlük girişi yapıldı. Tutarlılık önemli.` }
    return { area: 'Bu hafta odak alanı yok', note: 'Tüm takip edilen alanlarda iyi performans gösteriyorsun. Momentumu koru.' }
  }

  const improvement = topImprovementArea()

  return (
    <div className="view">
      <div className="view-header">
        <div className="h1" style={{ marginBottom: 6 }}>İstatistikler</div>
        <div className="muted">Zamanla ilerlemenizi takip et. {allDates.length} kayıtlı günden veri.</div>
      </div>

      {allDates.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📊</div>
          <p>Henüz veri yok. İstatistiklerin burada görünmesi için uygulamayı her gün kullan.</p>
        </div>
      ) : (
        <>
          {/* Seriler */}
          <div className="section">
            <div className="h3" style={{ marginBottom: 14 }}>🔥 Seriler</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12 }}>
              <StreakCard
                icon="⚡"
                count={taskStreak}
                label={`Görev serisi (≥%${settings.streakThreshold})`}
                best={taskBest}
                color="var(--accent-2)"
              />
              <StreakCard
                icon="💧"
                count={waterStreak}
                label="Su hedefi serisi"
                color="var(--blue)"
              />
              <StreakCard
                icon="📓"
                count={journalStreak}
                label="Günlük yazma serisi"
                color="var(--purple)"
              />
            </div>
          </div>

          {/* Özet istatistikler */}
          <div className="section">
            <div className="h3" style={{ marginBottom: 14 }}>📈 Genel Bakış</div>
            <div className="stat-grid">
              <div className="stat-card">
                <div className="stat-label">Bu Hafta Görev</div>
                <div className="stat-value">{thisWeekTasks}</div>
                <div className="stat-sub">tamamlandı</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Toplam Tamamlanan</div>
                <div className="stat-value">{totalTasks}</div>
                <div className="stat-sub">tüm zamanlar</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Ort. Tamamlama</div>
                <div className="stat-value">%{avgCompletion}</div>
                <div className="stat-sub">aktif gün başına</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Ort. Su</div>
                <div className="stat-value">{(avgWater / 1000).toFixed(1)}L</div>
                <div className="stat-sub">günlük</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Su Hedefi Günleri</div>
                <div className="stat-value">{waterGoalDays}</div>
                <div className="stat-sub">hedef tamamlandı</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Ort. Ruh Hali</div>
                <div className="stat-value">{avgMood || '—'}</div>
                <div className="stat-sub">{avgMood ? '/10' : 'veri yok'}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Ort. Üretkenlik</div>
                <div className="stat-value">{avgProductivity || '—'}</div>
                <div className="stat-sub">{avgProductivity ? '/10' : 'veri yok'}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Takip Edilen Gün</div>
                <div className="stat-value">{allDates.length}</div>
                <div className="stat-sub">toplam</div>
              </div>
            </div>
          </div>

          {/* Görev + Su grafiği */}
          <div className="section">
            <div className="h3" style={{ marginBottom: 14 }}>Son 7 Gün — Görev & Su</div>
            <div className="card">
              <div className="chart-wrap" style={{ height: 220 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={last7Data} barGap={4}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--text-2)' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: 'var(--text-2)' }} axisLine={false} tickLine={false} domain={[0, 100]} unit="%" />
                    <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'rgba(255,255,255,0.03)' }} formatter={(v) => [`%${v}`]} />
                    <ReferenceLine
                      y={settings.streakThreshold}
                      stroke="var(--accent)"
                      strokeDasharray="4 3"
                      label={{ value: `%${settings.streakThreshold}`, fill: 'var(--accent-2)', fontSize: 10 }}
                    />
                    <Bar dataKey="gorevler" name="Görevler" fill="var(--accent)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="su" name="Su Hedefi" fill="var(--blue)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="row mt-8" style={{ gap: 16, justifyContent: 'center' }}>
                {[
                  { color: 'var(--accent)', label: 'Görevler' },
                  { color: 'var(--blue)',   label: 'Su Hedefi %' },
                ].map(l => (
                  <div key={l.label} className="row" style={{ gap: 6 }}>
                    <span style={{ width: 10, height: 10, borderRadius: 2, background: l.color, display: 'inline-block' }} />
                    <span style={{ fontSize: 12, color: 'var(--text-2)' }}>{l.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Ruh hali / Enerji / Üretkenlik trendi */}
          {ratingData.length > 1 && (
            <div className="section">
              <div className="h3" style={{ marginBottom: 14 }}>Ruh Hali & Enerji Trendi</div>
              <div className="card">
                <div className="chart-wrap" style={{ height: 220 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={ratingData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--text-2)' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 11, fill: 'var(--text-2)' }} axisLine={false} tickLine={false} domain={[0, 10]} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ stroke: 'var(--border)' }} />
                      <Line type="monotone" dataKey="ruhHali"    name="Ruh Hali"   stroke="var(--green)"    strokeWidth={2} dot={{ r: 3, fill: 'var(--green)' }}    connectNulls />
                      <Line type="monotone" dataKey="enerji"     name="Enerji"      stroke="var(--amber)"    strokeWidth={2} dot={{ r: 3, fill: 'var(--amber)' }}    connectNulls />
                      <Line type="monotone" dataKey="uretkenlik" name="Üretkenlik"  stroke="var(--accent-2)" strokeWidth={2} dot={{ r: 3, fill: 'var(--accent-2)' }} connectNulls />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <div className="row mt-8" style={{ gap: 16, justifyContent: 'center' }}>
                  {[
                    { color: 'var(--green)',    label: 'Ruh Hali' },
                    { color: 'var(--amber)',    label: 'Enerji' },
                    { color: 'var(--accent-2)', label: 'Üretkenlik' },
                  ].map(l => (
                    <div key={l.label} className="row" style={{ gap: 6 }}>
                      <span style={{ width: 10, height: 10, borderRadius: 2, background: l.color, display: 'inline-block' }} />
                      <span style={{ fontSize: 12, color: 'var(--text-2)' }}>{l.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Odak alanı */}
          {improvement && (
            <div className="section">
              <div className="h3" style={{ marginBottom: 12 }}>🔦 Bu Haftanın Odak Alanı</div>
              <div className="card-sm" style={{ borderColor: 'var(--accent-border)', background: 'var(--accent-dim)' }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--accent-2)', marginBottom: 6 }}>
                  {improvement.area}
                </div>
                <div style={{ fontSize: 13.5, color: 'var(--text-0)', lineHeight: 1.6 }}>
                  {improvement.note}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
