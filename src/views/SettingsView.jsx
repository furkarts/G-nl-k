import { useState, useRef } from 'react'
import { useAppStore } from '../App'

function Switch({ checked, onChange }) {
  return (
    <label className="switch">
      <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} />
      <span className="switch-track" />
    </label>
  )
}

export default function SettingsView() {
  const { settings, updateSettings, resetAllData, exportData, importData, templates, entries } = useAppStore()
  const [confirmReset, setConfirmReset]   = useState(false)
  const [importStatus, setImportStatus]   = useState(null)
  const fileRef = useRef()

  const entryCount    = Object.keys(entries).length
  const templateCount = templates.length

  function handleImport(e) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const ok = importData(ev.target.result)
      setImportStatus(ok ? 'success' : 'error')
      setTimeout(() => setImportStatus(null), 3000)
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  return (
    <div className="view">
      <div className="view-header">
        <div className="h1" style={{ marginBottom: 6 }}>Ayarlar</div>
        <div className="muted">Günlük Sıfırla'yı yaşam tarzına göre özelleştir.</div>
      </div>

      {/* Takip ayarları */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-title">⚙️ Takip</div>

        <div className="setting-row">
          <div className="setting-info">
            <h4>Günlük Su Hedefi</h4>
            <p>Günde içmeyi hedeflediğin su miktarı.</p>
          </div>
          <div className="number-input-row">
            <input
              className="input-number"
              type="number"
              min="500"
              max="10000"
              step="100"
              value={settings.waterGoalMl}
              onChange={e => updateSettings({ waterGoalMl: Number(e.target.value) })}
            />
            <span className="muted">ml</span>
          </div>
        </div>

        <div className="setting-row">
          <div className="setting-info">
            <h4>Su Hedefi (litre)</h4>
            <p>Referans için litre cinsinden aynı hedef.</p>
          </div>
          <span className="muted">{(settings.waterGoalMl / 1000).toFixed(2)}L</span>
        </div>

        <div className="setting-row">
          <div className="setting-info">
            <h4>Seri Eşiği</h4>
            <p>Seri gün sayılması için gereken minimum görev tamamlama yüzdesi.</p>
          </div>
          <div className="number-input-row">
            <input
              className="input-number"
              type="number"
              min="10"
              max="100"
              step="5"
              value={settings.streakThreshold}
              onChange={e => updateSettings({ streakThreshold: Number(e.target.value) })}
            />
            <span className="muted">%</span>
          </div>
        </div>
      </div>

      {/* Görünüm ayarları */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-title">🎨 Görünüm</div>

        <div className="setting-row">
          <div className="setting-info">
            <h4>Tamamlanan Görevleri Gizle</h4>
            <p>Etkinleştirildiğinde, tamamlanan görevler Bugün görünümünden kaybolur.</p>
          </div>
          <Switch
            checked={settings.hideCompletedTasks}
            onChange={v => updateSettings({ hideCompletedTasks: v })}
          />
        </div>
      </div>

      {/* Veri yönetimi */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-title">💾 Veri</div>

        <div className="muted" style={{ fontSize: 13, marginBottom: 14 }}>
          Tüm veriler tarayıcında yerel olarak saklanır.
          <strong> {entryCount}</strong> gün kaydın
          ve <strong>{templateCount}</strong> görev şablonun var.
        </div>

        <div className="setting-row">
          <div className="setting-info">
            <h4>Veriyi Dışa Aktar</h4>
            <p>Tüm verilerini JSON yedek dosyası olarak indir.</p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={exportData}>JSON Dışa Aktar</button>
        </div>

        <div className="setting-row">
          <div className="setting-info">
            <h4>Veriyi İçe Aktar</h4>
            <p>Daha önce dışa aktarılan JSON dosyasından geri yükle.</p>
            {importStatus === 'success' && <p style={{ color: 'var(--green)', marginTop: 4 }}>✓ İçe aktarma başarılı</p>}
            {importStatus === 'error'   && <p style={{ color: 'var(--red)',   marginTop: 4 }}>✕ İçe aktarma başarısız — geçersiz dosya</p>}
          </div>
          <div>
            <input ref={fileRef} type="file" accept=".json" style={{ display: 'none' }} onChange={handleImport} />
            <button className="btn btn-ghost btn-sm" onClick={() => fileRef.current?.click()}>JSON İçe Aktar</button>
          </div>
        </div>
      </div>

      {/* Tehlikeli bölge */}
      <div className="card" style={{ borderColor: 'var(--red-dim)' }}>
        <div className="card-title" style={{ color: 'var(--red)' }}>⚠️ Tehlikeli Bölge</div>

        {!confirmReset ? (
          <div className="setting-row">
            <div className="setting-info">
              <h4>Tüm Verileri Sıfırla</h4>
              <p>Tüm görevleri, günlük girişlerini, su kayıtlarını ve ayarları kalıcı olarak sil.</p>
            </div>
            <button className="btn btn-danger btn-sm" onClick={() => setConfirmReset(true)}>Sıfırla</button>
          </div>
        ) : (
          <div style={{ padding: '12px 0' }}>
            <div style={{ fontSize: 14, color: 'var(--text-0)', marginBottom: 14 }}>
              ⚠️ <strong>Bu işlem her şeyi kalıcı olarak silecek.</strong> Geri alınamaz.
              Kesinlikle emin misin?
            </div>
            <div className="row" style={{ gap: 8 }}>
              <button className="btn btn-danger" onClick={() => { resetAllData(); setConfirmReset(false) }}>
                Evet, her şeyi sil
              </button>
              <button className="btn btn-ghost" onClick={() => setConfirmReset(false)}>İptal</button>
            </div>
          </div>
        )}
      </div>

      <div className="muted" style={{ fontSize: 12, textAlign: 'center', marginTop: 24 }}>
        Günlük Sıfırla · Disiplin, tutarlılık ve büyüme için inşa edildi.
      </div>
    </div>
  )
}
