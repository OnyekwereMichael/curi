import * as Sentry from '@sentry/react';
import posthog from 'posthog-js';

/** No session recording or analytics while a child is on the screen. */
export function stopTracking() {
  void Sentry.getReplay()?.stop();
  if (posthog.__loaded) {
    posthog.stopSessionRecording();
    posthog.opt_out_capturing();
  }
}

export function resumeTracking() {
  Sentry.getReplay()?.startBuffering();
  if (posthog.__loaded) {
    posthog.opt_in_capturing({ captureEventName: false });
    posthog.startSessionRecording();
  }
}

/** True when the app is opened straight onto a child's screen, so tracking never starts. */
export function childOnDevice() {
  try {
    return Object.keys(localStorage).some((k) => k.startsWith('curi_kid_playing_'));
  } catch {
    return false;
  }
}
