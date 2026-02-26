import * as Sentry from '@sentry/nextjs'

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  integrations: [
    Sentry.replayIntegration({
      maskAllText: true,
      blockAllMedia: true,
    }),
  ],

  tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.2 : 1.0,

  // Capture more admin sessions since admin errors are higher priority.
  replaysSessionSampleRate: 0.2,
  replaysOnErrorSampleRate: 1.0,

  enabled: process.env.NODE_ENV === 'production',
})
