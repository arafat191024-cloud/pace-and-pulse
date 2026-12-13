import { useCallback, useEffect, useMemo, useState } from 'react'
import { formatBdt } from '../../lib/format'
import { loadInventory } from '../../lib/inventory'
import { loadOrders } from '../../lib/orders'
import {
  EXPENSE_CATEGORIES,
  RANGE_PRESETS,
  STATUS_MODES,
  addExpense,
  buildReport,
  change,
  dayKey,
  deleteExpense,
  expenseLabel,
  hasCost,
  loadExpenses,
  loadProductCosts,
  presetRange,
  saveProductCost,
} from '../../lib/profit'
import { CHART_COLORS, CumulativeProfitLine, ExpenseBars, RevenueProfitBars } from './ProfitCharts'

const card = 'min-w-0 border border-line bg-white p-4'
const label = 'text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500'
const input = 'min-w-0 border border-line bg-white px-2.5 py-2 text-sm outline-none focus:border-ink'

function Delta({ value, invert = false }) {
  if (value == null) return <span className="text-xs text-neutral-400">new</span>
  if (!Number.isFinite(value) || Math.abs(value) < 0.005) return <span className="text-xs text-neutral-400">— same</span>
  const good = invert ? value < 0 : value > 0
  return (
    <span className={`text-xs font-semibold ${good ? 'text-emerald-700' : 'text-rose-700'}`}>
      {value > 0 ? '▲' : '▼'} {Math.abs(value * 100).toFixed(0)}%
    </span>
  )
}

function Kpi({ title, value, sub, delta, invert, emphasis }) {
  return (
    <div className={`${card} ${emphasis ? 'border-ink' : ''}`}>
      <p className={label}>{title}</p>
      <p className={`mt-2 tabular-nums tracking-tight ${emphasis ? 'text-3xl font-semibold' : 'text-2xl font-semibold'} ${emphasis && value.startsWith('−') ? 'text-rose-700' : ''}`}>{value}</p>
      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-neutral-500">
        {delta !== undefined && <Delta value={delta} invert={invert} />}
        {sub && <span>{sub}</span>}
      </div>
    </div>
  )
}

function money(value) {
  return value < 0 ? `−${formatBdt(Math.abs(value))}` : formatBdt(value)
}

function SetupNotice() {
  return (
    <div className="border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
      <p className="font-semibold">One-time setup needed</p>
      <p className="mt-1 leading-6">
        Open Supabase → <b>SQL Editor</b> → New query, paste the latest <code className="bg-white px-1">supabase_profit_dashboard.sql</code> from the project, and click <b>Run</b>. Then reload this page. It is safe to run again — it only adds what is missing (admin-only tables for buying prices, partner products and expenses).
      </p>
    </div>
  )
}

function CostRow({ product, entry, onSaved }) {
  const initial = {
    type: entry?.type || 'own',
    cost: entry?.cost == null ? '' : String(entry.cost),
    commission: entry?.commission == null ? '' : String(entry.commission),
  }
  const [draft, setDraft] = useState(initial)
  const [state, setState] = useState('')
  const partner = draft.type === 'partner'
  const field = partner ? 'commission' : 'cost'
  const dirty = draft.type !== initial.type || draft[field] !== initial[field]
  const empty = draft[field] === ''
  const unitProfit = empty ? null : partner ? Number(draft.commission) : product.price - Number(draft.cost)

  async function save() {
    setState('saving')
    try {
      const saved = await saveProductCost(product.id, draft)
      onSaved(product.id, saved)
      setState('saved')
    } catch (err) {
      setState(err.setup ? 'Run the updated SQL first (see the notice above).' : err.message)
    }
  }

  function update(partial) {
    setDraft((current) => ({ ...current, ...partial }))
    setState('')
  }

  return (
    <tr className="align-middle">
      <td className="py-2 pr-3">
        <div className="flex items-center gap-2">
          <span className="h-9 w-8 shrink-0 overflow-hidden bg-studio">{product.images[0] && <img src={product.images[0]} alt="" className="h-full w-full object-cover" />}</span>
          <span className="min-w-0 truncate">{product.name}</span>
        </div>
      </td>
      <td className="py-2 pr-3 text-right tabular-nums">{formatBdt(product.price)}</td>
      <td className="py-2 pr-3">
        <div className="flex justify-end border border-line text-[10px] font-semibold uppercase tracking-wider" role="group" aria-label={`${product.name} type`}>
          {[
            ['own', 'Own stock'],
            ['partner', 'Partner'],
          ].map(([value, text]) => (
            <button key={value} type="button" aria-pressed={draft.type === value} onClick={() => update({ type: value })} className={`flex-1 whitespace-nowrap px-2 py-1.5 ${draft.type === value ? 'bg-ink text-white' : 'bg-white text-neutral-500'}`}>
              {text}
            </button>
          ))}
        </div>
      </td>
      <td className="py-2 pr-3">
        <div className="flex items-center justify-end gap-1.5">
          <input
            type="number"
            min="0"
            value={draft[field]}
            placeholder={partner ? 'profit/pc' : 'buying'}
            onChange={(event) => update({ [field]: event.target.value })}
            onKeyDown={(event) => event.key === 'Enter' && dirty && save()}
            className={`${input} w-24 py-1.5 text-right tabular-nums ${!hasCost(entry) && empty ? 'border-amber-300 bg-amber-50' : ''}`}
            aria-label={partner ? `${product.name} our profit per piece` : `${product.name} buying price`}
          />
          <button type="button" disabled={!dirty || state === 'saving'} onClick={save} className={`w-14 py-1.5 text-[10px] font-semibold uppercase tracking-wider ${dirty ? 'bg-ink text-white' : 'text-neutral-300'}`}>
            {state === 'saving' ? '…' : state === 'saved' && !dirty ? '✓' : 'Save'}
          </button>
        </div>
        {state && !['saving', 'saved'].includes(state) && <p className="mt-1 text-right text-xs text-red-600">{state}</p>}
      </td>
      <td className={`py-2 text-right tabular-nums ${unitProfit == null ? 'text-neutral-400' : unitProfit < 0 ? 'text-rose-700' : 'text-emerald-700'}`}>
        {unitProfit == null ? '—' : `${money(unitProfit)} (${product.price ? Math.round((unitProfit / product.price) * 100) : 0}%)`}
        {partner && !empty && <span className="block text-[11px] text-neutral-500">owner gets {formatBdt(Math.max(0, product.price - Number(draft.commission)))}</span>}
      </td>
    </tr>
  )
}

export default function SalesPanel() {
  const [orders, setOrders] = useState([])
  const [products, setProducts] = useState([])
  const [costs, setCosts] = useState({})
  const [expenses, setExpenses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [setup, setSetup] = useState(false)

  const [preset, setPreset] = useState('30d')
  const [custom, setCustom] = useState(null)
  const [mode, setMode] = useState('delivered')
  const [showCosts, setShowCosts] = useState(false)
  const [showTable, setShowTable] = useState(false)

  const [draft, setDraft] = useState(() => ({ spent_on: dayKey(new Date()), category: 'ads', amount: '', note: '' }))
  const [expenseState, setExpenseState] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [orderRows, productRows] = await Promise.all([loadOrders(), loadInventory()])
      setOrders(orderRows)
      setProducts(productRows)
      try {
        const [costRows, expenseRows] = await Promise.all([loadProductCosts(), loadExpenses()])
        setCosts(costRows)
        setExpenses(expenseRows)
        setSetup(false)
      } catch (err) {
        if (err.setup) setSetup(true)
        else setError(err.message)
      }
    } catch (err) {
      setError(err.message || 'Could not load sales data.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const earliest = useMemo(() => {
    const keys = [...orders.map((order) => dayKey(order.created_at)), ...expenses.map((row) => row.spent_on)].sort()
    return keys[0]
  }, [orders, expenses])

  const range = custom || presetRange(preset, earliest)
  const report = useMemo(
    () => buildReport({ orders, expenses, costs, products, mode, from: range.from, to: range.to }),
    [orders, expenses, costs, products, mode, range.from, range.to],
  )
  const { current, previous, series, granularity } = report
  const missingCostProducts = products.filter((product) => !hasCost(costs[product.id])).length

  async function submitExpense(event) {
    event.preventDefault()
    setExpenseState('saving')
    try {
      const row = await addExpense(draft)
      setExpenses((current) => [row, ...current])
      setDraft((current) => ({ ...current, amount: '', note: '' }))
      setExpenseState('')
    } catch (err) {
      if (err.setup) setSetup(true)
      setExpenseState(err.message)
    }
  }

  async function removeExpense(id) {
    const before = expenses
    setExpenses((current) => current.filter((row) => row.id !== id))
    try {
      await deleteExpense(id)
    } catch (err) {
      setExpenses(before)
      setExpenseState(err.message)
    }
  }

  if (loading) return <p className="py-16 text-center text-sm text-neutral-500">Loading sales data…</p>

  return (
    <div className="space-y-6">
      {/* Header + filters */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">Sales &amp; Profit</h2>
          <p className="mt-0.5 text-sm text-neutral-500">
            {range.from} → {range.to} · grouped by {granularity} · compared with {report.previousRange.from} → {report.previousRange.to}
          </p>
        </div>
        <button type="button" onClick={load} className="border border-line px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] hover:border-ink">
          Refresh
        </button>
      </div>

      <div className="flex flex-col gap-3 border-y border-line py-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {RANGE_PRESETS.map(([value, text]) => {
            const active = !custom && preset === value
            return (
              <button
                key={value}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setCustom(null)
                  setPreset(value)
                }}
                className={`border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] ${active ? 'border-ink bg-ink text-white' : 'border-line bg-white hover:border-ink'}`}
              >
                {text}
              </button>
            )
          })}
          <span className={`ml-1 flex items-center gap-1 border px-2 py-1 ${custom ? 'border-ink' : 'border-line'}`}>
            <input type="date" value={range.from} max={range.to} onChange={(event) => event.target.value && setCustom({ from: event.target.value, to: range.to })} className="text-xs outline-none" aria-label="From date" />
            <span className="text-neutral-400">→</span>
            <input type="date" value={range.to} min={range.from} onChange={(event) => event.target.value && setCustom({ from: range.from, to: event.target.value })} className="text-xs outline-none" aria-label="To date" />
          </span>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <span className={label}>Count as sale</span>
          <select value={mode} onChange={(event) => setMode(event.target.value)} className={input}>
            {STATUS_MODES.map(([value, text]) => (
              <option key={value} value={value}>
                {text}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && <p className="border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {setup && <SetupNotice />}

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <Kpi title="Net profit" value={money(current.netProfit)} delta={change(current.netProfit, previous.netProfit)} sub={`${(current.margin * 100).toFixed(0)}% margin`} emphasis />
        <Kpi title="Revenue" value={formatBdt(current.revenue)} delta={change(current.revenue, previous.revenue)} sub={`incl. ${formatBdt(current.delivery)} delivery`} />
        <Kpi
          title="Product cost"
          value={formatBdt(current.cogs)}
          sub={current.partnerUnits ? `own ${formatBdt(current.ownCost)} · partners ${formatBdt(current.partnerPayable)}` : `${current.units} item${current.units === 1 ? '' : 's'} sold`}
        />
        <Kpi title="Expenses" value={formatBdt(current.expenseTotal)} delta={change(current.expenseTotal, previous.expenseTotal)} invert sub="ads, vara, courier…" />
        <Kpi title="Orders" value={String(current.orderCount)} delta={change(current.orderCount, previous.orderCount)} sub={`avg ${formatBdt(current.avgOrder)}`} />
        <Kpi title="Gross profit" value={money(current.grossProfit)} sub="sales − product cost" />
      </div>

      {(current.missingCostUnits > 0 || current.returnedCount > 0 || current.partnerPayable > 0) && (
        <div className="flex flex-col gap-2 text-sm">
          {current.missingCostUnits > 0 && (
            <p className="border border-amber-300 bg-amber-50 px-3 py-2 text-amber-950">
              ⚠ {current.missingCostUnits} sold item{current.missingCostUnits === 1 ? ' has' : 's have'} no buying price, so profit looks higher than it is.{' '}
              <button type="button" className="font-semibold underline" onClick={() => setShowCosts(true)}>
                Add buying prices
              </button>
            </p>
          )}
          {current.partnerPayable > 0 && (
            <p className="border border-sky-200 bg-sky-50 px-3 py-2 text-sky-950">
              🤝 Pay to partners: <b className="tabular-nums">{formatBdt(current.partnerPayable)}</b> for {current.partnerUnits} partner item{current.partnerUnits === 1 ? '' : 's'} sold in this period. This is their money, not yours — it is already taken out of profit.
            </p>
          )}
          {current.returnedCount > 0 && (
            <p className="border border-line bg-studio px-3 py-2 text-neutral-700">
              ↩ {current.returnedCount} returned order{current.returnedCount === 1 ? '' : 's'} worth {formatBdt(current.returnedValue)} in this period (not counted as sales). Log the return courier cost as an expense.
            </p>
          )}
        </div>
      )}

      {/* Charts */}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className={card}>
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h3 className={label}>Revenue vs net profit · per {granularity}</h3>
            <div className="flex gap-3 text-xs text-neutral-600">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: CHART_COLORS.revenue }} /> Revenue
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: CHART_COLORS.profit }} /> Net profit
              </span>
            </div>
          </div>
          <RevenueProfitBars series={series} />
        </section>
        <section className={card}>
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h3 className={label}>Profit growth (running total)</h3>
            <span className={`text-sm font-semibold tabular-nums ${current.netProfit < 0 ? 'text-rose-700' : 'text-ink'}`}>{money(current.netProfit)}</span>
          </div>
          <CumulativeProfitLine series={series} />
        </section>
      </div>

      <div>
        <button type="button" onClick={() => setShowTable((v) => !v)} className="text-[11px] uppercase tracking-[0.12em] text-neutral-500 underline">
          {showTable ? 'Hide' : 'Show'} chart data as table
        </button>
        {showTable && (
          <div className="mt-2 max-h-72 overflow-auto border border-line">
            <table className="w-full text-right text-sm tabular-nums">
              <thead className="sticky top-0 bg-studio text-[11px] uppercase tracking-[0.12em] text-neutral-500">
                <tr>
                  <th className="px-3 py-2 text-left">Period</th>
                  <th className="px-3 py-2">Orders</th>
                  <th className="px-3 py-2">Revenue</th>
                  <th className="px-3 py-2">Product cost</th>
                  <th className="px-3 py-2">Expenses</th>
                  <th className="px-3 py-2">Net profit</th>
                  <th className="px-3 py-2">Running total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {series.map((row) => (
                  <tr key={row.key}>
                    <td className="px-3 py-1.5 text-left">{row.label}</td>
                    <td className="px-3 py-1.5">{row.orders}</td>
                    <td className="px-3 py-1.5">{formatBdt(row.revenue)}</td>
                    <td className="px-3 py-1.5">{formatBdt(row.cogs)}</td>
                    <td className="px-3 py-1.5">{formatBdt(row.expenses)}</td>
                    <td className={`px-3 py-1.5 ${row.profit < 0 ? 'text-rose-700' : ''}`}>{money(row.profit)}</td>
                    <td className="px-3 py-1.5">{money(row.cumulative)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Expenses + product profit */}
      <div className="grid gap-4 xl:grid-cols-2">
        <section className={card}>
          <h3 className={label}>Expenses</h3>
          <form onSubmit={submitExpense} className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-[130px_1fr_110px]">
            <input type="date" required value={draft.spent_on} onChange={(event) => setDraft({ ...draft, spent_on: event.target.value })} className={input} aria-label="Date" />
            <select value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })} className={input} aria-label="Category">
              {EXPENSE_CATEGORIES.map(([value, text]) => (
                <option key={value} value={value}>
                  {text}
                </option>
              ))}
            </select>
            <input type="number" min="1" required placeholder="৳ amount" value={draft.amount} onChange={(event) => setDraft({ ...draft, amount: event.target.value })} className={`${input} tabular-nums`} aria-label="Amount" />
            <input type="text" placeholder="Note (optional) — e.g. 'Watch reel ad, 3 days'" value={draft.note} onChange={(event) => setDraft({ ...draft, note: event.target.value })} className={`${input} col-span-2 sm:col-span-2`} aria-label="Note" />
            <button type="submit" disabled={expenseState === 'saving'} className="col-span-2 bg-ink px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-white disabled:opacity-40 sm:col-span-1">
              {expenseState === 'saving' ? 'Adding…' : '+ Add'}
            </button>
          </form>
          {expenseState && expenseState !== 'saving' && <p className="mt-2 text-sm text-red-600">{expenseState}</p>}
          <p className="mt-2 text-xs text-neutral-500">Stock you buy for resale goes in the buying price below, not here — otherwise it is counted twice.</p>

          {current.expenseByCategory.length > 0 && (
            <div className="mt-4">
              <ExpenseBars rows={current.expenseByCategory} labelFor={expenseLabel} />
            </div>
          )}

          <ul className="mt-4 max-h-64 divide-y divide-line overflow-y-auto border-t border-line text-sm">
            {current.expenses.map((row) => (
              <li key={row.id} className="flex items-center gap-3 py-2">
                <span className="w-20 shrink-0 text-xs tabular-nums text-neutral-500">{row.spent_on}</span>
                <span className="min-w-0 flex-1">
                  <span className="block">{expenseLabel(row.category)}</span>
                  {row.note && <span className="block truncate text-xs text-neutral-500">{row.note}</span>}
                </span>
                <span className="tabular-nums font-medium">{formatBdt(row.amount)}</span>
                <button type="button" onClick={() => removeExpense(row.id)} className="text-xs text-neutral-400 hover:text-red-700" aria-label={`Delete ${expenseLabel(row.category)} ${row.amount}`}>
                  ✕
                </button>
              </li>
            ))}
            {!current.expenses.length && <li className="py-6 text-center text-neutral-500">No expenses in this period.</li>}
          </ul>
        </section>

        <section className={card}>
          <h3 className={label}>Profit by product</h3>
          {current.products.length ? (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-[11px] uppercase tracking-[0.12em] text-neutral-500">
                  <tr className="border-b border-line">
                    <th className="py-2 pr-3 text-left font-semibold">Product</th>
                    <th className="py-2 pr-3 text-right font-semibold">Sold</th>
                    <th className="py-2 pr-3 text-right font-semibold">Revenue</th>
                    <th className="py-2 pr-3 text-right font-semibold">Cost / owner</th>
                    <th className="py-2 text-right font-semibold">Profit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line tabular-nums">
                  {current.products.map((row) => (
                    <tr key={row.key}>
                      <td className="max-w-[220px] py-2 pr-3">
                        <span className="block truncate">{row.name}</span>
                        {row.partner && <span className="mr-2 text-[10px] font-semibold uppercase tracking-wider text-sky-700">partner</span>}
                        {row.missingCost && <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-700">{row.partner ? 'no profit set' : 'no buying price'}</span>}
                      </td>
                      <td className="py-2 pr-3 text-right">{row.units}</td>
                      <td className="py-2 pr-3 text-right">{formatBdt(row.revenue)}</td>
                      <td className="py-2 pr-3 text-right">{formatBdt(row.cost)}</td>
                      <td className={`py-2 text-right font-semibold ${row.profit < 0 ? 'text-rose-700' : ''}`}>
                        {money(row.profit)}
                        <span className="block text-[11px] font-normal text-neutral-500">{(row.margin * 100).toFixed(0)}%</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="py-10 text-center text-sm text-neutral-500">No sales in this period with the current status filter.</p>
          )}
        </section>
      </div>

      {/* Buying prices */}
      <section className={card}>
        <button type="button" onClick={() => setShowCosts((v) => !v)} className="flex w-full items-center justify-between gap-3 text-left" aria-expanded={showCosts}>
          <span>
            <span className={label}>Buying prices &amp; partner products</span>
            <span className="mt-1 block text-sm text-neutral-600">
              Own stock: enter what you paid. Partner: enter your profit per piece — the rest goes to the owner. Only you can see these.{' '}
              {missingCostProducts ? `${missingCostProducts} product${missingCostProducts === 1 ? '' : 's'} still missing.` : 'All set.'}
            </span>
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em]">{showCosts ? 'Hide' : 'Edit'}</span>
        </button>
        {showCosts && (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-[11px] uppercase tracking-[0.12em] text-neutral-500">
                <tr className="border-b border-line">
                  <th className="py-2 pr-3 text-left font-semibold">Product</th>
                  <th className="py-2 pr-3 text-right font-semibold">Selling</th>
                  <th className="py-2 pr-3 text-right font-semibold">Type</th>
                  <th className="py-2 pr-3 text-right font-semibold">Buying / profit per pc</th>
                  <th className="py-2 text-right font-semibold">Profit / unit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {products.map((product) => (
                  <CostRow key={product.id} product={product} entry={costs[product.id]} onSaved={(id, value) => setCosts((current) => ({ ...current, [id]: value }))} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
