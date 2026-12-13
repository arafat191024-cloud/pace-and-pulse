import { useEffect, useRef, useState } from 'react'
import { formatBdt } from '../../lib/format'

// Reference palette, light mode: categorical slots 1 and 2 (validated adjacent pair).
const SERIES = { revenue: '#257de0', profit: '#f47230' }
const GRID = '#ececec'
const AXIS_TEXT = '#737373'

function useWidth() {
  const ref = useRef(null)
  const [width, setWidth] = useState(640)
  useEffect(() => {
    if (!ref.current) return undefined
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(280, Math.floor(entry.contentRect.width))))
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  return [ref, width]
}

function money(value) {
  return value < 0 ? `−${formatBdt(Math.abs(value))}` : formatBdt(value)
}

function shortTaka(value) {
  const abs = Math.abs(value)
  const sign = value < 0 ? '−' : ''
  if (abs >= 100000) return `${sign}৳${(abs / 100000).toFixed(abs >= 1000000 ? 0 : 1)}L`
  if (abs >= 1000) return `${sign}৳${(abs / 1000).toFixed(abs >= 10000 ? 0 : 1)}k`
  return `${sign}৳${Math.round(abs)}`
}

function niceTicks(min, max, count = 4) {
  const lo = Math.min(0, min)
  const hi = Math.max(0, max)
  if (hi === lo) return { ticks: [0, 1000], lo: 0, hi: 1000 }
  const raw = (hi - lo) / count
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) || raw
  const start = Math.floor(lo / step) * step
  const end = Math.ceil(hi / step) * step
  const ticks = []
  for (let v = start; v <= end + step / 2; v += step) ticks.push(Math.round(v))
  return { ticks, lo: start, hi: end }
}

// Bar with 4px rounded data-end, square at the baseline (works for negatives too).
function barPath(x, w, y0, y1) {
  const h = Math.abs(y1 - y0)
  if (h < 0.5) return ''
  const r = Math.min(4, w / 2, h)
  if (y1 < y0) {
    return `M${x},${y0} V${y1 + r} Q${x},${y1} ${x + r},${y1} H${x + w - r} Q${x + w},${y1} ${x + w},${y1 + r} V${y0} Z`
  }
  return `M${x},${y0} V${y1 - r} Q${x},${y1} ${x + r},${y1} H${x + w - r} Q${x + w},${y1} ${x + w},${y1 - r} V${y0} Z`
}

function Tooltip({ x, width, children }) {
  const left = Math.min(Math.max(x + 12, 8), width - 200)
  return (
    <div className="pointer-events-none absolute top-2 z-10 w-48 border border-line bg-white p-2.5 text-xs shadow-lg" style={{ left }}>
      {children}
    </div>
  )
}

function Row({ swatch, label, value, strong }) {
  return (
    <div className="flex items-center justify-between gap-2 py-0.5">
      <span className="flex items-center gap-1.5 text-neutral-600">
        {swatch && <span className="h-2 w-2 rounded-full" style={{ background: swatch }} />}
        {label}
      </span>
      <span className={`tabular-nums ${strong ? 'font-semibold text-ink' : 'text-ink'}`}>{value}</span>
    </div>
  )
}

const PAD = { top: 12, right: 12, bottom: 28, left: 52 }

export function RevenueProfitBars({ series, height = 260 }) {
  const [ref, width] = useWidth()
  const [hover, setHover] = useState(null)
  const plotW = width - PAD.left - PAD.right
  const plotH = height - PAD.top - PAD.bottom
  const values = series.flatMap((d) => [d.revenue, d.profit])
  const { ticks, lo, hi } = niceTicks(Math.min(...values, 0), Math.max(...values, 0))
  const y = (v) => PAD.top + plotH - ((v - lo) / (hi - lo)) * plotH
  const band = plotW / Math.max(series.length, 1)
  const barW = Math.max(2, Math.min(24, (band - 6) / 2 - 1))
  const labelEvery = Math.ceil(series.length / Math.max(1, Math.floor(plotW / 64)))
  const zero = y(0)
  const active = hover != null ? series[hover] : null

  return (
    <div ref={ref} className="relative w-full min-w-0 overflow-hidden" onMouseLeave={() => setHover(null)}>
      <svg width={width} height={height} role="img" aria-label="Revenue and net profit by period">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke={t === 0 ? '#bdbdbd' : GRID} strokeWidth="1" />
            <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize="11" fill={AXIS_TEXT}>
              {shortTaka(t)}
            </text>
          </g>
        ))}
        {series.map((d, i) => {
          const cx = PAD.left + band * i + band / 2
          const gap = 2
          return (
            <g key={d.key}>
              {hover === i && <rect x={PAD.left + band * i} y={PAD.top} width={band} height={plotH} fill="#f6f6f6" />}
              <path d={barPath(cx - barW - gap / 2, barW, zero, y(d.revenue))} fill={SERIES.revenue} />
              <path d={barPath(cx + gap / 2, barW, zero, y(d.profit))} fill={SERIES.profit} />
              {i % labelEvery === 0 && (
                <text x={cx} y={height - 8} textAnchor="middle" fontSize="11" fill={AXIS_TEXT}>
                  {d.label}
                </text>
              )}
              <rect x={PAD.left + band * i} y={PAD.top} width={band} height={plotH} fill="transparent" onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={-1} />
            </g>
          )
        })}
      </svg>
      {active && (
        <Tooltip x={PAD.left + band * hover + band / 2} width={width}>
          <p className="mb-1 font-semibold text-ink">
            {active.label} · {active.orders} order{active.orders === 1 ? '' : 's'}
          </p>
          <Row swatch={SERIES.revenue} label="Revenue" value={formatBdt(active.revenue)} />
          <Row label="Product cost" value={`−${formatBdt(active.cogs)}`} />
          <Row label="Expenses" value={`−${formatBdt(active.expenses)}`} />
          <div className="mt-1 border-t border-line pt-1">
            <Row swatch={SERIES.profit} label="Net profit" value={money(active.profit)} strong />
          </div>
        </Tooltip>
      )}
    </div>
  )
}

export function CumulativeProfitLine({ series, height = 220 }) {
  const [ref, width] = useWidth()
  const [hover, setHover] = useState(null)
  const plotW = width - PAD.left - PAD.right
  const plotH = height - PAD.top - PAD.bottom
  const values = series.map((d) => d.cumulative)
  const { ticks, lo, hi } = niceTicks(Math.min(...values, 0), Math.max(...values, 0))
  const y = (v) => PAD.top + plotH - ((v - lo) / (hi - lo)) * plotH
  const step = series.length > 1 ? plotW / (series.length - 1) : 0
  const x = (i) => PAD.left + (series.length > 1 ? step * i : plotW / 2)
  const points = series.map((d, i) => `${x(i)},${y(d.cumulative)}`).join(' ')
  const labelEvery = Math.ceil(series.length / Math.max(1, Math.floor(plotW / 64)))
  const last = series[series.length - 1]
  const color = SERIES.revenue

  function onMove(event) {
    const box = event.currentTarget.getBoundingClientRect()
    const px = event.clientX - box.left
    const i = series.length > 1 ? Math.round((px - PAD.left) / step) : 0
    setHover(Math.max(0, Math.min(series.length - 1, i)))
  }

  const active = hover != null ? series[hover] : null

  return (
    <div ref={ref} className="relative w-full min-w-0 overflow-hidden" onMouseLeave={() => setHover(null)}>
      <svg width={width} height={height} role="img" aria-label="Cumulative net profit" onMouseMove={onMove}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke={t === 0 ? '#bdbdbd' : GRID} strokeWidth="1" />
            <text x={PAD.left - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize="11" fill={AXIS_TEXT}>
              {shortTaka(t)}
            </text>
          </g>
        ))}
        {series.map((d, i) =>
          i % labelEvery === 0 ? (
            <text key={d.key} x={x(i)} y={height - 8} textAnchor="middle" fontSize="11" fill={AXIS_TEXT}>
              {d.label}
            </text>
          ) : null,
        )}
        {active && <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + plotH} stroke="#bdbdbd" strokeDasharray="3 3" />}
        <polyline points={points} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {last && <circle cx={x(series.length - 1)} cy={y(last.cumulative)} r="4" fill={color} stroke="#fff" strokeWidth="2" />}
        {active && <circle cx={x(hover)} cy={y(active.cumulative)} r="5" fill={color} stroke="#fff" strokeWidth="2" />}
        <rect x={PAD.left} y={PAD.top} width={plotW} height={plotH} fill="transparent" />
      </svg>
      {active && (
        <Tooltip x={x(hover)} width={width}>
          <p className="mb-1 font-semibold text-ink">Up to {active.label}</p>
          <Row swatch={color} label="Total profit" value={money(active.cumulative)} strong />
          <Row label="This period" value={money(active.profit)} />
        </Tooltip>
      )}
    </div>
  )
}

export function ExpenseBars({ rows, labelFor }) {
  const max = Math.max(...rows.map((row) => row.amount), 1)
  return (
    <ul className="space-y-2.5">
      {rows.map((row) => (
        <li key={row.category} className="text-sm">
          <div className="mb-1 flex justify-between gap-2">
            <span className="text-neutral-700">{labelFor(row.category)}</span>
            <span className="tabular-nums font-medium">{formatBdt(row.amount)}</span>
          </div>
          <div className="h-2 w-full bg-studio">
            <div className="h-2 rounded-r" style={{ width: `${(row.amount / max) * 100}%`, background: SERIES.revenue }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

export const CHART_COLORS = SERIES
