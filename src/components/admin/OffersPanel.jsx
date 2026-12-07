import { ChevronDown, ChevronUp, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useStore } from '../../context/StoreContext'
import { fieldClass, formatBdt, labelClass } from '../../lib/format'
import { unpackText } from '../../lib/localeText'
import { uploadImageFiles } from '../../lib/inventory'
import {
  createPromo,
  deleteBanner,
  deletePromo,
  loadAllBanners,
  loadPromos,
  loadStoreSettings,
  reorderBanners,
  saveBanner,
  saveStoreSettings,
  setBannerActive,
  setBannerImage,
  setPromoActive,
} from '../../lib/offers'
import ImageDropzone from './ImageDropzone'

const emptyBanner = () => ({ id: null, title: '', title_bn: '', subtitle: '', subtitle_bn: '', link_url: '', image_url: '' })

function bannerDraft(banner) {
  const title = unpackText(banner.title, 'en')
  const titleBn = unpackText(banner.title, 'bn')
  const subtitle = unpackText(banner.subtitle, 'en')
  const subtitleBn = unpackText(banner.subtitle, 'bn')
  return {
    id: banner.id,
    title,
    title_bn: titleBn === title ? '' : titleBn,
    subtitle,
    subtitle_bn: subtitleBn === subtitle ? '' : subtitleBn,
    link_url: banner.link_url || '',
    image_url: banner.image_url || '',
  }
}
const emptyPromo = () => ({ code: '', discount_type: 'percentage', discount_value: '', min_order_amount: '', expires_at: '' })

export default function OffersPanel() {
  const { reload } = useStore()
  const [banners, setBanners] = useState([])
  const [bannerForm, setBannerForm] = useState(emptyBanner)
  const [bannerUploading, setBannerUploading] = useState(false)
  const [bannerPreview, setBannerPreview] = useState('')
  const [toast, setToast] = useState('')
  const [settings, setSettings] = useState(null)
  const [promos, setPromos] = useState([])
  const [promoForm, setPromoForm] = useState(emptyPromo)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [bannerMessage, setBannerMessage] = useState('')
  const [settingsMessage, setSettingsMessage] = useState('')
  const [promoMessage, setPromoMessage] = useState('')
  const [pending, setPending] = useState('')

  async function refresh() {
    const [nextBanners, nextSettings, nextPromos] = await Promise.all([loadAllBanners(), loadStoreSettings(), loadPromos()])
    setBanners(nextBanners)
    setSettings(
      nextSettings || {
        id: null,
        threshold_enabled: true,
        threshold_title: 'Free Delivery',
        threshold_amount: 3500,
      },
    )
    setPromos(nextPromos)
    await reload()
  }

  useEffect(() => {
    let active = true
    refresh()
      .catch((err) => {
        if (active) setError(err.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  async function run(key, action, messageSetter, success) {
    setPending(key)
    setError('')
    messageSetter('')
    try {
      await action()
      await refresh()
      if (success) messageSetter(success)
    } catch (err) {
      setError(err.message || 'Could not save.')
    } finally {
      setPending('')
    }
  }

  function moveBanner(index, direction) {
    const next = [...banners]
    const target = index + direction
    if (target < 0 || target >= next.length) return
    const [item] = next.splice(index, 1)
    next.splice(target, 0, item)
    setBanners(next)
    run(`order-${item.id}`, () => reorderBanners(next), setBannerMessage, 'Banner order saved.')
  }

  if (loading) return <p className="text-sm text-neutral-500">Loading offers…</p>

  return (
    <div className="space-y-10">
      {error && <p className="whitespace-pre-line text-sm text-red-600">{error}</p>}
      {toast && (
        <div role="alert" className="fixed bottom-4 right-4 z-50 max-w-sm border border-red-200 bg-white p-4 text-sm text-red-700 shadow-lg">
          <p className="font-semibold">Upload failed</p>
          <p className="mt-1">{toast}</p>
          <button type="button" className="mt-2 text-[11px] uppercase tracking-[0.14em]" onClick={() => setToast('')}>
            Close
          </button>
        </div>
      )}

      <section className="border border-line p-4 sm:p-5">
        <h2 className="text-sm font-semibold uppercase tracking-[0.16em]">Auto-Shuffle Banners</h2>
        <p className="mt-2 text-sm text-neutral-600">Active banners rotate on the homepage every 4.5 seconds. Drag order with the arrows.</p>
        <ul className="mt-4 space-y-3">
          {banners.map((banner, index) => (
            <li key={banner.id} className="flex flex-col gap-3 border border-line p-3 sm:flex-row sm:items-center">
              <span className="h-16 w-24 shrink-0 bg-studio">
                {banner.image_url && <img src={banner.image_url} alt="" className="h-full w-full object-cover" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{unpackText(banner.title, 'en')}</span>
                <span className="block truncate text-xs text-neutral-500">{unpackText(banner.subtitle, 'en') || 'No subtitle'}</span>
                {unpackText(banner.title, 'bn') !== unpackText(banner.title, 'en') && (
                  <span className="block truncate text-xs text-neutral-500">{unpackText(banner.title, 'bn')}</span>
                )}
                <span className="block truncate text-xs text-neutral-500">{banner.link_url || 'No link'}</span>
              </span>
              <span className="flex flex-wrap items-center gap-2">
                <button type="button" disabled={index === 0 || pending} onClick={() => moveBanner(index, -1)} className="border border-line p-2 disabled:opacity-30" aria-label="Move banner up">
                  <ChevronUp size={14} />
                </button>
                <button type="button" disabled={index === banners.length - 1 || pending} onClick={() => moveBanner(index, 1)} className="border border-line p-2 disabled:opacity-30" aria-label="Move banner down">
                  <ChevronDown size={14} />
                </button>
                <label className="flex items-center gap-2 text-xs uppercase tracking-[0.12em]">
                  <input
                    type="checkbox"
                    checked={Boolean(banner.is_active)}
                    onChange={(event) =>
                      run(`active-${banner.id}`, () => setBannerActive(banner.id, event.target.checked), setBannerMessage, 'Banner updated.')
                    }
                  />
                  {banner.is_active ? 'On' : 'Off'}
                </label>
                <button
                  type="button"
                  className="text-[11px] uppercase tracking-[0.14em] underline"
                  onClick={() => {
                    setBannerForm(bannerDraft(banner))
                    setBannerPreview('')
                    setToast('')
                  }}
                >
                  Edit
                </button>
                <button
                  type="button"
                  aria-label="Delete banner"
                  onClick={() => {
                    if (!window.confirm(`Delete “${unpackText(banner.title, 'en')}”?`)) return
                    run(`delete-${banner.id}`, () => deleteBanner(banner.id), setBannerMessage, 'Banner deleted.')
                  }}
                >
                  <Trash2 size={14} />
                </button>
              </span>
            </li>
          ))}
          {!banners.length && <li className="text-sm text-neutral-500">No banners yet. The homepage is using the studio slides.</li>}
        </ul>

        <form
          className="mt-5 grid gap-3 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault()
            run(
              'banner',
              async () => {
                await saveBanner({
                  ...bannerForm,
                  sort_order: banners.length,
                })
                setBannerForm(emptyBanner())
                setBannerPreview('')
              },
              setBannerMessage,
              bannerForm.id ? 'Banner updated.' : 'Banner added.',
            )
          }}
        >
          <p className="sm:col-span-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">
            {bannerForm.id ? 'Edit banner' : 'Add banner'}
          </p>
          <div className="sm:col-span-2">
            <ImageDropzone
              label="Upload Banner Image"
              hint="Recommended size 1280×360 px so the slide stays clear on desktop and mobile."
              uploading={bannerUploading}
              previewClass="h-[120px] w-full max-w-xl object-cover"
              previews={[bannerPreview, bannerForm.image_url].filter(Boolean)}
              onPick={async (picked) => {
                const file = picked[0]
                const local = URL.createObjectURL(file)
                setBannerPreview(local)
                setBannerUploading(true)
                setToast('')
                setError('')
                try {
                  const [url] = await uploadImageFiles([file], 'banners')
                  setBannerForm((current) => ({ ...current, image_url: url }))
                  if (bannerForm.id) {
                    await setBannerImage(bannerForm.id, url)
                    await refresh()
                    setBannerMessage('Banner image uploaded and saved.')
                  } else {
                    setBannerMessage('Banner image uploaded. Save the banner to store this URL.')
                  }
                } catch (err) {
                  const text = err.message || 'Could not upload the banner image to product-images.'
                  setToast(text)
                  setError(text)
                } finally {
                  setBannerPreview('')
                  setBannerUploading(false)
                  URL.revokeObjectURL(local)
                }
              }}
            />
            <label className="mt-3 block">
              <span className={labelClass}>Image URL fallback</span>
              <input
                className={fieldClass}
                placeholder="Or paste an image URL"
                value={bannerForm.image_url}
                onChange={(event) => setBannerForm({ ...bannerForm, image_url: event.target.value })}
              />
            </label>
          </div>
          <label>
            <span className={labelClass}>Title (English)</span>
            <input className={fieldClass} value={bannerForm.title} onChange={(event) => setBannerForm({ ...bannerForm, title: event.target.value })} />
          </label>
          <label>
            <span className={labelClass}>Title (বাংলা)</span>
            <input className={fieldClass} value={bannerForm.title_bn} onChange={(event) => setBannerForm({ ...bannerForm, title_bn: event.target.value })} />
          </label>
          <label>
            <span className={labelClass}>Subtitle (English)</span>
            <input className={fieldClass} value={bannerForm.subtitle} onChange={(event) => setBannerForm({ ...bannerForm, subtitle: event.target.value })} />
          </label>
          <label>
            <span className={labelClass}>Subtitle (বাংলা)</span>
            <input className={fieldClass} value={bannerForm.subtitle_bn} onChange={(event) => setBannerForm({ ...bannerForm, subtitle_bn: event.target.value })} />
          </label>
          <label className="sm:col-span-2">
            <span className={labelClass}>Link</span>
            <input className={fieldClass} placeholder="/shop/shoes or https://" value={bannerForm.link_url} onChange={(event) => setBannerForm({ ...bannerForm, link_url: event.target.value })} />
          </label>
          <div className="flex flex-wrap gap-3 sm:col-span-2">
            <button type="submit" disabled={pending === 'banner'} className="bg-ink px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-white disabled:opacity-40">
              {bannerForm.id ? 'Update banner' : 'Add banner'}
            </button>
            {bannerForm.id && (
              <button type="button" className="text-xs uppercase tracking-[0.14em]" onClick={() => { setBannerForm(emptyBanner()); setBannerPreview('') }}>
                Cancel
              </button>
            )}
          </div>
        </form>
        {bannerMessage && <p className="mt-3 text-sm text-neutral-700">{bannerMessage}</p>}
      </section>

      <section className="border border-line p-4 sm:p-5">
        <h2 className="text-sm font-semibold uppercase tracking-[0.16em]">Cart Threshold Offer</h2>
        <p className="mt-2 text-sm text-neutral-600">Shown in the bag and checkout. Delivery becomes free once the merchandise total reaches the target.</p>
        {settings && (
          <form
            className="mt-4 grid gap-3 sm:grid-cols-2"
            onSubmit={(event) => {
              event.preventDefault()
              run('settings', () => saveStoreSettings(settings), setSettingsMessage, 'Threshold saved.')
            }}
          >
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input
                type="checkbox"
                checked={Boolean(settings.threshold_enabled)}
                onChange={(event) => setSettings({ ...settings, threshold_enabled: event.target.checked })}
              />
              {settings.threshold_enabled ? 'ON' : 'OFF'}
            </label>
            <label>
              <span className={labelClass}>Offer title</span>
              <input className={fieldClass} value={settings.threshold_title || ''} onChange={(event) => setSettings({ ...settings, threshold_title: event.target.value })} />
            </label>
            <label>
              <span className={labelClass}>Minimum amount (BDT)</span>
              <input type="number" min="0" className={fieldClass} value={settings.threshold_amount ?? ''} onChange={(event) => setSettings({ ...settings, threshold_amount: event.target.value })} />
            </label>
            <div className="sm:col-span-2">
              <button type="submit" disabled={pending === 'settings'} className="bg-ink px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-white disabled:opacity-40">
                Save threshold
              </button>
            </div>
          </form>
        )}
        {settingsMessage && <p className="mt-3 text-sm text-neutral-700">{settingsMessage}</p>}
      </section>

      <section className="border border-line p-4 sm:p-5">
        <h2 className="text-sm font-semibold uppercase tracking-[0.16em]">Promo Codes</h2>
        <ul className="mt-4 space-y-2">
          {promos.map((promo) => (
            <li key={promo.id} className="flex flex-col gap-2 border border-line px-3 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
              <span>
                <span className="font-semibold">{promo.code}</span>
                <span className="text-neutral-600">
                  {' '}
                  · {promo.discount_type === 'fixed' ? formatBdt(promo.discount_value) : `${promo.discount_value}%`}
                  {' '}· min {formatBdt(promo.min_order_amount || 0)}
                  {promo.expires_at ? ` · until ${new Date(promo.expires_at).toLocaleString()}` : ''}
                </span>
              </span>
              <span className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-xs uppercase tracking-[0.12em]">
                  <input
                    type="checkbox"
                    checked={Boolean(promo.is_active)}
                    onChange={(event) =>
                      run(`promo-${promo.id}`, () => setPromoActive(promo.id, event.target.checked), setPromoMessage, 'Promo updated.')
                    }
                  />
                  {promo.is_active ? 'Active' : 'Inactive'}
                </label>
                <button
                  type="button"
                  aria-label={`Delete ${promo.code}`}
                  onClick={() => {
                    if (!window.confirm(`Delete promo ${promo.code}?`)) return
                    run(`promo-delete-${promo.id}`, () => deletePromo(promo.id), setPromoMessage, 'Promo deleted.')
                  }}
                >
                  <Trash2 size={14} />
                </button>
              </span>
            </li>
          ))}
          {!promos.length && <li className="text-sm text-neutral-500">No promo codes yet.</li>}
        </ul>
        <form
          className="mt-5 grid gap-3 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault()
            run(
              'promo',
              async () => {
                await createPromo(promoForm)
                setPromoForm(emptyPromo())
              },
              setPromoMessage,
              'Promo created.',
            )
          }}
        >
          <label>
            <span className={labelClass}>Code</span>
            <input className={fieldClass} value={promoForm.code} onChange={(event) => setPromoForm({ ...promoForm, code: event.target.value.toUpperCase() })} />
          </label>
          <label>
            <span className={labelClass}>Discount type</span>
            <select className={fieldClass} value={promoForm.discount_type} onChange={(event) => setPromoForm({ ...promoForm, discount_type: event.target.value })}>
              <option value="percentage">percentage</option>
              <option value="fixed">fixed</option>
            </select>
          </label>
          <label>
            <span className={labelClass}>Discount value</span>
            <input type="number" min="0" className={fieldClass} value={promoForm.discount_value} onChange={(event) => setPromoForm({ ...promoForm, discount_value: event.target.value })} />
          </label>
          <label>
            <span className={labelClass}>Minimum order (BDT)</span>
            <input type="number" min="0" className={fieldClass} value={promoForm.min_order_amount} onChange={(event) => setPromoForm({ ...promoForm, min_order_amount: event.target.value })} />
          </label>
          <label className="sm:col-span-2">
            <span className={labelClass}>Expires</span>
            <input type="datetime-local" className={fieldClass} value={promoForm.expires_at} onChange={(event) => setPromoForm({ ...promoForm, expires_at: event.target.value })} />
          </label>
          <div className="sm:col-span-2">
            <button type="submit" disabled={pending === 'promo'} className="bg-ink px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-white disabled:opacity-40">
              Create promo
            </button>
          </div>
        </form>
        {promoMessage && <p className="mt-3 text-sm text-neutral-700">{promoMessage}</p>}
      </section>
    </div>
  )
}
