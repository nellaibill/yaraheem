import { MessageCircle } from 'lucide-react'
import { useShopIdentity } from '@/hooks/useShopIdentity'

/** Floating chat button; shown only when the restaurant's phone (Bill settings) is a WhatsApp-able mobile number. */
export function WhatsAppButton() {
  const shop = useShopIdentity()
  if (!shop.whatsapp) return null
  const message = encodeURIComponent(`Hello ${shop.name}, I'd like to know more.`)

  return (
    <a
      href={`https://wa.me/${shop.whatsapp}?text=${message}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className="fixed right-4 bottom-24 z-40 flex size-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition-transform hover:scale-105 lg:right-5 lg:bottom-5"
    >
      <MessageCircle className="size-6" fill="white" />
    </a>
  )
}
