# CivicLens AI (`com.civiclens.ai`)

A civic accountability platform built with **React + TypeScript + Tailwind CSS + Capacitor (Android)** and an **Express + SQLite** backend.

## Download Latest Android APK
Every push to `main` automatically compiles and publishes the latest Android APK via GitHub Actions:
- **Latest Release:** [Releases → `latest-apk`](https://github.com/bharatvoiceofficial1-cmd/civic-lens/releases/tag/latest-apk)
- **PR / Branch Builds:** Available under the **Actions** tab as the `CivicLens-AI-debug-apk` artifact.

## Local Development

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure & Start Backend
```bash
cp server/.env.example server/.env
# Add your GEMINI_API_KEY inside server/.env
npm run server
```
The backend runs on `http://localhost:4000`. See [server/README.md](server/README.md) for API endpoints and database schema.

### 3. Start Frontend
```bash
npm run dev
```

### 4. Build Android APK Locally
```bash
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
```
