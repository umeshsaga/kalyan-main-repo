# Kalyan Enterprises – Installable & Updateable App (PWA)

This is a Progressive Web App version of the Kalyan Enterprises order management system.

## What you get

- **Installable** on Android, iOS (Safari), Windows, macOS, ChromeOS
- **Works offline** (orders stay on the phone via localStorage)
- **Auto-update**: when you upload a new version, the app shows “New version available → UPDATE NOW”
- Same features as the original HTML (orders, customers, stock, reports, Supabase sync, etc.)

## Files

```
kalyan-pwa/
├── index.html          ← main app
├── manifest.json       ← install config
├── sw.js               ← service worker (caching + updates)
├── icons/
│   ├── icon-192.png
│   ├── icon-512.png
│   └── apple-touch-icon.png
└── README.md
```

## How to host / deploy

1. Upload the **entire `kalyan-pwa` folder** to any web server that supports HTTPS  
   (required for install + service worker).

   Good free options:
   - GitHub Pages
   - Netlify (drag & drop the folder)
   - Cloudflare Pages
   - Vercel
   - Your own hosting / cPanel

2. Open the site on a phone or computer (must be `https://...`).

## How users install the app

### Android (Chrome)
1. Open the site
2. Browser menu (⋮) → **Install app** / **Add to Home screen**
3. Or wait for the install banner

### iPhone / iPad (Safari)
1. Open the site in Safari
2. Tap the Share button
3. **Add to Home Screen**

### Windows / Mac / Desktop Chrome
1. Open the site
2. Click the install icon in the address bar (or Menu → Install Kalyan Order)

After install it opens full-screen like a native app (no browser bar).

## How to update the app later

1. Make your changes to `index.html` (or other files)
2. **Important**: open `sw.js` and change the cache version string at the top:
   ```js
   const CACHE_NAME = 'kalyan-v1-20261204';  // ← change this every time you deploy
   // e.g. to  'kalyan-v1-20261205'  or  'kalyan-v2'
   ```
3. Upload the updated files to the same hosting location (overwrite)
4. Users who already have the app open will see a green bar:
   **“New version available – UPDATE NOW”**
5. They tap **UPDATE NOW** → app reloads with the new version

No need to uninstall/reinstall.

## Notes

- All business data (orders, customers, stock) stays in the phone’s browser storage + optional Supabase cloud sync.
- The service worker only caches the app shell (HTML + icons). It does **not** interfere with your Supabase API calls.
- For best results always serve over **HTTPS**.

## Version

PWA wrapper created: December 2024  
Base app: KE_x5f_VER32
