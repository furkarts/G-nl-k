export default function RatingInput({ value, onChange, label }) {
  const getColor = (v) => {
    if (v >= 8) return 'var(--green)'
    if (v >= 5) return 'var(--amber)'
    return 'var(--red)'
  }

  return (
    <div>
      {label && <div className="label" style={{ marginBottom: 8 }}>{label}</div>}
      <div className="rating-row">
        <div className="rating-dots">
          {Array.from({ length: 10 }, (_, i) => i + 1).map(n => (
            <button
              key={n}
              className={`rating-dot${value >= n ? ' active' : ''}`}
              style={value >= n ? { background: getColor(n), borderColor: getColor(n) } : {}}
              onClick={() => onChange(value === n ? 0 : n)}
              title={String(n)}
            >
              {n}
            </button>
          ))}
        </div>
        <span className="rating-value" style={{ color: value ? getColor(value) : 'var(--text-2)' }}>
          {value ? `${value}/10` : '—'}
        </span>
      </div>
    </div>
  )
}
