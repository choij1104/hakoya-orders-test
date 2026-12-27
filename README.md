# HAKOYA Orders

Single-file order book (`index.html`), with optional family sharing.

- `src/family-sync.js`: sharing layer. Rebuild after a change:
  `npx esbuild src/family-sync.js --bundle --minify --format=iife --target=es2020 --outfile=vendor/family-sync.js`
  (needs `npm i firebase esbuild`; do not commit `node_modules`)
- `firebase-config.js`: public web config; `null` turns sharing off and the app works on this device only.
- `firestore.rules`: access rules. `members/{uid}.role` is `owner` or `staff`.
  Staff can read orders and mark Completed, then Delivered. Everything else is owner only.
- Turn off self sign-up in Firebase Authentication. Never commit order data or passwords.
