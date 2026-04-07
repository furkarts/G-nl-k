import { useState, useCallback } from 'react'
import { today } from '../utils/date'

const KEYS = {
  TEMPLATES: 'dr_templates',
  ENTRIES: 'dr_entries',
  SETTINGS: 'dr_settings',
}

const DEFAULT_SETTINGS = {
  waterGoalMl: 2500,
  hideCompletedTasks: false,
  theme: 'dark',
  streakThreshold: 70,
}

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function persist(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // storage full — fail silently
  }
}

let _uidCounter = 0
function uid() {
  return `${Date.now().toString(36)}${(++_uidCounter).toString(36)}`
}

function blankJournal() {
  return { generalNotes: '', wentWell: '', struggled: '', improve: '', mood: 0, energy: 0, productivity: 0 }
}

function blankReview() {
  return { stayedDisciplined: null, wastedTime: null, keptPromises: null, tookCareOfSelf: null, notes: '' }
}

function createDailyEntry(date, templates) {
  return {
    date,
    tasks: templates
      .filter(t => t.active)
      .sort((a, b) => a.order - b.order)
      .map(t => ({
        id: uid(),
        templateId: t.id,
        title: t.title,
        completed: false,
        note: '',
        isOneTime: false,
      })),
    waterEntries: [],
    journal: blankJournal(),
    review: blankReview(),
    createdAt: new Date().toISOString(),
  }
}

function ensureTodayEntry(entries, templates) {
  const t = today()
  if (entries[t]) return entries
  return { ...entries, [t]: createDailyEntry(t, templates) }
}

export function useStore() {
  const [templates, setTemplatesRaw] = useState(() => load(KEYS.TEMPLATES, []))

  const [entries, setEntriesRaw] = useState(() => {
    const tmpl = load(KEYS.TEMPLATES, [])
    const loaded = load(KEYS.ENTRIES, {})
    const fixed = ensureTodayEntry(loaded, tmpl)
    if (fixed !== loaded) persist(KEYS.ENTRIES, fixed)
    return fixed
  })

  const [settings, setSettingsRaw] = useState(() => ({
    ...DEFAULT_SETTINGS,
    ...load(KEYS.SETTINGS, {}),
  }))

  // Wrappers that also persist
  const setTemplates = useCallback((updater) => {
    setTemplatesRaw(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater
      persist(KEYS.TEMPLATES, next)
      return next
    })
  }, [])

  const setEntries = useCallback((updater) => {
    setEntriesRaw(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater
      persist(KEYS.ENTRIES, next)
      return next
    })
  }, [])

  const setSettings = useCallback((updater) => {
    setSettingsRaw(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater
      persist(KEYS.SETTINGS, next)
      return next
    })
  }, [])

  // ── Templates ──────────────────────────────────────────────
  const addTemplate = useCallback((title) => {
    const newTpl = {
      id: uid(),
      title: title.trim(),
      order: 0, // will be fixed below
      active: true,
      createdAt: new Date().toISOString(),
    }

    setTemplates(prev => {
      newTpl.order = prev.length
      return [...prev, newTpl]
    })

    // Inject into today's entry so it appears immediately
    const todayDate = today()
    setEntries(prev => {
      const entry = prev[todayDate]
      if (!entry) return prev
      // Avoid duplicate if template was somehow already added
      const alreadyPresent = entry.tasks.some(t => t.templateId === newTpl.id)
      if (alreadyPresent) return prev
      return {
        ...prev,
        [todayDate]: {
          ...entry,
          tasks: [
            ...entry.tasks,
            { id: uid(), templateId: newTpl.id, title: newTpl.title, completed: false, note: '', isOneTime: false },
          ],
        },
      }
    })
  }, [setTemplates, setEntries])

  const updateTemplate = useCallback((id, changes) => {
    // Capture the template title before updating, needed if we're re-activating
    let capturedTitle = null
    setTemplates(prev => {
      if (changes.active === true) {
        const tpl = prev.find(t => t.id === id)
        if (tpl) capturedTitle = tpl.title
      }
      return prev.map(t => t.id === id ? { ...t, ...changes } : t)
    })

    // If a template is being activated, inject it into today's entry if missing
    if (changes.active === true) {
      const todayDate = today()
      setEntries(prev => {
        const entry = prev[todayDate]
        if (!entry) return prev
        const alreadyPresent = entry.tasks.some(t => t.templateId === id)
        if (alreadyPresent) return prev
        // capturedTitle may be null if template not found; fall back to empty string
        const title = capturedTitle || ''
        if (!title) return prev
        return {
          ...prev,
          [todayDate]: {
            ...entry,
            tasks: [
              ...entry.tasks,
              { id: uid(), templateId: id, title, completed: false, note: '', isOneTime: false },
            ],
          },
        }
      })
    }
  }, [setTemplates, setEntries])

  const deleteTemplate = useCallback((id) => {
    setTemplates(prev => prev.filter(t => t.id !== id))
  }, [setTemplates])

  const reorderTemplates = useCallback((fromIndex, toIndex) => {
    setTemplates(prev => {
      const arr = [...prev]
      const [moved] = arr.splice(fromIndex, 1)
      arr.splice(toIndex, 0, moved)
      return arr.map((t, i) => ({ ...t, order: i }))
    })
  }, [setTemplates])

  // ── Daily entries ──────────────────────────────────────────
  const openDate = useCallback((date) => {
    setEntries(prev => {
      if (prev[date]) return prev
      // Use current templates state via ref isn't possible cleanly here,
      // so we read from storage directly for historical consistency
      const tmpl = load(KEYS.TEMPLATES, [])
      return { ...prev, [date]: createDailyEntry(date, tmpl) }
    })
  }, [setEntries])

  const updateTask = useCallback((date, taskId, changes) => {
    setEntries(prev => {
      const entry = prev[date]
      if (!entry) return prev
      return {
        ...prev,
        [date]: { ...entry, tasks: entry.tasks.map(t => t.id === taskId ? { ...t, ...changes } : t) },
      }
    })
  }, [setEntries])

  const addOneTimeTask = useCallback((date, title) => {
    setEntries(prev => {
      const entry = prev[date]
      if (!entry) return prev
      return {
        ...prev,
        [date]: {
          ...entry,
          tasks: [
            ...entry.tasks,
            { id: uid(), templateId: null, title: title.trim(), completed: false, note: '', isOneTime: true },
          ],
        },
      }
    })
  }, [setEntries])

  // Merges all active templates into a date's entry, skipping already-present ones.
  // Used to fix days created before templates existed.
  const syncTemplatesToDate = useCallback((date) => {
    setEntries(prev => {
      const entry = prev[date]
      if (!entry) return prev
      const existingTemplateIds = new Set(entry.tasks.map(t => t.templateId).filter(Boolean))
      const tmpl = load(KEYS.TEMPLATES, [])
      const missing = tmpl
        .filter(t => t.active && !existingTemplateIds.has(t.id))
        .sort((a, b) => a.order - b.order)
      if (missing.length === 0) return prev
      return {
        ...prev,
        [date]: {
          ...entry,
          tasks: [
            ...entry.tasks,
            ...missing.map(t => ({
              id: uid(),
              templateId: t.id,
              title: t.title,
              completed: false,
              note: '',
              isOneTime: false,
            })),
          ],
        },
      }
    })
  }, [setEntries])

  const deleteTask = useCallback((date, taskId) => {
    setEntries(prev => {
      const entry = prev[date]
      if (!entry) return prev
      return { ...prev, [date]: { ...entry, tasks: entry.tasks.filter(t => t.id !== taskId) } }
    })
  }, [setEntries])

  // ── Water ──────────────────────────────────────────────────
  const addWater = useCallback((date, amount) => {
    setEntries(prev => {
      const entry = prev[date]
      if (!entry) return prev
      return {
        ...prev,
        [date]: {
          ...entry,
          waterEntries: [
            ...(entry.waterEntries || []),
            { id: uid(), amount: Number(amount), time: new Date().toISOString() },
          ],
        },
      }
    })
  }, [setEntries])

  const deleteWater = useCallback((date, waterId) => {
    setEntries(prev => {
      const entry = prev[date]
      if (!entry) return prev
      return {
        ...prev,
        [date]: { ...entry, waterEntries: entry.waterEntries.filter(w => w.id !== waterId) },
      }
    })
  }, [setEntries])

  // ── Journal ────────────────────────────────────────────────
  const updateJournal = useCallback((date, changes) => {
    setEntries(prev => {
      const entry = prev[date]
      if (!entry) return prev
      return { ...prev, [date]: { ...entry, journal: { ...entry.journal, ...changes } } }
    })
  }, [setEntries])

  // ── Review ─────────────────────────────────────────────────
  const updateReview = useCallback((date, changes) => {
    setEntries(prev => {
      const entry = prev[date]
      if (!entry) return prev
      return { ...prev, [date]: { ...entry, review: { ...entry.review, ...changes } } }
    })
  }, [setEntries])

  // ── Settings ───────────────────────────────────────────────
  const updateSettings = useCallback((changes) => {
    setSettings(prev => ({ ...prev, ...changes }))
  }, [setSettings])

  const resetAllData = useCallback(() => {
    Object.values(KEYS).forEach(k => localStorage.removeItem(k))
    setTemplatesRaw([])
    const fresh = { [today()]: createDailyEntry(today(), []) }
    persist(KEYS.ENTRIES, fresh)
    setEntriesRaw(fresh)
    setSettingsRaw(DEFAULT_SETTINGS)
  }, [])

  // ── Export / Import ────────────────────────────────────────
  const exportData = useCallback(() => {
    const data = {
      templates,
      entries,
      settings,
      exportedAt: new Date().toISOString(),
      version: 1,
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `daily-reset-${today()}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }, [templates, entries, settings])

  const importData = useCallback((raw) => {
    try {
      const data = typeof raw === 'string' ? JSON.parse(raw) : raw
      if (data.templates) setTemplates(data.templates)
      if (data.entries) {
        const fixed = ensureTodayEntry(data.entries, data.templates || templates)
        setEntries(fixed)
      }
      if (data.settings) setSettings(prev => ({ ...DEFAULT_SETTINGS, ...data.settings }))
      return true
    } catch {
      return false
    }
  }, [setTemplates, setEntries, setSettings, templates])

  return {
    templates,
    entries,
    settings,
    todayStr: today(),
    // Template ops
    addTemplate,
    updateTemplate,
    deleteTemplate,
    reorderTemplates,
    // Entry ops
    openDate,
    syncTemplatesToDate,
    updateTask,
    addOneTimeTask,
    deleteTask,
    // Water ops
    addWater,
    deleteWater,
    // Journal
    updateJournal,
    // Review
    updateReview,
    // Settings
    updateSettings,
    resetAllData,
    exportData,
    importData,
  }
}
