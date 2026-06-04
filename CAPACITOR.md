# Capacitor Setup & Native Configuration

This project is wrapped in Capacitor for Android and iOS support.

## Build Workflow

To build the web application and sync it to the native platforms:

```bash
npm run cap:build
npm run cap:sync
```

**Note:** `npm run cap:build` includes a step to restore `index.html` in the Cloudflare build output directory, as Capacitor requires an `index.html` file which `@sveltejs/adapter-cloudflare` does not generate by default.

## Native Share Target Configuration

### Android

1.  **Intent Filters:** Added to `AndroidManifest.xml` for `SEND` actions (image/* and application/pdf).
2.  **Shortcuts:** `android/app/src/main/res/xml/share_targets.xml` defines the share targets.
3.  **MainActivity.java:** Overrides `onNewIntent` to ensure the share intent is processed when the app is already running in the background.

### iOS

iOS Share Target support requires a **Share Extension** target to be added manually in Xcode:

1.  Open the project in Xcode: `npx cap open ios`.
2.  Add a new target: **File > New > Target... > Share Extension**.
3.  Name it `ShareExtension`.
4.  Configure the `Info.plist` of the `ShareExtension` to accept images and PDFs.
5.  In the `ShareViewController.swift`, you must use a shared App Group to pass the file to the main app, or use a custom URL scheme to trigger the main app.
6.  The `@capgo/capacitor-share-target` plugin provides the underlying native bridge, but the extension UI and logic must be handled in the native iOS project.

## OCR Implementation

OCR is performed on-device using Google ML Kit. It is currently optimized for Indian payment formats (GPay, PhonePe, etc.).

-   **Supported Formats:** Images (JPEG, PNG).
-   **PDFs:** Share target accepts PDFs but they bypass OCR and redirect to manual entry.
-   **Cleanup:** Processed images are deleted from the local filesystem immediately after text extraction for security and storage efficiency.
