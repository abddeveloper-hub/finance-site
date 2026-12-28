# Daybook — Simple Daily Finance Log

A calm, pure-white finance app for everyday logs, **Cash in hand vs. UPI / Bank** tracking, visual charts, goals, and offline use.

- **Live App:** https://abddeveloper-hub.github.io/finance-site/
- **Privacy Policy:** https://abddeveloper-hub.github.io/finance-site/privacy.html

<p align="center">
  <img src="./screenshot-desktop.png" alt="Daybook desktop view" width="68%" />
  <img src="./screenshot-mobile.png" alt="Daybook mobile view" width="24%" />
</p>

## Features
- **Simple Daily Log:** Fast **Spent / Received** entries with notes, categories, `Today` / `Yesterday` shortcuts, and one-tap **Quick templates**.
- **Cash in hand vs. UPI / Bank:** **Balance** breaks down your exact wallet split (`Cash in hand`, `UPI / Bank`, `Card / Other`), with **Set starting** for money already in your wallet or bank.
- **Visual Diagrams (`Summary`):**
  - Money in vs. money out comparison bars
  - Interactive Expense & Income category **donut charts**
  - Daily / Monthly bar chart (**Spent** & **Cash flow** modes)
  - **Weekday spending** chart & **Balance growth** line chart
  - **No-spend day calendar heatmap**
  - Payment method split & **Monthly history** mini-bars
  - One-tap **Share image (PNG)** and **Print / PDF** report
- **Plans Tab:** Recurring bills & salary, per-category monthly spending limits, savings goals, and lent/borrowed tracker.
- **History (`Footer` & mobile bottom bar):** Searchable **All logs** view plus a timestamped **Activity log** with **Restore** for deleted entries.
- **Privacy & Themes:** Eye-icon blur mode and 4 subtle accent colors (**Ink**, **Blue**, **Emerald**, **Slate**) — always keeping the pure white background.
- **Offline-First & Backups:** Works with zero internet (`localStorage` + `IndexedDB` safety mirror + Service Worker cache), **CSV Export / Import**, **JSON Backup / Restore**, and a 30-day backup reminder.
- **Optional Firebase Cloud Sync:** Sign in under **Settings → Account & cloud sync** to sync privately across phone and laptop.

## Install Free on Your Phone (Recommended — No Store Fee)
1. Open https://abddeveloper-hub.github.io/finance-site/ on Android (Chrome) or iPhone (Safari).
2. Tap **Install app** (or **Share → Add to Home Screen** on iPhone).
3. Daybook installs with an app icon, runs full-screen, works offline, and updates automatically.

## Share a Free `.apk` File (Without Google Play's \$25 Fee)
1. Open [PWABuilder](https://www.pwabuilder.com), paste `https://abddeveloper-hub.github.io/finance-site/`, and generate an Android package (free).
2. Download the `.apk` file and upload it to:
   - **GitHub Releases** (inside this repo → **Releases → Create a new release**) for a direct, free download link.
   - Or free stores like **itch.io**, **Samsung Galaxy Store**, or **Amazon Appstore**.
3. See [PLAY_STORE_GUIDE.md](./PLAY_STORE_GUIDE.md) for the full store & free APK guide.

## Run Locally / Offline on PC
Double-click `index.html` (keep all files in the same folder) — no installs, build tools, or internet required.

## Optional Firebase Setup
To enable multi-device cloud sync on your own Firebase project:
1. Enable **Authentication → Email/Password** in Firebase Console.
2. Create a **Firestore Database** and paste the rules from [firestore.rules](./firestore.rules).
3. Add your domain (e.g., `abddeveloper-hub.github.io`) under **Authentication → Settings → Authorized domains**.
