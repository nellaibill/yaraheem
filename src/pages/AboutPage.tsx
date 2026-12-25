import { motion } from 'framer-motion'
import { Heart, Leaf, ShieldCheck, Users } from 'lucide-react'
import { SectionHeading } from '@/components/common/SectionHeading'
import { DishVisual } from '@/components/common/DishVisual'
import { Card, CardContent } from '@/components/ui/card'
import { useDocumentTitle } from '@/hooks/useDocumentTitle'
import { useShopIdentity } from '@/hooks/useShopIdentity'

const VALUES = [
  {
    icon: Heart,
    title: 'Made with Care',
    description: 'Every dish is cooked fresh when you order it.',
  },
  {
    icon: Leaf,
    title: 'Fresh, Always',
    description: 'Vegetables, meat and spices are bought fresh every day.',
  },
  {
    icon: ShieldCheck,
    title: 'Clean Kitchen',
    description: 'A clean kitchen and an FSSAI licence printed on every bill.',
  },
  {
    icon: Users,
    title: 'Here for Families',
    description: 'Comfortable seating for families and friends, with quick, friendly service.',
  },
]

export default function AboutPage() {
  useDocumentTitle('About Us')
  const shop = useShopIdentity()

  return (
    <div>
      <section className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
        <motion.div
          initial={{ opacity: 0, x: -16 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="flex flex-col justify-center gap-5"
        >
          <span className="bg-primary/10 text-primary w-fit rounded-full px-3 py-1 text-xs font-semibold tracking-[0.15em] uppercase">
            About Us
          </span>
          <h1 className="font-display text-3xl font-bold sm:text-4xl">{shop.name}</h1>
          <p className="text-muted-foreground leading-relaxed">
            {shop.tagline} We serve freshly cooked meals for dine-in, takeaway and home delivery, and we take orders for
            parties and events.
          </p>
          {shop.address && <p className="text-muted-foreground leading-relaxed">Find us at {shop.address}.</p>}
        </motion.div>
        <motion.div
          initial={{ opacity: 0, x: 16 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
        >
          <DishVisual seed="about-hero" category="biryani" className="aspect-4/3 w-full rounded-2xl" />
        </motion.div>
      </section>

      <section className="bg-secondary/40 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading eyebrow="What We Stand For" title="Our Values" />
          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((value) => (
              <Card key={value.title} className="text-center">
                <CardContent className="flex flex-col items-center gap-3 p-6">
                  <span className="bg-primary text-primary-foreground flex size-12 items-center justify-center rounded-full">
                    <value.icon className="size-5" />
                  </span>
                  <h3 className="font-display text-base font-semibold">{value.title}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">{value.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
