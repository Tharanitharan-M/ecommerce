import { PrismaClient, ProductStatus } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.warn('Seeding database...')

  // Clean existing data so we get a fresh seed each run
  await prisma.review.deleteMany()
  await prisma.orderItem.deleteMany()
  await prisma.order.deleteMany()
  await prisma.cartItem.deleteMany()
  await prisma.cart.deleteMany()
  await prisma.inventory.deleteMany()
  await prisma.productVariant.deleteMany()
  await prisma.productImage.deleteMany()
  await prisma.product.deleteMany()
  await prisma.category.deleteMany()
  await prisma.address.deleteMany()
  await prisma.user.deleteMany()

  // Categories
  const apparelCategory = await prisma.category.create({
    data: {
      name: 'Apparel',
      slug: 'apparel',
      description: 'Clothing and accessories for everyday wear.',
    },
  })

  const electronicsCategory = await prisma.category.create({
    data: {
      name: 'Electronics',
      slug: 'electronics',
      description: 'Gadgets and devices for work and play.',
    },
  })

  // Products
  const tShirt = await prisma.product.create({
    data: {
      name: 'Classic Cotton Tee',
      slug: 'classic-cotton-tee',
      description: 'A comfortable everyday t-shirt made from 100% organic cotton.',
      status: ProductStatus.ACTIVE,
      categoryId: apparelCategory.id,
      basePrice: 29.99,
      compareAtPrice: 39.99,
      tags: ['cotton', 'casual', 'basics'],
      images: {
        create: [
          {
            url: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800',
            altText: 'Classic Cotton Tee in white',
            position: 0,
          },
        ],
      },
      variants: {
        create: [
          { title: 'Small / White', sku: 'CCT-WHT-S', price: 29.99, position: 0 },
          { title: 'Medium / White', sku: 'CCT-WHT-M', price: 29.99, position: 1 },
          { title: 'Large / White', sku: 'CCT-WHT-L', price: 29.99, position: 2 },
          { title: 'Small / Black', sku: 'CCT-BLK-S', price: 29.99, position: 3 },
          { title: 'Medium / Black', sku: 'CCT-BLK-M', price: 29.99, position: 4 },
          { title: 'Large / Black', sku: 'CCT-BLK-L', price: 29.99, position: 5 },
        ],
      },
    },
    include: { variants: true },
  })

  const wirelessHeadphones = await prisma.product.create({
    data: {
      name: 'Wireless Noise-Cancelling Headphones',
      slug: 'wireless-noise-cancelling-headphones',
      description:
        'Over-ear headphones with active noise cancellation and 30 hours of battery life.',
      status: ProductStatus.ACTIVE,
      categoryId: electronicsCategory.id,
      basePrice: 199.99,
      compareAtPrice: 249.99,
      tags: ['audio', 'wireless', 'noise-cancelling'],
      images: {
        create: [
          {
            url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800',
            altText: 'Wireless headphones in black',
            position: 0,
          },
        ],
      },
      variants: {
        create: [
          { title: 'Black', sku: 'WNC-HP-BLK', price: 199.99, position: 0 },
          { title: 'White', sku: 'WNC-HP-WHT', price: 199.99, position: 1 },
        ],
      },
    },
    include: { variants: true },
  })

  // Seed inventory for every variant
  const allVariants = [...tShirt.variants, ...wirelessHeadphones.variants]
  await Promise.all(
    allVariants.map((v) =>
      prisma.inventory.create({
        data: {
          variantId: v.id,
          quantity: Math.floor(Math.random() * 80) + 20,
          lowStockThreshold: 5,
        },
      })
    )
  )

  // Admin user
  await prisma.user.create({
    data: {
      email: 'admin@example.com',
      name: 'Admin User',
      role: 'ADMIN',
    },
  })

  // Customer user with address
  const customer = await prisma.user.create({
    data: {
      email: 'customer@example.com',
      name: 'Jane Doe',
      role: 'CUSTOMER',
    },
  })

  await prisma.address.create({
    data: {
      userId: customer.id,
      line1: '123 Main St',
      city: 'Salt Lake City',
      state: 'UT',
      postalCode: '84101',
      country: 'US',
      isDefault: true,
    },
  })

  console.warn(`Seed complete.`)
  console.warn(`  Categories : ${await prisma.category.count()}`)
  console.warn(`  Products   : ${await prisma.product.count()}`)
  console.warn(`  Variants   : ${await prisma.productVariant.count()}`)
  console.warn(`  Users      : ${await prisma.user.count()}`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
