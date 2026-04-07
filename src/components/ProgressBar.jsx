export default function ProgressBar({ pct, color = 'accent', height = 8 }) {
  const cls = color === 'green' ? 'green' : color === 'amber' ? 'amber' : color === 'water' ? 'water' : ''
  return (
    <div className="progress-track" style={{ height }}>
      <div
        className={`progress-fill ${cls}`}
        style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
      />
    </div>
  )
}
