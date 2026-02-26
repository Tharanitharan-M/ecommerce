import * as Sentry from '@sentry/nextjs'

// This file runs in the Node.js server runtime (API routes, Server Actions,
// Server Components). Errors thrown here are captured automatically.
Sentry.init({
  dsn: process.env.SENTRY_DSN ?? process.env.NEXT_PUBLIC_SENTRY_DSN,

  tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,

  enabled: process.env.NODE_ENV === 'production',
})
