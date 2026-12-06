import { useState } from 'react'
import { importProducts } from '../../lib/inventory'
import { downloadTemplate, readProductSheet } from '../../lib/spreadsheet'

export default function BulkImport({ onDone }) {
  const [mode, setMode] = useState('upsert')
  const [pending, setPending] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function onFile(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (mode === 'replace') {
      const confirmed = window.confirm(
        'Replace the entire catalog? Every product and size will be deleted, then this file will be imported.',
      )
      if (!confirmed) return
    }
    setPending(true)
    setMessage('')
    setError('')
    try {
      const rows = await readProductSheet(file)
      const result = await importProducts(rows, mode)
      setMessage(
        mode === 'replace'
          ? `Replaced the catalog with ${result.added} product${result.added === 1 ? '' : 's'}.`
          : `Added ${result.added}. Updated ${result.updated}.`,
      )
      await onDone?.()
    } catch (err) {
      setError(err.message || 'Could not import this file.')
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="border border-line p-4 sm:p-5">
      <h2 className="text-sm font-semibold uppercase tracking-[0.16em]">Bulk Excel / CSV Import</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-neutral-600">
        Rows that share a title are one product. Each row adds a color, and every size in the sizes cell gets that row’s stock. Add / Update matches an existing slug or title and refreshes price and stock. Replace deletes the catalog first.
      </p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <button
          type="button"
          onClick={downloadTemplate}
          className="border border-ink px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.14em]"
        >
          Download Sample Template (.xlsx)
        </button>
        <select
          value={mode}
          onChange={(event) => setMode(event.target.value)}
          className="border border-line bg-white px-3 py-2.5 text-sm"
        >
          <option value="upsert">Add / Update Products</option>
          <option value="replace">Replace Entire Catalog</option>
        </select>
        <label className="text-sm">
          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500 sm:sr-only">
            Upload Excel / CSV
          </span>
          <input
            type="file"
            accept=".xlsx,.xls,.csv,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            disabled={pending}
            onChange={onFile}
            className="block w-full text-sm file:mr-3 file:border-0 file:bg-ink file:px-3 file:py-2 file:text-[11px] file:font-semibold file:uppercase file:tracking-[0.14em] file:text-white"
          />
        </label>
      </div>
      {mode === 'replace' && (
        <p className="mt-3 text-sm text-red-600">Replace Entire Catalog deletes every product and variant before the import.</p>
      )}
      {pending && <p className="mt-3 text-sm text-neutral-500">Importing…</p>}
      {message && <p className="mt-3 text-sm text-neutral-700">{message}</p>}
      {error && <p className="mt-3 whitespace-pre-line text-sm text-red-600">{error}</p>}
    </section>
  )
}
