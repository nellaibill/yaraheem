import type { DineInBillingRatesDto } from '@/lib/api/types'

const round2 = (value: number) => Math.round(value * 100) / 100

/**
 * The bill total before it is saved, worked out the way the server does (DineInBillCalculator, no discount): GST
 * inside the menu price or added on top, service charge on the value before GST, then round off to the rupee.
 * The saved bill from the server is what prints; this only lets the cashier say the amount first.
 */
export function quickBillTotal(subtotal: number, rates: DineInBillingRatesDto | null): number {
  if (!rates) return subtotal
  const rate = rates.taxRatePercent
  let taxable: number
  let tax: number
  if (rates.pricesIncludeTax) {
    tax = round2(subtotal - subtotal / (1 + rate / 100))
    taxable = subtotal - tax
  } else {
    taxable = subtotal
    tax = round2((subtotal * rate) / 100)
  }
  const serviceCharge = round2((taxable * rates.serviceChargePercent) / 100)
  const exact = taxable + tax + serviceCharge
  return rates.roundOffTotal ? Math.round(exact) : round2(exact)
}
