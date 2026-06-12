# Capacitor Configuration & Manual Native Steps

## iOS Share Extension Setup

To enable native share-target support on iOS, you must manually add a Share Extension target in Xcode:

1.  Open the iOS project: `npx cap open ios`
2.  File ➜ New ➜ Target ➜ **Share Extension**
3.  Name it `ShareExtension`, ensure the language is **Swift**.
4.  Activate the scheme when prompted.
5.  In the main app target and the new ShareExtension target, go to **Signing & Capabilities**.
6.  Add **App Groups** to both targets.
7.  Create a new app group (e.g., `group.com.example.expensetracker`).
8.  Update `capacitor.config.ts` with the `appGroupId`:
    ```typescript
    plugins: {
      CapacitorShareTarget: {
        appGroupId: 'group.com.example.expensetracker',
      },
    }
    ```
9.  In `ShareViewController.swift` of the extension, follow the `@capgo/capacitor-share-target` documentation to pass data to the main app.

## Android Share Target Setup

Android configuration is already handled via `AndroidManifest.xml`, `MainActivity.java`, and `share_targets.xml`.

## OCR Setup

On-device OCR uses Google ML Kit via `@pantrist/capacitor-plugin-ml-kit-text-recognition`. No additional cloud configuration is required.
