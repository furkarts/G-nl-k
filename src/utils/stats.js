export function getCompletionRate(entry) {
  if (!entry?.tasks?.length) return 0
  const done = entry.tasks.filter(t => t.completed).length
  return Math.round((done / entry.tasks.length) * 100)
}

export function getWaterTotal(entry) {
  if (!entry?.waterEntries?.length) return 0
  return entry.waterEntries.reduce((s, w) => s + w.amount, 0)
}

export function isJournalFilled(entry) {
  if (!entry?.journal) return false
  const j = entry.journal
  return !!(j.generalNotes || j.wentWell || j.struggled || j.improve)
}

export function calcStreak(entries, sortedDates, threshold = 70) {
  let streak = 0
  const desc = [...sortedDates].sort((a, b) => b.localeCompare(a))
  for (const date of desc) {
    const entry = entries[date]
    if (!entry || !entry.tasks.length) break
    if (getCompletionRate(entry) >= threshold) streak++
    else break
  }
  return streak
}

export function calcBestStreak(entries, sortedDates, threshold = 70) {
  let best = 0
  let current = 0
  const asc = [...sortedDates].sort()
  for (const date of asc) {
    const entry = entries[date]
    if (entry && entry.tasks.length && getCompletionRate(entry) >= threshold) {
      current++
      if (current > best) best = current
    } else {
      current = 0
    }
  }
  return best
}

export function calcWaterStreak(entries, sortedDates, goalMl) {
  let streak = 0
  const desc = [...sortedDates].sort((a, b) => b.localeCompare(a))
  for (const date of desc) {
    const entry = entries[date]
    if (!entry) break
    if (getWaterTotal(entry) >= goalMl) streak++
    else break
  }
  return streak
}

export function calcJournalStreak(entries, sortedDates) {
  let streak = 0
  const desc = [...sortedDates].sort((a, b) => b.localeCompare(a))
  for (const date of desc) {
    if (isJournalFilled(entries[date])) streak++
    else break
  }
  return streak
}

export function avgOf(values) {
  const valid = values.filter(v => v > 0)
  if (!valid.length) return 0
  return Math.round((valid.reduce((a, b) => a + b, 0) / valid.length) * 10) / 10
}

export function generateReviewSummary(entry, waterGoalMl) {
  if (!entry) return []
  const lines = []
  const rate       = getCompletionRate(entry)
  const waterTotal = getWaterTotal(entry)
  const waterPct   = waterGoalMl ? Math.round((waterTotal / waterGoalMl) * 100) : 0

  // Gorev tamamlama
  if (entry.tasks.length === 0) {
    lines.push("Bugün için görev belirlenmedi.")
  } else if (rate === 100) {
    lines.push("Bugün görevlerin tamamini tamamladin. Mukemmel bir disiplin.")
  } else if (rate >= 80) {
    lines.push(`Bugün görevlerin %${rate} tamamlandi. Güçlü bir çaba.`)
  } else if (rate >= 60) {
    lines.push(`Görevlerin %${rate} tamamlandi — saglam, ama büyüme için yer var.`)
  } else if (rate >= 40) {
    lines.push(`Görevlerin %${rate} tamamlandi. Yarin daha yüksegi hedefle.`)
  } else if (rate > 0) {
    lines.push(`Bugün yalnizca %${rate} görev tamamlandi. Seni neyin engelledigini düsün.`)
  } else {
    lines.push("Bugün hiçbir görev tamamlanmadi. Seni durduran ne oldu?")
  }

  // Su tüketimi
  if (waterGoalMl > 0) {
    if (waterTotal === 0) {
      lines.push("Bugün hiç su tüketimi kaydedilmedi.")
    } else if (waterPct >= 100) {
      lines.push(`Su hedefi tamamlandi: ${(waterTotal / 1000).toFixed(2)}L tüketildi.`)
    } else {
      lines.push(`Su tüketimi hedefinizin %${waterPct} (${(waterTotal / 1000).toFixed(2)}L / ${(waterGoalMl / 1000).toFixed(1)}L).`)
    }
  }

  // Günlük puanlar
  const mood         = entry.journal?.mood || 0
  const energy       = entry.journal?.energy || 0
  const productivity = entry.journal?.productivity || 0

  if (mood > 0 || energy > 0 || productivity > 0) {
    const parts = []
    if (mood > 0)         parts.push(`ruh hali ${mood}/10`)
    if (energy > 0)       parts.push(`enerji ${energy}/10`)
    if (productivity > 0) parts.push(`üretkenlik ${productivity}/10`)
    lines.push(`Öz puanlarin: ${parts.join(', ')}.`)
  }

  if (entry.journal?.struggled) {
    lines.push("Bir zorluk not etmissin. Bu farkindaliği yarin daha iyi planlamak için kullan.")
  }

  // Degerlendirme sorulari
  const r = entry.review
  if (r) {
    const positives = [r.stayedDisciplined === true, r.keptPromises === true, r.tookCareOfSelf === true].filter(Boolean).length
    const negatives = [r.stayedDisciplined === false, r.keptPromises === false, r.tookCareOfSelf === false].filter(Boolean).length
    if (positives > negatives && positives > 0) {
      lines.push("Öz degerlendirmen genel olarak olumlu bir günü yansıtıyor.")
    } else if (negatives > positives && negatives > 0) {
      lines.push("Öz degerlendirmen yarin dikkat edilmesi gereken alanlara isaret ediyor.")
    }
    if (r.wastedTime === true) {
      lines.push("Bugün zaman kaybettigini kabul ettin — bu dürüstlük degisimin ilk adimi.")
    }
  }

  return lines
}
