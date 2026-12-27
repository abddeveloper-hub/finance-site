# Publish Daybook on Google Play Store

Everything on the web side is already prepared and live at:
- **App URL:** `https://abddeveloper-hub.github.io/finance-site/`
- **Privacy Policy URL:** `https://abddeveloper-hub.github.io/finance-site/privacy.html`
- **Manifest:** `https://abddeveloper-hub.github.io/finance-site/manifest.json`
- **Digital Asset Links:** `https://abddeveloper-hub.github.io/finance-site/.well-known/assetlinks.json`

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
