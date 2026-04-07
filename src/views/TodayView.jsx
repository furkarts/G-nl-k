import { useState, useEffect } from 'react'
import { useAppStore } from '../App'
import ProgressBar from '../components/ProgressBar'
import { formatDate, formatTime } from '../utils/date'
import { getCompletionRate, getWaterTotal } from '../utils/stats'

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Günaydın'
  if (h < 17) return 'İyi günler'
  return 'İyi akşamlar'
}

function pctColor(p) {
  if (p >= 80) return 'c-green'
  if (p >= 50) return 'c-amber'
  return 'c-red'
}

function MotivationalLine({ pct }) {
  if (pct === 100) return <span className="badge badge-green">🏆 Mükemmel gün</span>
  if (pct >= 80)  return <span className="badge badge-green">💪 Yolunda gidiyor</span>
  if (pct >= 50)  return <span className="badge badge-amber">📈 Devam et</span>
  if (pct > 0)    return <span className="badge badge-red">🎯 Odaklanma gerekiyor</span>
  return <span className="badge" style={{ background: 'var(--bg-3)', color: 'var(--text-2)' }}>Güne başla</span>
}

// ── Görev öğesi ──────────────────────────────────────────────────
function TaskItem({ task, date, onToggle, onNoteChange, onDelete }) {
  const [showNote, setShowNote] = useState(!!task.note)

  return (
    <div className={`check-wrap${task.completed ? ' done' : ''}`}>
      <button
        className={`check-box${task.completed ? ' checked' : ''}`}
        onClick={onToggle}
        aria-label="Görevi işaretle"
      >
        {task.completed && '✓'}
      </button>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="row-between">
          <span className={`task-title${task.completed ? ' done' : ''}`}>{task.title}</span>
          <div className="row">
            {task.isOneTime && (
              <span className="badge badge-blue" style={{ fontSize: 10, padding: '2px 7px' }}>tek seferlik</span>
            )}
            <button
              className="btn-icon"
              style={{ fontSize: 12, color: 'var(--text-2)' }}
              onClick={() => setShowNote(p => !p)}
              title="Not ekle"
            >
              📝
            </button>
            {task.isOneTime && (
              <button className="btn-icon danger" onClick={onDelete} title="Görevi kaldır">✕</button>
            )}
          </div>
        </div>
        {showNote && (
          <input
            className="task-note-input"
            placeholder="Kısa bir not ekle…"
            value={task.note}
            onChange={e => onNoteChange(e.target.value)}
          />
        )}
      </div>
    </div>
  )
}

// ── Su takip ─────────────────────────────────────────────────────
function WaterTracker({ entry, date, onAdd, onDelete, goalMl }) {
  const [custom, setCustom] = useState('')
  const total = getWaterTotal(entry)
  const pct = goalMl ? Math.min(100, Math.round((total / goalMl) * 100)) : 0
  const remaining = Math.max(0, goalMl - total)
  const QUICK = [200, 250, 500, 1000]

  function handleCustomAdd() {
    const v = parseInt(custom)
    if (v > 0 && v <= 5000) { onAdd(v); setCustom('') }
  }

  return (
    <div className="card">
      <div className="card-title">💧 Su Tüketimi</div>

      {/* Özet */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginBottom: 14 }}>
        {[
          { label: 'Tüketilen', val: `${(total / 1000).toFixed(2)}L`, sub: `${total} ml` },
          { label: 'Kalan', val: `${(remaining / 1000).toFixed(2)}L`, sub: remaining === 0 ? '🎉 Hedef tamam!' : `${remaining} ml` },
          { label: 'Hedef', val: `${(goalMl / 1000).toFixed(1)}L`, sub: `%${pct} tamamlandı` },
        ].map(s => (
          <div key={s.label} className="card-sm" style={{ padding: '10px 12px' }}>
            <div className="stat-label">{s.label}</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-0)' }}>{s.val}</div>
            <div className="stat-sub">{s.sub}</div>
          </div>
        ))}
      </div>

      <ProgressBar pct={pct} color="water" height={10} />

      {/* Hızlı ekle */}
      <div className="water-quick mt-12">
        {QUICK.map(ml => (
          <button key={ml} className="btn btn-ghost btn-sm" onClick={() => onAdd(ml)}>
            +{ml} ml
          </button>
        ))}
      </div>

      {/* Özel miktar */}
      <div className="row mt-8">
        <input
          className="input"
          type="number"
          min="1"
          max="5000"
          placeholder="Özel ml…"
          value={custom}
          onChange={e => setCustom(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleCustomAdd()}
          style={{ maxWidth: 160 }}
        />
        <button className="btn btn-primary btn-sm" onClick={handleCustomAdd}>Ekle</button>
      </div>

      {/* Geçmiş girişler */}
      {entry?.waterEntries?.length > 0 && (
        <div className="mt-12">
          <div className="label" style={{ marginBottom: 6 }}>Bugünkü girişler</div>
          <div className="gap-8">
            {[...(entry.waterEntries || [])].reverse().map(w => (
              <div key={w.id} className="water-entry-row">
                <span style={{ fontWeight: 600 }}>+{w.amount} ml</span>
                <span className="muted">{formatTime(w.time)}</span>
                <button className="btn-icon danger" onClick={() => onDelete(w.id)}>✕</button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ── Ana görünüm ───────────────────────────────────────────────────
export default function TodayView({ selectedDate, onDateSelect }) {
  const {
    entries, settings, templates, todayStr,
    updateTask, addOneTimeTask, deleteTask,
    addWater, deleteWater, updateJournal,
    openDate, syncTemplatesToDate,
  } = useAppStore()

  const date = selectedDate || todayStr
  const isToday = date === todayStr

  if (!entries[date]) openDate(date)

  // Auto-sync: when Today view mounts for the current day, pull in any
  // templates that were added after this day's entry was first created.
  useEffect(() => {
    if (isToday) syncTemplatesToDate(date)
  }, [date, isToday]) // eslint-disable-line react-hooks/exhaustive-deps

  const entry = entries[date]
  if (!entry) return null

  // How many active templates are missing from this day's tasks
  const missingCount = templates.filter(t =>
    t.active && !entry.tasks.some(task => task.templateId === t.id)
  ).length

  const pct = getCompletionRate(entry)
  const completed = entry.tasks.filter(t => t.completed).length
  const total = entry.tasks.length
  const [newTask, setNewTask] = useState('')

  const addTask = () => {
    if (newTask.trim()) { addOneTimeTask(date, newTask); setNewTask('') }
  }

  const visibleTasks = settings.hideCompletedTasks
    ? entry.tasks.filter(t => !t.completed)
    : entry.tasks

  return (
    <div className="view">
      {/* Ana başlık */}
      <div className="today-hero">
        <div className="today-greeting">{isToday ? getGreeting() : 'Geçmiş güne bakıyorsun'}</div>
        <div className="today-date">{formatDate(date)}</div>
        <div className="today-meta">
          <MotivationalLine pct={pct} />
          <span className="muted">{completed}/{total} görev</span>
        </div>
        <div className="completion-row">
          <div className={`completion-pct ${pctColor(pct)}`}>%{pct}</div>
          <div style={{ flex: 1 }}>
            <ProgressBar
              pct={pct}
              color={pct >= 80 ? 'green' : pct >= 50 ? 'amber' : 'accent'}
              height={10}
            />
            <div className="mt-4 muted" style={{ fontSize: 12 }}>
              {total === 0
                ? 'Henüz görev yok — Görev Şablonları bölümünden ekle'
                : `${total - completed} görev kaldı`}
            </div>
          </div>
        </div>
      </div>

      {/* Görev listesi */}
      <div className="section">
        <div className="section-header">
          <div className="h3">Görevler</div>
          <div className="row" style={{ gap: 8 }}>
            {missingCount > 0 && (
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => syncTemplatesToDate(date)}
                title="Şablonlardan eksik görevleri ekle"
              >
                ＋ {missingCount} şablon ekle
              </button>
            )}
            {settings.hideCompletedTasks && completed > 0 && (
              <span className="badge badge-accent">{completed} gizlendi</span>
            )}
          </div>
        </div>

        {entry.tasks.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <p>Bugün için görev yok. <strong>Görev Şablonları</strong>'na tekrar eden görevler ekle<br />ya da aşağıdan tek seferlik görev ekle.</p>
          </div>
        ) : (
          <div className="task-list">
            {visibleTasks.map(task => (
              <TaskItem
                key={task.id}
                task={task}
                date={date}
                onToggle={() => updateTask(date, task.id, { completed: !task.completed })}
                onNoteChange={note => updateTask(date, task.id, { note })}
                onDelete={() => deleteTask(date, task.id)}
              />
            ))}
          </div>
        )}

        {/* Tek seferlik görev ekle */}
        <div className="row mt-12">
          <input
            className="input"
            placeholder="Bugüne özel tek seferlik görev ekle…"
            value={newTask}
            onChange={e => setNewTask(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addTask()}
          />
          <button className="btn btn-ghost btn-sm" style={{ flexShrink: 0 }} onClick={addTask}>Ekle</button>
        </div>
      </div>

      {/* Su takip */}
      <div className="section">
        <WaterTracker
          entry={entry}
          date={date}
          onAdd={ml => addWater(date, ml)}
          onDelete={id => deleteWater(date, id)}
          goalMl={settings.waterGoalMl}
        />
      </div>

      {/* Hızlı not */}
      <div className="section">
        <div className="card">
          <div className="card-title">✏️ Hızlı Not</div>
          <textarea
            className="input"
            style={{ minHeight: 100 }}
            placeholder="Bugün aklına takılan bir düşünce, hatırlatma ya da gözlem…"
            value={entry.journal?.generalNotes || ''}
            onChange={e => updateJournal(date, { generalNotes: e.target.value })}
          />
          <div className="mt-8 muted" style={{ fontSize: 12 }}>
            Bu not günlüğüne kaydedilir. Tam değerlendirme için <strong>Günlük</strong> bölümüne git.
          </div>
        </div>
      </div>
    </div>
  )
}
