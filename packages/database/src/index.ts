// Re-export the prisma client instance and all generated types so
// consuming apps only need one import path.
export { prisma } from './client'
export type {
  User,
  Address,
  Category,
  Product,
  ProductImage,
  ProductVariant,
  Inventory,
  Cart,
  CartItem,
  Order,
  OrderItem,
  Review,
  UserRole,
  OrderStatus,
  PaymentStatus,
  ProductStatus,
} from '@prisma/client'
