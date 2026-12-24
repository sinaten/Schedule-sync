// Lets the site be installed on a phone like an app (Add to Home Screen).
import { appInfo } from '../lib/appid';
import { hexMix } from '../lib/theme';
export default function manifest() {
  const ap = appInfo();
  return {
    name: ap ? ap.name : 'Schedule Sync',
    short_name: ap ? ap.name : 'Schedule Sync',
    description: 'Revit schedules and 3D models',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: ap ? hexMix(ap.color, 8, [28, 31, 35]) : '#16262e',
    theme_color: ap ? hexMix(ap.color, 8, [28, 31, 35]) : '#16262e',
    icons: ap ? [
      { src: '/logos/' + ap.id + '-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/logos/' + ap.id + '-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/logos/' + ap.id + '-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ] : [
      { src: '/icons/192', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/512', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/512', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
