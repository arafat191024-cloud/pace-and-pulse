import { useId, useState } from 'react'

export default function ImageDropzone({ label, hint, multiple = false, uploading = false, previews = [], previewClass = 'h-20 w-16', onPick }) {
  const inputId = useId()
  const [over, setOver] = useState(false)

  function take(list) {
    const files = Array.from(list || []).filter((file) => file.type.startsWith('image/'))
    if (!files.length || uploading) return
    onPick(multiple ? files.slice(0, 6) : [files[0]])
  }

  return (
    <div>
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">{label}</p>
      {hint && <p className="mt-1 text-xs text-neutral-500">{hint}</p>}
      <label
        htmlFor={inputId}
        onDragOver={(event) => {
          event.preventDefault()
          if (!uploading) setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => {
          event.preventDefault()
          setOver(false)
          take(event.dataTransfer.files)
        }}
        className={`mt-2 flex min-h-28 cursor-pointer flex-col items-center justify-center border border-dashed px-4 py-6 text-center ${
          over ? 'border-ink bg-studio' : 'border-line bg-white'
        } ${uploading ? 'pointer-events-none opacity-70' : ''}`}
      >
        <input
          id={inputId}
          type="file"
          accept="image/*"
          multiple={multiple}
          className="sr-only"
          disabled={uploading}
          onChange={(event) => {
            take(event.target.files)
            event.target.value = ''
          }}
        />
        {uploading ? (
          <span className="inline-flex items-center gap-2 text-sm font-medium">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-ink border-t-transparent" />
            Uploading...
          </span>
        ) : (
          <>
            <span className="text-sm font-medium">Drop an image here, or click to upload</span>
            <span className="mt-1 text-xs text-neutral-500">Converted to WebP and stored in product-images</span>
          </>
        )}
      </label>
      {!!previews.filter(Boolean).length && (
        <div className="mt-3 flex flex-wrap gap-2">
          {previews.filter(Boolean).map((src) => (
            <img key={src} src={src} alt="" className={`${previewClass} bg-studio object-cover`} />
          ))}
        </div>
      )}
    </div>
  )
}
