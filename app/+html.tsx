import { ScrollViewStyleReset } from 'expo-router/html';
import type { PropsWithChildren } from 'react';
import { darkColors, lightColors } from '../src/theme/theme';

// Registers public/sw.js once the page has loaded, so the app shell is cached for offline use.
const registerServiceWorker = `
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js'));
}
`;

// Story_024: the page background before the app has loaded follows the browser's light or dark
// setting, so a dark user doesn't see a light flash. Once loaded, the app paints its own background.
const pageBackground = `
body { background-color: ${lightColors.background}; }
@media (prefers-color-scheme: dark) { body { background-color: ${darkColors.background}; } }
`;

// Root HTML for the web build (only used on web). Links the PWA manifest so the app is installable.
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <title>HiveMind</title>
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" media="(prefers-color-scheme: light)" content={lightColors.background} />
        <meta name="theme-color" media="(prefers-color-scheme: dark)" content={darkColors.background} />
        <link rel="apple-touch-icon" href="/icons/icon-192.png" />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: pageBackground }} />
        <script dangerouslySetInnerHTML={{ __html: registerServiceWorker }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
