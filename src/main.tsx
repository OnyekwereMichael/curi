import { isNativeApp } from './lib/native'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import * as Sentry from '@sentry/react'
import posthog from 'posthog-js'
import './index.css'
import App from './App.tsx'
import { registerSW } from 'virtual:pwa-register'
import { ErrorState } from './components/ErrorState.tsx'
import { childOnDevice } from './lib/kids/privacy'

// A child's screen is never recorded or counted.
const childPlaying = childOnDevice()

Sentry.init({
  dsn: 'https://681e74739716b56eb1e7071cdbb33caa@o4508211596951552.ingest.us.sentry.io/4512068204494848',
  integrations: [
    Sentry.browserTracingIntegration(),
    ...(childPlaying ? [] : [Sentry.replayIntegration()]),
  ],
  tracesSampleRate: 1.0,
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,
})

const posthogKey = import.meta.env.VITE_POSTHOG_KEY
if (posthogKey && !childPlaying) {
  posthog.init(posthogKey, {
    api_host: import.meta.env.VITE_POSTHOG_HOST || 'https://us.i.posthog.com',
    person_profiles: 'identified_only',
    capture_pageview: true,
  })
}

// The installed app ships its files with it, so it needs no offline worker.
if ('serviceWorker' in navigator && !isNativeApp) {
  registerSW({ immediate: true })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Sentry.ErrorBoundary fallback={<ErrorState />}>
      <App />
    </Sentry.ErrorBoundary>
  </StrictMode>,
)


