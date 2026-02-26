import { redirect } from 'next/navigation'

// Root path redirects straight to the dashboard so there is no blank landing page.
export default function AdminRootPage() {
  redirect('/dashboard')
}
