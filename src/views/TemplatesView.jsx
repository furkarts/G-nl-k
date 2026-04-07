import { useState } from 'react'
import { useAppStore } from '../App'
import Modal from '../components/Modal'

function TemplateItem({ template, onToggle, onEdit, onDelete, onMoveUp, onMoveDown, isFirst, isLast }) {
  return (
    <div className={`template-item${!template.active ? ' inactive' : ''}`}>
      {/* Sıralama kontrolleri */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <button className="btn-icon" style={{ fontSize: 10, padding: 2 }} onClick={onMoveUp} disabled={isFirst}>▲</button>
        <button className="btn-icon" style={{ fontSize: 10, padding: 2 }} onClick={onMoveDown} disabled={isLast}>▼</button>
      </div>

      <span className={`template-dot ${template.active ? 'on' : 'off'}`} />

      <span style={{ flex: 1, fontSize: 14, fontWeight: 500 }}>{template.title}</span>

      {!template.active && (
        <span className="badge" style={{ fontSize: 10, background: 'var(--bg-3)', color: 'var(--text-2)', border: '1px solid var(--border)' }}>
          devre dışı
        </span>
      )}

      <button className="btn-icon" onClick={onToggle} title={template.active ? 'Devre dışı bırak' : 'Etkinleştir'}>
        {template.active ? '⏸' : '▶'}
      </button>
      <button className="btn-icon" onClick={onEdit} title="Düzenle">✏️</button>
      <button className="btn-icon danger" onClick={onDelete} title="Sil">🗑</button>
    </div>
  )
}

export default function TemplatesView() {
  const { templates, addTemplate, updateTemplate, deleteTemplate, reorderTemplates } = useAppStore()

  const [newTitle, setNewTitle]       = useState('')
  const [editingId, setEditingId]     = useState(null)
  const [editTitle, setEditTitle]     = useState('')
  const [confirmDelete, setConfirmDelete] = useState(null)

  const sorted = [...templates].sort((a, b) => a.order - b.order)
  const active = sorted.filter(t => t.active).length

  function handleAdd() {
    const t = newTitle.trim()
    if (!t) return
    addTemplate(t)
    setNewTitle('')
  }

  function startEdit(template) {
    setEditingId(template.id)
    setEditTitle(template.title)
  }

  function saveEdit() {
    if (editTitle.trim()) updateTemplate(editingId, { title: editTitle.trim() })
    setEditingId(null)
  }

  function handleDelete(id) {
    deleteTemplate(id)
    setConfirmDelete(null)
  }

  function moveUp(index) {
    if (index === 0) return
    reorderTemplates(index, index - 1)
  }

  function moveDown(index) {
    if (index === sorted.length - 1) return
    reorderTemplates(index, index + 1)
  }

  return (
    <div className="view">
      <div className="view-header">
        <div className="h1" style={{ marginBottom: 6 }}>Görev Şablonları</div>
        <div className="muted">
          Bu görevler her yeni güne otomatik olarak kopyalanır.
          {sorted.length > 0 && ` ${sorted.length} şablondan ${active} tanesi aktif.`}
        </div>
      </div>

      {/* Bilgi kartı */}
      <div className="card-sm" style={{ marginBottom: 20, borderColor: 'var(--accent-border)', background: 'var(--accent-dim)' }}>
        <div style={{ fontSize: 13, color: 'var(--text-0)', lineHeight: 1.6 }}>
          <strong>Nasıl çalışır:</strong> Aktif şablonlar her yeni günün kontrol listesine otomatik olarak eklenir.
          Bir şablonu devre dışı bırakmak, onu gelecekteki günlerde görünmesini durdurur — geçmiş günler etkilenmez.
          Bir şablonu düzenlemek yalnızca gelecekteki günleri etkiler.
        </div>
      </div>

      {/* Yeni şablon ekle */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-title">Yeni Görev Şablonu Ekle</div>
        <div className="row">
          <input
            className="input"
            placeholder="Görev adı, örn. Sabah yürüyüşü, 30 dakika kitap oku…"
            value={newTitle}
            onChange={e => setNewTitle(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAdd()}
          />
          <button className="btn btn-primary" style={{ flexShrink: 0 }} onClick={handleAdd}>Ekle</button>
        </div>
      </div>

      {/* Şablon listesi */}
      {sorted.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🗂</div>
          <p>Henüz şablon yok.<br />Yukarıdan ilk tekrar eden görevini ekle.</p>
        </div>
      ) : (
        <div>
          <div className="section-header">
            <div className="h3">Şablonların</div>
            <span className="muted" style={{ fontSize: 12 }}>Sıralamak için ▲▼ kullan</span>
          </div>
          <div className="gap-8">
            {sorted.map((t, i) => (
              <TemplateItem
                key={t.id}
                template={t}
                isFirst={i === 0}
                isLast={i === sorted.length - 1}
                onToggle={() => updateTemplate(t.id, { active: !t.active })}
                onEdit={() => startEdit(t)}
                onDelete={() => setConfirmDelete(t)}
                onMoveUp={() => moveUp(i)}
                onMoveDown={() => moveDown(i)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Düzenleme modalı */}
      {editingId && (
        <Modal
          title="Şablonu Düzenle"
          onClose={() => setEditingId(null)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setEditingId(null)}>İptal</button>
              <button className="btn btn-primary" onClick={saveEdit}>Kaydet</button>
            </>
          }
        >
          <input
            className="input"
            value={editTitle}
            onChange={e => setEditTitle(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && saveEdit()}
            autoFocus
          />
          <div className="mt-8 muted" style={{ fontSize: 12 }}>
            Şablonu düzenlemek yalnızca gelecekteki günleri etkiler. Geçmiş günler değişmez.
          </div>
        </Modal>
      )}

      {/* Silme onay modalı */}
      {confirmDelete && (
        <Modal
          title="Şablonu Sil"
          onClose={() => setConfirmDelete(null)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setConfirmDelete(null)}>İptal</button>
              <button className="btn btn-danger" onClick={() => handleDelete(confirmDelete.id)}>Sil</button>
            </>
          }
        >
          <div style={{ fontSize: 14, lineHeight: 1.6 }}>
            <strong>"{confirmDelete.title}"</strong> şablonunu silmek istediğine emin misin?
            <br />
            <span className="muted" style={{ fontSize: 12 }}>Bu görevi içeren geçmiş günler etkilenmez.</span>
          </div>
        </Modal>
      )}
    </div>
  )
}
