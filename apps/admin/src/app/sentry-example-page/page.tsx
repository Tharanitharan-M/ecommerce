'use client'

import * as Sentry from '@sentry/nextjs'

export default function SentryExamplePage() {
  function triggerError() {
    Sentry.captureMessage('Test error from admin Sentry example page.')
    throw new Error('Sentry admin test error')
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-gray-900">Sentry Test Page</h1>
        <p className="mt-2 text-sm text-gray-500">
          Click the button to trigger a test error. Check your Sentry dashboard to confirm it was captured.
        </p>
        <button
          onClick={triggerError}
          className="mt-6 rounded-md border border-red-300 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
        >
          Trigger Test Error
        </button>
      </div>
    </main>
  )
}
