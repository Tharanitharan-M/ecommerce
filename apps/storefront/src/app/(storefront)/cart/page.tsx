import { CartPageClient } from '@/components/storefront/cart-page-client'

export const metadata = {
  title: 'Cart',
}

// The cart page is fully client-rendered because cart state lives in
// localStorage via React Context. There is nothing server-side to fetch here.
export default function CartPage() {
  return <CartPageClient />
}
