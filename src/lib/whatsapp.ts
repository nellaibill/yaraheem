/**
 * WhatsApp click-to-chat: opens WhatsApp (app or web) with the message typed in, ready to send. Free and needs no
 * account setup; sending without a click needs the paid WhatsApp Business Platform.
 */
export function whatsAppLink(phone: string | null | undefined, text: string) {
  const digits = (phone ?? '').replace(/\D/g, '')
  const to =
    digits.length === 10
      ? `91${digits}`
      : digits.length === 12 && digits.startsWith('91')
        ? digits
        : ''
  return `https://wa.me/${to}?text=${encodeURIComponent(text)}`
}

/** True when the number can receive a WhatsApp message (an Indian mobile number). */
export const canWhatsApp = (phone: string | null | undefined) => {
  const d = (phone ?? '').replace(/\D/g, '')
  return /^[6-9]\d{9}$/.test(d.length === 12 && d.startsWith('91') ? d.slice(2) : d)
}

/** The title GST law asks for: a tax invoice when registered, a bill of supply under composition. */
export function billTitle(gstin?: string | null, composition?: boolean) {
  if (!gstin) return 'Bill'
  return composition ? 'Bill of Supply' : 'Tax Invoice'
}

/** "Rs. 1,234.50": tax lines on a GST bill keep their paise. */
export const rupeesAndPaise = (amount: number) =>
  `Rs. ${new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount)}`

/** The bill as a WhatsApp message: shop, bill number, items (first 15), total and a thank-you. */
export function billMessage(opts: {
  shop: string
  title: string
  lines: { name: string; quantity: number; amount: number }[]
  extras: [string, number][]
  total: number
  footer: string
}) {
  const shown = opts.lines
    .slice(0, 15)
    .map((l) => `${l.quantity} x ${l.name} = Rs. ${Math.round(l.amount)}`)
  if (opts.lines.length > 15) shown.push(`+ ${opts.lines.length - 15} more items`)
  return [
    `*${opts.shop}*`,
    opts.title,
    '',
    ...shown,
    '',
    ...opts.extras.filter(([, v]) => v !== 0).map(([k, v]) => `${k}: ${rupeesAndPaise(v)}`),
    `*Total: ${rupeesAndPaise(opts.total)}*`,
    '',
    opts.footer,
  ].join('\n')
}
