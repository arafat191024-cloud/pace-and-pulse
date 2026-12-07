import BrandLogo from './BrandLogo'
import { useLang } from '../context/LanguageContext'
import { formatBdt, zoneLabel } from '../lib/format'
import { formatAddress } from '../lib/locations'

export default function Invoice({ order }) {
  const { t, lang } = useLang()
  const items = order.items || []
  const pieces = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0)
  const promoOff = Number(order.promo_discount ?? order.discount_amount ?? 0)
  const delivery = Number(order.delivery_fee ?? order.delivery_charge ?? 0)
  const zone = lang === 'bn' ? (order.delivery_zone === 'outside_dhaka' ? t('outside') : t('inside')) : zoneLabel(order.delivery_zone)

  return (
    <article className="invoice border border-line bg-white p-5 text-ink sm:p-8">
      <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
        <BrandLogo variant="full" theme="dark" />
        <div className="text-right">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em]">PP | PACE & PULSE</p>
          <p className="mt-2 text-xs uppercase tracking-[0.14em] text-neutral-500">{t('invoice')}</p>
        </div>
      </div>

      <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-[11px] uppercase tracking-[0.14em] text-neutral-500">{t('orderNumber')}</dt>
          <dd className="font-semibold">{order.order_number}</dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-[0.14em] text-neutral-500">{t('customer')}</dt>
          <dd>{order.customer_name}</dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-[0.14em] text-neutral-500">{t('phone')}</dt>
          <dd>{order.phone}</dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-[0.14em] text-neutral-500">{t('zone')}</dt>
          <dd>{zone}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-[11px] uppercase tracking-[0.14em] text-neutral-500">{t('address')}</dt>
          <dd>{formatAddress(order, lang)}</dd>
        </div>
      </dl>

      <table className="mt-5 w-full table-fixed text-left text-xs sm:text-sm">
        <thead className="text-[11px] uppercase tracking-[0.12em] text-neutral-500">
          <tr>
            <th className="pb-2 font-semibold">{t('item')}</th>
            <th className="pb-2 font-semibold">{t('size')}</th>
            <th className="pb-2 font-semibold">{t('color')}</th>
            <th className="pb-2 text-right font-semibold">{t('qty')}</th>
            <th className="pb-2 text-right font-semibold">{t('amount')}</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, index) => (
            <tr key={`${item.product_name}-${index}`} className="border-t border-line">
              <td className="break-words py-2 pr-2">{item.product_name}</td>
              <td className="py-2">{item.size}</td>
              <td className="py-2">{item.color}</td>
              <td className="py-2 text-right">{item.quantity}</td>
              <td className="py-2 text-right">{formatBdt(Number(item.unit_price) * Number(item.quantity))}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-4 flex justify-between border-t border-line pt-3 text-sm">
        <span>{t('totalPieces')}</span>
        <span>{pieces}</span>
      </div>
      <dl className="mt-3 space-y-1.5 text-sm">
        <div className="flex justify-between">
          <dt className="text-neutral-500">{t('subtotal')}</dt>
          <dd>{formatBdt(order.subtotal)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-neutral-500">{t('promo')}{order.promo_code ? ` · ${order.promo_code}` : ''}</dt>
          <dd>{promoOff ? `−${formatBdt(promoOff)}` : formatBdt(0)}</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-neutral-500">{t('delivery')}</dt>
          <dd>{delivery === 0 ? t('free') : formatBdt(delivery)}</dd>
        </div>
        <div className="flex justify-between border-t border-line pt-2 text-base font-semibold">
          <dt>{t('grandTotal')}</dt>
          <dd>{formatBdt(order.total)}</dd>
        </div>
      </dl>
    </article>
  )
}
