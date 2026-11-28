# anti-testportal

A Safari web extension for iOS and iPadOS that adds a dark mode and disables the
browser-side proctoring checks on [Testportal](https://www.testportal.net) exam pages.

> [!WARNING]
> Turning off exam monitoring will, in most schools and companies, break the rules you
> agreed to when you opened the test. This repo is published for research into how
> browser-side proctoring works. Use it on your own tests, or don't use it.

## Features

Each is a separate toggle in the extension popup; all are off until you turn them on.

| Toggle | What it does |
| --- | --- |
| **Tryb nocny** (night mode) | Inverts the page with a CSS filter and re-inverts images, video, canvas and iframes so media still looks right. |
| **Bypass stealth** | Makes `document.hasFocus()` always return `true`, stops Testportal's `blurSpy`, and replaces `logToServer` with a no-op, so tab switches and lost focus are neither detected nor reported. |
| **Dodatkowy czas** (extra time) | Keeps pushing `window.startTime` forward and neutralises `onCountdownFinished`, so the exam countdown never runs out. |

The popup also has a reset button that clears all three.

## Screenshots

| Popup (light) | Popup (dark) |
| --- | --- |
| ![Extension popup, light appearance](docs/screenshots/popup-light.jpg) | ![Extension popup, dark appearance](docs/screenshots/popup-dark.jpg) |

![Anti-Testportal in the Safari extensions menu](docs/screenshots/safari-toolbar.png)

## Requirements

- Xcode 27 or newer (the project uses the JSON `.xcproj` format)
- iOS / iPadOS 17.0 or newer on the device
- An Apple developer account for signing (the project is set to automatic signing;
  replace `DEVELOPMENT_TEAM` and the `com.fivlas.*` bundle IDs with your own)

## Build and install

1. Open `anti-testportal.xcodeproj` in Xcode.
2. Select the **anti-testportal** scheme and your device, then run. The container app
   is just a stub that tells you where the toggle lives.
3. On the device: **Settings → Apps → Safari → Extensions → Anti-Testportal**, turn it
   on and give it permission for `testportal.net`, `testportal.com` and `testportal.pl`.
4. Open a Testportal page, tap the extension in the Safari address bar, and set the
   toggles you want.

Settings are stored with `storage.local` and applied live — toggling in the popup takes
effect on the open page without a reload.

## How it works

`bypass.js` and `content.js` run at `document_start` in all frames on the three
Testportal domains.

- `content.js` is the content script. It reads the saved settings, injects the night-mode
  stylesheet, and — if either bypass is enabled — serialises the patch function from
  `bypass.js` into a `<script>` tag so it runs in the **page's own** JavaScript world,
  where Testportal's globals live. A content script can't reach them otherwise.
- `bypass.js` holds `injectedMain`, the code that does the actual patching. It re-applies
  the patches on a 1.5 s interval, because the page reinstalls its own handlers.
- Later toggle changes are passed to the injected code over `window.postMessage` with a
  per-page random token, so the script is only injected once.
- `popup.js` just reads and writes the `antiTestportal` key in `storage.local`.

The extension requests only the `storage` permission; there is no background script and
nothing is sent anywhere.

## Layout

```
anti-testportal/                   Container app (stub UIKit app with a WKWebView)
anti-testportal Extension/
  SafariWebExtensionHandler.swift  Native message handler (echo stub, unused)
  Resources/
    manifest.json                  MV3 manifest
    bypass.js                      The page-world patches
    content.js                     Content script: CSS, injection, settings sync
    popup.html / .css / .js        Toggle UI
    _locales/en, _locales/pl       Extension name and description
```

The popup UI text is Polish only; `_locales` covers just the name and description shown
in Safari's extension list.

## License

MIT
