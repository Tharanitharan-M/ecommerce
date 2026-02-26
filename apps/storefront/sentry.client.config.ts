import * as Sentry from '@sentry/nextjs'

// This file runs on the client (browser). Keep it lightweight since
// it is loaded on every page visit.
Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  // Capture 10% of sessions as replays in production.
  // Session Replay is great for understanding what the user did right
  // before an error occurred.
  integrations: [
    Sentry.replayIntegration({
      maskAllText: true,
      blockAllMedia: true,
    }),
  ],

  // Trace 10% of requests in production to avoid noise on the dashboard.
  tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,

  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,

  // Only enable Sentry in staging and production. In development we use
  // console output instead so the dashboard does not fill up with local errors.
  enabled: process.env.NODE_ENV === 'production',
})
