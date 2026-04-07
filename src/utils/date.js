const TR_DAYS = ['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi']
const TR_MONTHS = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık']

export function today() {
  return new Date().toISOString().slice(0, 10)
}

export function formatDate(dateStr) {
  const d = new Date(dateStr + 'T12:00:00')
  return `${TR_DAYS[d.getDay()]}, ${d.getDate()} ${TR_MONTHS[d.getMonth()]} ${d.getFullYear()}`
}

export function formatDateShort(dateStr) {
  const d = new Date(dateStr + 'T12:00:00')
  return `${d.getDate()} ${TR_MONTHS[d.getMonth()].slice(0, 3)}`
}

export function formatDateMini(dateStr) {
  const d = new Date(dateStr + 'T12:00:00')
  return `${TR_DAYS[d.getDay()].slice(0, 3)}, ${d.getDate()} ${TR_MONTHS[d.getMonth()].slice(0, 3)}`
}

export function formatTime(isoStr) {
  return new Date(isoStr).toLocaleTimeString('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function getDayLabel(dateStr) {
  const t = today()
  if (dateStr === t) return 'Bugün'
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  if (dateStr === yesterday.toISOString().slice(0, 10)) return 'Dün'
  return formatDateShort(dateStr)
}

export function getLast7Days() {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (6 - i))
    return d.toISOString().slice(0, 10)
  })
}

export function getLast30Days() {
  return Array.from({ length: 30 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (29 - i))
    return d.toISOString().slice(0, 10)
  })
}

export function getMonthDays(year, month) {
  const firstDay = new Date(year, month, 1)
  const lastDay  = new Date(year, month + 1, 0)
  const days = []
  // Haftanın başına kadar boş hücreler (Pazar = 0)
  for (let i = 0; i < firstDay.getDay(); i++) days.push(null)
  for (let d = 1; d <= lastDay.getDate(); d++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    days.push(dateStr)
  }
  return days
}

export function isFuture(dateStr) {
  return dateStr > today()
}
