import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, ChefHat, Clock, ImageIcon, Sparkles, Tag, Users2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SectionHeading } from '@/components/common/SectionHeading'
import { DishVisual } from '@/components/common/DishVisual'
import { MenuSectionStrip } from '@/features/menu/components/MenuSectionStrip'
import { MenuCard } from '@/features/menu/components/MenuCard'
import { CateringPackageCard } from '@/features/catering/components/CateringPackageCard'
import { MENU_CATEGORY_LABELS } from '@/features/menu/data/menuData'
import { useMenuData } from '@/features/menu/hooks/useMenuData'
import { cateringPackages } from '@/features/catering/data/cateringData'
import { galleryImages } from '@/features/gallery/data/galleryData'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useRestaurantSettings } from '@/hooks/useRestaurantSettings'
import { useShopIdentity } from '@/hooks/useShopIdentity'
import { SAMPLE_PAGES } from '@/lib/appMode'
import { formatCurrency } from '@/lib/utils'
import type { MenuCategory, MenuSectionKey } from '@/types'

const categoryList = Object.keys(MENU_CATEGORY_LABELS) as MenuCategory[]
const galleryPreview = galleryImages.slice(0, 6)

const STATS = [
  { label: 'Family seating', value: 'Dine-in' },
  { label: 'Packed fresh', value: 'Takeaway' },
  { label: 'Straight to your door', value: 'Delivery' },
  { label: 'For parties and events', value: 'Catering' },
]

const FEATURES = [
  {
    icon: ChefHat,
    title: 'Cooked to Order',
    description: 'Every dish is made fresh in our kitchen when you order it.',
  },
  {
    icon: Clock,
    title: 'Quick Service',
    description: 'Orders go straight to the kitchen, so your food reaches you hot and on time.',
  },
  {
    icon: Users2,
    title: 'Friendly Staff',
    description: 'A team that takes care of your table, your order and your bill.',
  },
  {
    icon: Sparkles,
    title: 'Fresh Ingredients',
    description: 'Fresh vegetables, meat and spices, bought every day.',
  },
]

export default function HomePage() {
  useDocumentTitle('Home')
  const shop = useShopIdentity()
  const navigate = useNavigate()
  const { items, sections } = useMenuData()
  const { settings } = useRestaurantSettings()

  const availableItems = items.filter((item) => item.isAvailable !== false)
  const bySection = (key: MenuSectionKey) => availableItems.filter((item) => item.sections?.includes(key))
  const sectionByKey = (key: MenuSectionKey) => sections.find((s) => s.key === key)
  const todaysSpecialKey = settings.todaysSpecialKey as MenuSectionKey
  const bestSellers = availableItems.filter((item) => item.isBestSeller)
  const combos = availableItems.filter((item) => item.category === 'combos')

  return (
    <div>
      <section className="relative overflow-hidden">
        <div className="from-primary/5 to-background absolute inset-0 bg-gradient-to-b" />
        <div className="relative mx-auto flex max-w-7xl flex-col items-center gap-8 px-4 py-24 text-center sm:px-6 sm:py-32 lg:px-8">
          <motion.span
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="bg-primary/10 text-primary w-fit rounded-full px-4 py-1.5 text-xs font-semibold tracking-[0.2em] uppercase"
          >
            Dine-in &middot; Takeaway &middot; Home delivery
          </motion.span>
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="max-w-3xl text-balance font-display text-4xl font-bold text-foreground sm:text-6xl"
          >
            {shop.name}
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-muted-foreground max-w-xl text-balance sm:text-lg"
          >
            {shop.tagline} Order online for home delivery or takeaway, or come in for a meal with family and
            friends.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <Button asChild size="lg" className="gap-2">
              <Link to="/menu">
                Order Online <ArrowRight className="size-4" />
              </Link>
            </Button>
            {SAMPLE_PAGES && (
              <Button
                asChild
                size="lg"
                variant="outline"
                className=""
              >
                <Link to="/catering">Catering</Link>
              </Button>
            )}
          </motion.div>
        </div>

        <div className="relative border-y bg-white">
          <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-10 sm:px-6 lg:grid-cols-4 lg:px-8">
            {STATS.filter((stat) => SAMPLE_PAGES || stat.value !== 'Catering').map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="font-display text-2xl font-bold sm:text-3xl">{stat.value}</p>
                <p className="text-muted-foreground text-xs sm:text-sm">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold sm:text-2xl">Shop by Category</h2>
          <Link to="/categories" className="text-primary text-sm font-medium hover:underline">
            View all
          </Link>
        </div>
        <div className="mt-6 flex gap-4 overflow-x-auto pb-2">
          {categoryList.map((category) => (
            <Link
              key={category}
              to={`/menu?category=${category}`}
              className="group flex w-24 shrink-0 flex-col items-center gap-2 text-center"
            >
              <DishVisual category={category} seed={category} className="size-20 rounded-2xl transition-transform group-hover:scale-105" />
              <span className="text-xs font-medium">{MENU_CATEGORY_LABELS[category]}</span>
            </Link>
          ))}
        </div>
      </section>

      {settings.offersEnabled && settings.bannerEnabled && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link
            to={SAMPLE_PAGES ? '/offers' : '/menu'}
            className="from-gold/20 to-gold/5 border-gold/30 flex items-center justify-between gap-4 rounded-2xl border bg-gradient-to-r px-6 py-4 transition-colors hover:bg-gold/10"
          >
            <div className="flex items-center gap-3">
              <span className="bg-gold text-gold-foreground flex size-10 shrink-0 items-center justify-center rounded-full">
                <Tag className="size-4.5" />
              </span>
              <div>
                <p className="text-sm font-semibold">
                  {settings.bannerTitle}
                  {settings.bannerCode ? ` — Code ${settings.bannerCode}` : ''}
                </p>
                <p className="text-muted-foreground text-xs">{settings.bannerDescription}</p>
              </div>
            </div>
            <ArrowRight className="text-muted-foreground size-4 shrink-0" />
          </Link>
        </section>
      )}

      {sectionByKey(todaysSpecialKey) && (
        <MenuSectionStrip section={sectionByKey(todaysSpecialKey)!} items={bySection(todaysSpecialKey)} />
      )}

      {bestSellers.length > 0 && (
        <section className="bg-secondary/40 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeading
              eyebrow="Fan Favorites"
              title="Best Sellers"
              description="The dishes our guests reorder every single week."
            />
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {bestSellers.slice(0, 4).map((item) => (
                <MenuCard key={item.id} item={item} />
              ))}
            </div>
          </div>
        </section>
      )}

      {todaysSpecialKey !== 'friday' && sectionByKey('friday') && (
        <MenuSectionStrip section={sectionByKey('friday')!} items={bySection('friday')} />
      )}
      {todaysSpecialKey !== 'sunday' && sectionByKey('sunday') && (
        <MenuSectionStrip section={sectionByKey('sunday')!} items={bySection('sunday')} />
      )}
      {todaysSpecialKey !== 'midnight' && sectionByKey('midnight') && (
        <MenuSectionStrip section={sectionByKey('midnight')!} items={bySection('midnight')} />
      )}

      {combos.length > 0 && (
        <section className="py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SectionHeading
              eyebrow="Feed the Whole Table"
              title="Combos & Family Packs"
              description="Pre-built spreads for every group size — from a family dinner to a full-blown celebration."
            />
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {combos.map((item) => (
                <div key={item.id} className="flex flex-col gap-3 rounded-2xl border p-5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-lg font-semibold">{item.name}</h3>
                    <span className="font-display text-lg font-bold">{formatCurrency(item.price)}</span>
                  </div>
                  <p className="text-muted-foreground text-sm">{item.description}</p>
                  {item.comboSlots && (
                    <ul className="text-muted-foreground mt-1 flex flex-col gap-1 text-xs">
                      {item.comboSlots.map((slot) => (
                        <li key={slot} className="flex items-start gap-1.5">
                          <span className="bg-gold mt-1.5 size-1 shrink-0 rounded-full" />
                          {slot}
                        </li>
                      ))}
                    </ul>
                  )}
                  <Button asChild variant="outline" className="mt-2">
                    <Link to={`/food/${item.id}`}>View Combo</Link>
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {SAMPLE_PAGES && (
        <>
          <section className="bg-secondary/40 py-20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <SectionHeading
                eyebrow="Catering"
                title="Packages for Every Occasion"
                description="From 20-guest gatherings to 500-guest weddings — fully staffed, fully catered."
              />
              <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {cateringPackages.slice(0, 4).map((pkg) => (
                  <CateringPackageCard key={pkg.id} pkg={pkg} onEnquire={() => navigate('/catering')} />
                ))}
              </div>
            </div>
          </section>

          <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
            <div className="bg-primary/5 relative overflow-hidden rounded-2xl border p-10 sm:p-16">
              <div className="relative flex flex-col items-start gap-5 sm:max-w-lg">
                <span className="bg-primary/10 text-primary rounded-full px-3 py-1 text-xs font-semibold tracking-widest uppercase">
                  Catering Services
                </span>
                <h2 className="font-display text-3xl font-bold sm:text-4xl">
                  Planning a Wedding or Corporate Event?
                </h2>
                <p className="text-muted-foreground">
                  Choose from curated packages or build a custom menu. Our team manages everything from
                  live counters to full staffing.
                </p>
                <Button asChild size="lg" className="gap-2">
                  <Link to="/catering">
                    View Catering Packages <ArrowRight className="size-4" />
                  </Link>
                </Button>
              </div>
              <DishVisual
                seed="catering-cta"
                category="biryani"
                className="absolute top-1/2 right-8 hidden size-40 -translate-y-1/2 rounded-full lg:flex"
              />
            </div>
          </section>

          <section className="bg-secondary/40 py-20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="flex items-center justify-between">
                <SectionHeading eyebrow="Gallery" title="From Our Kitchen" align="left" className="mb-0" />
                <Link to="/gallery" className="text-primary hidden shrink-0 items-center gap-1 text-sm font-medium hover:underline sm:flex">
                  View gallery <ArrowRight className="size-3.5" />
                </Link>
              </div>
              <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                {galleryPreview.map((image, index) => (
                  <motion.div
                    key={image.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true, margin: '-40px' }}
                    transition={{ duration: 0.3, delay: (index % 6) * 0.04 }}
                  >
                    <Link to="/gallery" className="group block overflow-hidden rounded-xl">
                      <DishVisual
                        seed={image.id}
                        category="biryani"
                        className="aspect-square w-full transition-transform duration-500 group-hover:scale-105"
                        iconClassName="size-8"
                      />
                    </Link>
                  </motion.div>
                ))}
              </div>
              <div className="mt-6 flex justify-center sm:hidden">
                <Button asChild variant="outline" className="gap-1.5">
                  <Link to="/gallery">
                    <ImageIcon className="size-4" /> View Gallery
                  </Link>
                </Button>
              </div>
            </div>
          </section>
        </>
      )}

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={`Why ${shop.name}`}
          title="Good Food, Served Right"
          description="Fresh food, a clean kitchen and quick service, every day."
        />
        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-40px' }}
              transition={{ duration: 0.4 }}
              className="bg-card flex flex-col gap-3 rounded-xl border p-6"
            >
              <span className="bg-primary text-primary-foreground flex size-11 items-center justify-center rounded-full">
                <feature.icon className="size-5" />
              </span>
              <h3 className="font-display text-lg font-semibold">{feature.title}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  )
}
