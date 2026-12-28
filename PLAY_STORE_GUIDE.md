# Publish Daybook on Android (Free APK or Google Play Store)

Everything on the web side is already prepared and live at:
- **App URL:** `https://abddeveloper-hub.github.io/finance-site/`
- **Privacy Policy URL:** `https://abddeveloper-hub.github.io/finance-site/privacy.html`
- **Manifest:** `https://abddeveloper-hub.github.io/finance-site/manifest.json`
- **Digital Asset Links:** `https://abddeveloper-hub.github.io/finance-site/.well-known/assetlinks.json`

## Free Options (No \$25 Play Store Fee)

### Option A — Instant Install on Android & iPhone (Easiest, Zero Warnings)
Share `https://abddeveloper-hub.github.io/finance-site/`. Anyone can tap **Install app** (Chrome) or **Share → Add to Home Screen** (Safari). It runs full-screen, works offline, and updates automatically whenever you push to GitHub.

### Option B — Free Shareable `.apk` via GitHub Releases or itch.io
1. Open [https://www.pwabuilder.com](https://www.pwabuilder.com) and paste `https://abddeveloper-hub.github.io/finance-site/`.
2. Click **Package for Stores → Android → Generate Package** (choose APK or download the zip containing the `.apk`).
3. Upload the `.apk` to:
   - **GitHub Releases** (`github.com/abddeveloper-hub/finance-site/releases → Draft a new release`) for a free permanent download link, **or**
   - **itch.io** (free account, clean public app page).
   *(Android shows a one-time "Install unknown apps" prompt for sideloaded APKs, which is normal.)*

### Option C — Free App Stores (\$0 Developer Account)
- **Samsung Galaxy Store** — free developer account.
- **Amazon Appstore** — free developer account.
- **Uptodown** / **APKPure** — free to submit a signed `.apk`.

---

## Google Play Store (\$25 One-Time Fee)

## Step 1: Create your Android Package (.aab) with PWABuilder (Free, No Coding)
1. Open [https://www.pwabuilder.com](https://www.pwabuilder.com).
2. Paste `https://abddeveloper-hub.github.io/finance-site/` and click **Start**.
3. Confirm the checklist shows green for **Manifest**, **Service Worker**, and **Icons**.
4. Click **Package for Stores → Android → Generate Package**.
5. Keep these settings:
   - **Package ID:** `io.github.abddeveloper_hub.daybook`
   - **App name:** `Daybook`
   - **Launcher name:** `Daybook`
   - **Signing key:** *Create new* (save the `.keystore` file and passwords safely!).
6. Download the `.zip` — it contains:
   - Your **`.aab`** file (upload this to Google Play Console)
   - Your **SHA-256 fingerprint** (inside `assetlinks.json` / Play App Signing)

## Step 2: Remove the Browser Bar (Full-Screen App)
1. Open `.well-known/assetlinks.json` in this repo.
2. Replace `REPLACE_WITH_PLAY_CONSOLE_SHA256_FINGERPRINT` with the **SHA-256 certificate fingerprint** from **Google Play Console → Setup → App integrity → App signing** (not just your upload key).
3. Commit and push to GitHub. GitHub Pages serves `.well-known/assetlinks.json` directly because `.nojekyll` is already included.

## Step 3: Upload to Google Play Console
1. Sign up for a **Google Play Developer account** (\$25 one-time fee).
2. Click **Create app** → Name: `Daybook` → **App** → **Free**.
3. Fill out the store listing using:
   - **App icon:** `icon-512.png`
   - **Screenshots:** `screenshot-mobile.png` and `screenshot-desktop.png` (or capture fresh phone screenshots!)
   - **Privacy Policy URL:** `https://abddeveloper-hub.github.io/finance-site/privacy.html`
   - **Category:** Finance
4. In **Data safety**, declare that Daybook **collects no data** and **shares no data**.
5. In **Production → Create new release**, upload the `.aab` file and submit for review.

## Optional: Use a Custom Contact Email
Update the contact email in `privacy.html` anytime if you prefer a different support address.
