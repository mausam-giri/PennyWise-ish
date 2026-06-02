# Capacitor Native Configuration

This project uses Capacitor for native Android and iOS support. Some features require manual native configuration.

## Native Share Target

We use `@capgo/capacitor-share-target` for receiving shared images.

### Android (Automated)
The `AndroidManifest.xml`, `MainActivity.java`, and `share_targets.xml` have been configured automatically.

### iOS (Manual Action Required)
iOS requires a Share Extension target to be added manually in Xcode:

1. Open `ios/App/App.xcworkspace` in Xcode.
2. Go to **File > New > Target**.
3. Select **Share Extension** and name it `ShareExtension`.
4. In the `ShareViewController.swift` of the new target, you must import `CapacitorShareTarget` and follow the setup guide at: [https://github.com/Capgo/capacitor-share-target#ios-setup](https://github.com/Capgo/capacitor-share-target#ios-setup)
5. Ensure the Share Extension has the same **App Group** as the main app to share data.

## OCR (On-device)
We use `@pantrist/capacitor-plugin-ml-kit-text-recognition` for on-device OCR.
- **Android**: Requires no extra configuration (permissions handled).
- **iOS**: Permissions for Camera and Photo Library have been added to `Info.plist`.
