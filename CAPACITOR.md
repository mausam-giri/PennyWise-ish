# Capacitor Configuration & Native Setup

This document outlines the manual steps and configurations required for the native Android and iOS apps.

## Shared Dependencies
- `@capacitor/camera`: For receipt capture.
- `@capacitor/filesystem`: For local receipt storage and OCR processing.
- `@capgo/capacitor-share-target`: For receiving shared images/PDFs from other apps.
- `@pantrist/capacitor-plugin-ml-kit-text-recognition`: For on-device OCR.

## Android Setup
- **Intent Filters**: Added to `AndroidManifest.xml` to handle `SEND` actions for `image/*` and `application/pdf`.
- **Shortcuts**: Configured in `res/xml/share_targets.xml`.
- **MainActivity**: Overridden `onNewIntent` to call `setIntent(intent)` for proper share event delivery.
- **Permissions**: Added `INTERNET`, `CAMERA`, `READ_EXTERNAL_STORAGE`, and `WRITE_EXTERNAL_STORAGE`.

## iOS Setup
- **Permissions**: Added `NSCameraUsageDescription`, `NSPhotoLibraryUsageDescription`, and `NSPhotoLibraryAddUsageDescription` to `Info.plist`.
- **Share Extension (Manual Steps)**:
    1. Open `ios/App/App.xcworkspace` in Xcode.
    2. Add a new "Share Extension" target to your project.
    3. In the Share Extension's `Info.plist`, configure `NSExtensionActivationRule` to support images and PDFs.
    4. Ensure both the main App and the Share Extension share the same **App Group**.
    5. In `capacitor.config.ts`, add the `appGroupId` under `plugins.CapacitorShareTarget.ios`.

## OCR Implementation
OCR is performed on-device using Google ML Kit.
- Logic is located in `src/lib/ocr.ts`.
- Optimized for Indian payment receipts (GPay, PhonePe, Paytm, etc.).
- Automatically cleans up temporary files after processing.

## Share Target Flow
1. User shares an image/PDF from another app.
2. `useShareTarget` hook (initialized in `+layout.svelte`) receives the `shareReceived` event.
3. For images: `processReceipt` extracts amount, title, and date.
4. For PDFs: Redirects to manual entry.
5. App redirects to `/expenses/new` with pre-filled query parameters.
