import { Capacitor } from '@capacitor/core';

/** True inside the installed Android or iOS app, false on the website and PWA. */
export const isNativeApp = Capacitor.isNativePlatform();

/** The address to put in emails and share links. Inside the app `window.location` is a local one nobody else can open. */
export const webOrigin = () => (isNativeApp ? 'https://www.trycuri.app' : window.location.origin);
