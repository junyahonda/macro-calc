# Daily macros

A static, phone-first calorie and macro calculator, with an optional daily food log. No accounts, tracking, external fonts, API keys, or runtime dependencies. Profiles and food entries are kept in localStorage on the current browser; clearing site data removes them.

## Develop

Requires Node.js 24 and Python 3. No dependency installation is needed.

```sh
npm start
# http://localhost:3000
npm run check
npm test
npm run build
```

`npm run build` copies the public assets into `dist/`. All asset URLs are relative, so both the Pages project path and the custom domain work.

## Calculation

- Mifflin–St Jeor resting energy estimate using metric values internally.
- Activity multipliers: 1.2, 1.375, 1.55, 1.725, and 1.9.
- Goals: maintenance, a 15% deficit, or a 10% surplus.
- General minimum estimates: 1,200 kcal for women and 1,500 kcal for men; the interface explains when applied.
- Protein: 1.6 g/kg, capped at 35% of calories. Fat: 25% of calories. Carbs: remaining energy. Rounded targets can differ by up to 2 kcal.
- Intended for adults 18–100. Height range: 100–250 cm; weight range: 30–300 kg. Not individualized medical advice.

## Deploy

The GitHub Actions workflow tests pull requests and builds/deploys `main` to GitHub Pages. Configure the repository's Pages build type as `workflow`. The custom domain is `macros.junyahonda.com`, with a DNS CNAME from `macros` to `junyahonda.github.io`. Enable HTTPS after GitHub issues the certificate.

The daily log accepts nutrition values from food labels or recipes. It does not perform food lookups and does not sync across devices. Dates use the local calendar, not UTC. Targets apply across the log, including previously logged days.

## On your phone

Decimal fields accept a dot or comma. Switching measurement units keeps full-precision values until you edit a field. The color theme follows your device, and controls have at least 48px touch targets.

After the first successful online visit, a service worker caches the app so it can reopen offline, including the saved profile and log. Chrome's Install app / Add to home screen can launch it as a standalone app. First-time loading and receiving updates require an internet connection. When changing cached assets, increment the cache version in `sw.js`.
