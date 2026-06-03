# Capacitor & Native Integration

This project uses Capacitor to wrap the SvelteKit PWA into native Android and iOS applications.

## Prerequisites

- Node.js & npm
- Android Studio (for Android)
- Xcode (for iOS)

## Build & Sync Workflow

To build the web application and sync it to native platforms, use the following commands:

```bash
# Generate Cloudflare types and build the web app
npm run cap:sync
```

This script:
1. Runs `npm run build` to generate the SvelteKit output.
2. Ensures a placeholder `index.html` exists in `.svelte-kit/cloudflare` (required by Capacitor).
3. Executes `npx cap sync` to copy assets and update native projects.

## Native Configurations

### Android

The following configurations are already applied in the `android/` directory:
- **Share Target Support**: Configured via `intent-filter` in `AndroidManifest.xml` and `res/xml/share_targets.xml`.
- **Deep Linking**: `MainActivity.java` overrides `onNewIntent` to ensure the webview receives shared data while the app is running.
- **Permissions**: Added `CAMERA`, `READ_EXTERNAL_STORAGE`, and `WRITE_EXTERNAL_STORAGE`.

### iOS

The following configurations are applied:
- **Permissions**: `Info.plist` includes usage descriptions for Camera and Photo Library.

#### Manual Step: iOS Share Extension
To fully support sharing from other apps on iOS, you must manually add a **Share Extension** target in Xcode:

1. Open the project in Xcode: `npx cap open ios`.
2. Select the "App" project in the project navigator.
3. Click the **+** button at the bottom of the "Targets" list.
4. Search for "Share Extension", select it, and name it (e.g., `ShareExtension`).
5. Configure the Share Extension to communicate with the main app (e.g., using App Groups or a custom URL scheme).
6. Note: The `@capgo/capacitor-share-target` plugin handles the web-side listener, but the native iOS extension requires this manual Xcode setup.

## OCR Implementation

On-device OCR is powered by `@pantrist/capacitor-plugin-ml-kit-text-recognition`.
- **Privacy**: All processing happens on-device.
- **Cleanup**: Temporary files used for OCR are deleted immediately after processing in `src/lib/ocr.ts`.
- **Formats**: Optimized for Indian payment receipts (UPI, Banks) using custom regex and heuristics.
