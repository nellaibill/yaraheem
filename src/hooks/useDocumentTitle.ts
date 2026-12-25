import { useEffect } from 'react'
import { PRODUCT } from '@/lib/constants'
import { currentShopName, useShopIdentity } from '@/hooks/useShopIdentity'

const BACK_OFFICE = /^\/(admin|staff|delivery|print|portal)(\/|$)/

/** "Menu | <restaurant name>" on the customer pages; "Dashboard | AllBizERP Restaurant" on the staff and admin screens. */
export function useDocumentTitle(title: string) {
  const { name } = useShopIdentity()

  useEffect(() => {
    const previous = document.title
    const suffix = BACK_OFFICE.test(window.location.pathname) ? PRODUCT.name : name || currentShopName()
    document.title = `${title} | ${suffix}`
    return () => {
      document.title = previous
    }
  }, [title, name])
}
