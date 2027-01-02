import { Link } from 'react-router-dom'
import { Facebook, Instagram, Mail, MapPin, Phone, Clock } from 'lucide-react'
import { Logo } from '@/components/layout/Logo'
import { Separator } from '@/components/ui/separator'
import { FOOTER_LINKS, NAV_LINKS, PORTAL_LOGIN_LINK, PRODUCT, SERVICE_AREA, SITE } from '@/lib/constants'
import { useShopIdentity } from '@/hooks/useShopIdentity'
import { isHiddenSamplePage } from '@/lib/appMode'

const navLinks = NAV_LINKS.filter((link) => !isHiddenSamplePage(link.to))

export function Footer() {
  const shop = useShopIdentity()
  const hasSocial = Boolean(SITE.social.instagram || SITE.social.facebook)
  return (
    <footer className="bg-secondary/40 text-foreground mt-24 border-t">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-5">
          <div className="md:col-span-2 lg:col-span-1">
            <Logo />
            <p className="text-muted-foreground mt-4 max-w-xs text-sm leading-relaxed">
              {SITE.description}
            </p>
            {hasSocial && (
            <div className="mt-5 flex gap-3">
              <a
                href={SITE.social.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white hover:bg-muted border flex size-9 items-center justify-center rounded-full transition-colors"
                aria-label="Instagram"
              >
                <Instagram className="size-4" />
              </a>
              <a
                href={SITE.social.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white hover:bg-muted border flex size-9 items-center justify-center rounded-full transition-colors"
                aria-label="Facebook"
              >
                <Facebook className="size-4" />
              </a>
            </div>
            )}
          </div>

          <div>
            <h3 className="font-display mb-4 text-sm font-semibold tracking-wide uppercase">Explore</h3>
            <ul className="space-y-2.5 text-sm">
              {navLinks.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="text-muted-foreground hover:text-foreground">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display mb-4 text-sm font-semibold tracking-wide uppercase">More</h3>
            <ul className="space-y-2.5 text-sm">
              {FOOTER_LINKS.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="text-muted-foreground hover:text-foreground">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display mb-4 text-sm font-semibold tracking-wide uppercase">Contact</h3>
            <ul className="text-muted-foreground space-y-3 text-sm">
              {shop.address && (
                <li className="flex gap-2">
                  <MapPin className="size-4 shrink-0 translate-y-0.5" />
                  <span>{shop.address}</span>
                </li>
              )}
              <li className="text-primary flex gap-2 text-xs font-medium">
                <MapPin className="size-4 shrink-0 translate-y-0.5" />
                <span>{SERVICE_AREA.message}</span>
              </li>
              {shop.phone && (
                <li className="flex gap-2">
                  <Phone className="size-4 shrink-0 translate-y-0.5" />
                  <a href={`tel:${shop.phone}`}>{shop.phone}</a>
                </li>
              )}
              {SITE.email && (
                <li className="flex gap-2">
                  <Mail className="size-4 shrink-0 translate-y-0.5" />
                  <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
                </li>
              )}
            </ul>
          </div>

          <div>
            <h3 className="font-display mb-4 text-sm font-semibold tracking-wide uppercase">Hours</h3>
            <div className="text-muted-foreground flex gap-2 text-sm">
              <Clock className="size-4 shrink-0 translate-y-0.5" />
              <span>{SITE.hours}</span>
            </div>
          </div>
        </div>

        <Separator className="bg-border my-10" />

        <div className="text-muted-foreground flex flex-col items-center justify-between gap-3 text-xs sm:flex-row">
          <p>
            &copy; {new Date().getFullYear()} {shop.name}. All rights reserved.
          </p>
          <p>Runs on {PRODUCT.name}</p>
          <div className="flex items-center gap-4">
            <Link to={PORTAL_LOGIN_LINK.to} className="hover:text-foreground">
              {PORTAL_LOGIN_LINK.label}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
