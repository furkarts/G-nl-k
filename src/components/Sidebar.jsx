const NAV = [
  { id: 'today',     icon: '⚡', label: 'Bugün' },
  { id: 'journal',   icon: '📓', label: 'Günlük' },
  { id: 'review',    icon: '🔍', label: 'Günlük Değerlendirme' },
  { id: 'history',   icon: '📅', label: 'Geçmiş' },
  { id: 'stats',     icon: '📊', label: 'İstatistikler' },
  { id: 'templates', icon: '🗂', label: 'Görev Şablonları' },
  { id: 'settings',  icon: '⚙️', label: 'Ayarlar' },
]

export default function Sidebar({ current, onNavigate, isOpen, onClose }) {
  return (
    <aside className={`sidebar${isOpen ? ' open' : ''}`}>
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">⚡</div>
        <div>
          <div className="sidebar-logo-text">Günlük Sıfırla</div>
          <span className="sidebar-logo-sub">Öz Gelişim</span>
        </div>
      </div>

      <div className="sidebar-section-label">Menü</div>

      {NAV.map(item => (
        <button
          key={item.id}
          className={`nav-item${current === item.id ? ' active' : ''}`}
          onClick={() => { onNavigate(item.id); onClose(); }}
        >
          <span className="nav-item-icon">{item.icon}</span>
          {item.label}
        </button>
      ))}

      <div className="sidebar-footer">
        Her gün en iyi versiyonunu inşa et.
      </div>
    </aside>
  )
}
