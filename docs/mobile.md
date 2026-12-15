# Mobile: PWA, devices, Capacitor, store release

The same `dist/` runs in three places: a browser tab, an installed PWA, and the Capacitor shell for iOS and Android. Platform services (storage, haptics, lifecycle, orientation, store) sit behind `src/platform/platform.ts`.

- **Web/PWA:** `createWebPlatform()` uses localStorage, `navigator.vibrate`, `visibilitychange`/`pagehide`, and the Screen Orientation API.
- **Native:** `createCapacitorPlatform()` in `src/platform/capacitor/` uses Preferences, Haptics, `App.pause`/`resume`, ScreenOrientation and SystemBars.
- **Selection:** `main.ts` awaits `selectPlatform()` (`src/platform/select.ts`) before anything subscribes to the platform. It checks `window.Capacitor?.isNativePlatform()`, which the native shell injects before any page script runs, and only then `import()`s the Capacitor code. The web entry chunk never contains Capacitor; it lives in lazy chunks that are not precached.

**The game's identity lives in one place:** `game.config.json` (slug, name, bundle id, publisher, site, theme color). `src/config.ts` and `tools/release/config.mjs` read it. `package.json`, `capacitor.config.ts`, `index.html` and `public/manifest.webmanifest` repeat the values because their loaders can't import it; `tests/pwa.test.ts` fails if they drift.

## Testing on a phone over the LAN (fastest loop)

```sh
npm run dev            # vite --host: prints a http://192.168.x.y:5173 "Network" URL
```

1. Open the Network URL on the phone (same Wi-Fi). All dev flags work: `?mute`, `?debug`, `?god`, `?t=90`, `?sandbox`.
2. Debugging:
   - **iOS:** Settings → Safari → Advanced → Web Inspector, then on the Mac use Safari → Develop → *your iPhone*.
   - **Android:** enable USB debugging and open `chrome://inspect` on the desktop. This also gives you DevTools' Performance panel *on the real device*.
3. The dev server has no service worker (on purpose: HMR). To test the PWA, use a production build:

```sh
npm run build && npm run preview   # vite preview --host, port 4173
```

**Gotcha:** service workers and "Add to Home Screen" need a secure context. `localhost` counts; `http://192.168.x.y` does **not**. For a real install test on a phone, use one of:
- an HTTPS tunnel (`npx cloudflared tunnel --url http://localhost:4173`), or
- any static host (`dist/` is fully relative, `base: './'`, so it works from a sub-path such as GitHub Pages).
- **Android only:** USB port-forwarding in `chrome://inspect` → Port forwarding `4173 → localhost:4173`, then open `http://localhost:4173` on the phone.

## PWA

- **Manifest:** `public/manifest.webmanifest`. Display is `fullscreen` (falling back to `standalone`), orientation `portrait`, and the background and theme colors are `themeColor`.
- **iOS meta** in `index.html`: `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style=black-translucent`, an opaque 180 px `apple-touch-icon`, `viewport-fit=cover` with zoom disabled. The game sits inside `env(safe-area-inset-*)` (`engine/display.ts` measures them with a probe element and letterboxes inside them).
- **Icons are rendered from the game's sprites in code** (`tools/pwa/icons.ts`, the PNG encoder in `tools/pwa/png.ts`). No image files are committed. Web set: 192 and 512 "any", 512 maskable (art inside the 80% safe zone), the 180 apple-touch-icon and a 32 px favicon. The dev server serves them from memory, and the build emits them. The scene is the wheel's rim as a gold band with a tick at each quarter and Vesper (`vesper_calm`, at two art pixels a pixel) looking out of it; the gallery's "App icon" section shows every size.
- **Service worker:** hand-written, about 50 lines (`tools/pwa/sw.js`); the build plugin (`tools/pwa/plugin.ts`) prepends the precache list.
  - **Precache list:** the `main` entry chunk, its static imports and CSS, the chunks it loads on demand (the city table), `index.html`, the manifest, the icons, `privacy.html` and `licenses.txt`. The dev tool pages and the lazy Capacitor chunks are left out (`isNativeOnly` in the plugin decides which lazy chunks are the native shell's).
  - **Versioning:** the cache name is a hash of the file list, the unhashed files' contents and the worker source. A new deploy installs a new worker, which calls `skipWaiting` and `clients.claim`, then deletes the old caches. The *next* launch runs the new version.
  - **Navigations** to the app with any query string (`?seed=…`) are served from the cached `index.html`; a navigation to another precached page (`privacy.html`) is served that page.
  - **Offline check:** `node tools/pwa/offline-check.mjs [--shots dir]` after a build serves `dist/` under `/<slug>/` (`PORT`, default 5135) and checks in headless Chromium that it loads from the sub-path, that nothing is requested outside it, and that with the network off it reloads, opens the privacy page and takes a new player through the birth form with a city from the table.
  - Lookups use `ignoreVary`: module scripts are CORS requests carrying an `Origin` header, so a server that sends `Vary: Origin` would otherwise never match and the game would boot to a black screen offline.
  - Registration is skipped in dev and inside the native shell (`registerServiceWorker()` in `select.ts`).

### Save durability on the web
The browser build keeps the save in `localStorage` (`sensible-stars.save`, JSON, versioned by `SAVE_VERSION` in `src/meta/schema.ts`). It survives reloads, new tabs and new deploys. Things that can still lose it:
- **Safari / iOS (ITP):** script-writable storage is deleted after **7 days of Safari use without a visit** to the site. **Home-screen installs are exempt.** Tell iPhone players to install it.
- **Eviction under storage pressure** (all browsers). At boot the web build calls `navigator.storage.persist()` (`src/platform/web/persist.ts`, guarded, failures ignored).
- **Clearing site data / private windows.** Private windows fall back to an in-memory save for the session.

If the game has progress worth protecting on the web, port the export/import code screen: `../captain-blastroid/src/meta/transfer.ts` and `../captain-blastroid/src/ui/saveTransfer.ts`.

### Install
- **iOS Safari:** Share → Add to Home Screen. It launches without browser chrome.
- **Android Chrome:** ⋮ → Install app (or the install prompt). It launches fullscreen in portrait.

## Capacitor (iOS + Android)

`capacitor.config.ts`: `appId` (**permanent once a build is uploaded to a store**), `appName`, `webDir: dist`, SystemBars `hidden: true` with `insetsHandling: 'css'`, iOS `contentInset: 'never'`.

`includePlugins` lists the plugins that go into the native projects. `@capgo/native-purchases` is installed but left out of that list: nothing is sold, so the app carries no StoreKit code (add it back on the day it sells something).

**`ios/` and `android/` are generated and committed** (stage 7, 2026-12-11). They were made like this:

```sh
npm run build
npx cap add ios && npx cap add android
CAP_ASSETS=1 npm run build              # re-renders every launcher icon + splash PNG in place
npx cap sync
```

**What the iOS project is set to** (`ios/App/App/Info.plist`, `ios/App/App.xcodeproj/project.pbxproj`): bundle id `com.comedy302.sensiblestars`, display name "Sensible Stars", version 1.0.0 (`MARKETING_VERSION`, kept equal to `package.json` by `tests/pwa.test.ts`), build 1, iOS 15.0 or later, universal (`TARGETED_DEVICE_FAMILY = "1,2"`), portrait only on iPhone, all four orientations on iPad and no `UIRequiresFullScreen`, `UIStatusBarHidden`, `ITSAppUsesNonExemptEncryption` false, `LSApplicationCategoryType` `public.app-category.lifestyle`, and no usage-description keys (the four plugins need none). `ios/App/App/PrivacyInfo.xcprivacy` (added by hand to the project's resources) declares no tracking, no collected data, and the one required-reason API the app uses: UserDefaults, reason `CA92.1`, through Preferences. No Apple team id is in the project: `tools/release/ios.sh` passes it at export from `.env.local`. `ios/.gitignore` keeps build output (`App/build`, `DerivedData`, the copied `App/App/public`, the generated `capacitor.config.json`) out of git.

**What the Android project is set to** (`android/app/build.gradle`, `android/variables.gradle`, `android/app/src/main/AndroidManifest.xml`): application id and namespace `com.comedy302.sensiblestars`, app name "Sensible Stars", `versionName` 1.0.0 (kept equal to `package.json` by `tests/pwa.test.ts`), `versionCode` 1, `minSdk` 24 (Android 7.0), `compileSdk` and `targetSdk` 36. Play has required API 36 of new apps and updates since 2026-08-31, and `platforms;android-36` and `build-tools;36.0.0` are what this Mac's SDK has (it also has `android-37.0`, which nothing uses yet).

- **Orientation.** `android:screenOrientation="portrait"` on the activity, as in Book Smart Blackjack. With `targetSdk` 36, Android 16 and later ignore that lock on screens 600dp wide and larger, so tablets and foldables there rotate and resize the app and it letterboxes, as on iPad; older tablets stay in portrait. `NativeOrientation` skips its own lock on tablet-sized screens for the same reason. The Play Console may warn about the lock on large screens: a warning, not a blocker.
- **Permissions in the merged manifest: three.** `INTERNET` (Capacitor's web view loads the bundled files from `https://localhost`; no remote host is contacted), `VIBRATE` (`@capacitor/haptics`), and `com.comedy302.sensiblestars.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION` (AndroidX core declares it for the app's own broadcasts; signature level, not user-facing). No billing permission, no advertising id, nothing else. Check after a build: `grep uses-permission android/app/build/intermediates/merged_manifests/release/processReleaseManifest/AndroidManifest.xml`.
- **No purchases plugin.** `includePlugins` keeps `@capgo/native-purchases` out: `android/app/capacitor.build.gradle` lists four plugin projects, and no dex in the bundle mentions `billingclient`.
- **No cloud backup.** `android:allowBackup="false"` and `res/xml/data_extraction_rules.xml` (Android 12+) keep the save and the journal out of Google's backup, because the privacy policy says they are copied to no server. A direct phone-to-phone transfer at set-up still carries them. This differs from the sibling apps, which leave backup on; it is one attribute to change back if the owner would rather a new phone restored the journal from Google's backup, and the privacy page would then have to say so.
- **The window is the sky colour** (`android:windowBackground` in `styles.xml`, `res/values/colors.xml`). On a system web view older than 140 Capacitor insets the web view below the camera cutout, and the strip above it showed the theme's white.
- **`ShareFilePlugin.java`** (Journal EXPORT, below) is registered in `MainActivity`, which also keeps Android Autofill off the web view. `res/xml/file_paths.xml` hands out one folder, `cache/share`.
- **Release signing** reads `RELEASE_*` from `android/local.properties` or the environment; without them the release build is unsigned, so another machine still builds.
- `android/.gitignore` keeps `local.properties`, build output, `*.jks`/`*.keystore`, the copied `app/src/main/assets/public` and the generated config files out of git.

Then make both portrait-only on phones:
- **iOS** (`ios/App/App/Info.plist`): `UISupportedInterfaceOrientations` portrait only, `UIStatusBarHidden`. For a universal app, leave `UISupportedInterfaceOrientations~ipad` with all four and do not set `UIRequiresFullScreen`: iPad rotates freely and the game letterboxes (App Review asks for it). Set the display name, version and build number.
- **Android** (`AndroidManifest.xml`): `android:screenOrientation="portrait"` on the activity. Set `versionCode` / `versionName` in `android/app/build.gradle`, and add the release `signingConfig` reading `RELEASE_*` from `android/local.properties` (see "Store release").

iOS uses Swift Package Manager (Capacitor 8 default; no CocoaPods needed). `CAP_ASSETS=1` rewrites the PNGs `cap add` created at their existing sizes (iOS AppIcon and splash imageset; Android mipmaps, adaptive foreground and `drawable*/splash.png`); the output is deterministic, so re-running it doesn't churn git.

### Everyday workflow
```sh
npm run build && npx cap sync          # copy dist/ + plugin config into both projects
npx cap run ios                         # pick a simulator/device
npx cap run android                     # pick an emulator/device
npx cap open ios | android              # open Xcode / Android Studio
```

### Native platform behaviour (`src/platform/capacitor/`)
| Service | Implementation |
|---|---|
| Storage | `@capacitor/preferences` (UserDefaults / SharedPreferences), because iOS can evict WKWebView localStorage. On first native launch, every `sensible-stars.*` localStorage key is copied in once. Values already in Preferences win, and the marker key `sensible-stars.migratedFromLocalStorage` records that it ran. |
| Haptics | `@capacitor/haptics` `impact({style: LIGHT/MEDIUM/HEAVY})`, rejections swallowed. Callers still check `settings.haptics`. |
| Lifecycle | `App` `pause`/`resume`. `pause` opens the pause menu in a run (`main.ts` → `GameScene.pauseNow`), pauses the loop, and flushes the save. `resume` resumes the loop without catch-up, and the pause menu stays up. |
| Orientation | `@capacitor/screen-orientation` `lock({orientation:'portrait'})`, with the native manifests as the real guarantee. |
| System bars | `SystemBars` (core in Capacitor 8) hidden at launch by config and again on every resume. |
| Android back | `App` `backButton` is mapped to a synthetic Esc: it pauses in a run and goes back in menus, instead of closing the app. |
| Store | `@capgo/native-purchases` behind `Platform.store` (`src/platform/capacitor/store.ts`): products, purchase, restore. Null on the web; `src/platform/web/devStore.ts` is a fake for dev. Nothing calls it, and the plugin's native half is not in the iOS project (`includePlugins`), so a call would reject (see "In-app purchases"). |
| Links out | `openExternal()` (`src/platform/web/external.ts`) calls `window.open(url, '_blank')`. In the shell Capacitor answers that by handing the URL to the system (`UIApplication.open` on iOS, an `ACTION_VIEW` intent on Android), so About → PRIVACY POLICY opens the browser and the web view stays where it was. |
| Journal EXPORT | `shareTextFile()` (same file). **iOS:** `navigator.share({ files })` with the pages as `sensible-stars-journal.txt`, which opens the share sheet (Save to Files, AirDrop, Mail); no plugin; closing the sheet says nothing. **Android:** the system web view has no `navigator.share` at all, so the function falls back to the shell's own `ShareFile` plugin (`android/app/src/main/java/com/comedy302/sensiblestars/ShareFilePlugin.java`, about 40 lines, no new dependency): it writes the text to `cache/share/` and opens the share sheet on it through the app's FileProvider. Android does not report whether the sheet was used, so the app says "That copy of your pages is yours to keep." either way. A device that can do neither gets one line saying so. The web build downloads the file instead. |

### Toolchain
| | Needs |
|---|---|
| Xcode | A current Xcode with an iOS simulator. Simulator build: `xcodebuild -project ios/App/App.xcodeproj -scheme App -sdk iphonesimulator -destination 'platform=iOS Simulator,name=<device>' -derivedDataPath ios/DerivedData build`. |
| Android SDK | Android Studio, or the command-line tools with `sdkmanager "platform-tools" "platforms;android-36" "build-tools;36.0.0"`. Set `ANDROID_HOME`, or put `sdk.dir=…` in `android/local.properties` (gitignored). |
| JDK | Capacitor 8 / AGP 8.13 need **JDK 21**, and Gradle 8.14 can't run on a JDK newer than 24 (Homebrew's `openjdk` is 27: "Unsupported class file major version 71"). `tools/release/android.sh` defaults to Homebrew's `openjdk@21` (`brew install openjdk@21`); set `JAVA_HOME` to override. |

**Android emulator.** `adb` and `emulator` are under the SDK (`/opt/homebrew/share/android-commandlinetools/platform-tools` and `/emulator`), not on PATH. The AVD `sensible_stars_api36` (in `~/.android/avd`, made with `avdmanager create avd -n sensible_stars_api36 -k "system-images;android-36;google_apis;arm64-v8a" -d pixel_7` from the image already installed) runs headless: `emulator -avd sensible_stars_api36 -no-window -no-audio -no-snapshot`, then `adb install -r android/app/build/outputs/apk/debug/app-debug.apk`, `adb shell am start -n com.comedy302.sensiblestars/.MainActivity`, `adb exec-out screencap -p > shot.png`, `adb shell input tap X Y`, and `adb emu kill` when done. A debug build's web view answers to Chrome DevTools (`adb forward tcp:9333 localabstract:webview_devtools_remote_<pid>`).

Record what was actually built and run, and on what, in this file as you go: "builds" and "ran on a device" are different claims.

**Built and run so far (2026-12-11, version 1.0.0, build 1; Xcode 26.6, iOS 26.5 simulators):**
- **Simulator build** (`xcodebuild … -sdk iphonesimulator`, Debug) installed and launched with `xcrun simctl` on the **iPhone 17 Pro Max** and **iPad Pro 13-inch (M5)** simulators. Both boot to Vesper's first page. On the iPhone the canvas sits inside the safe areas, clear of the Dynamic Island and the home indicator, with nothing cut off; on the iPad in portrait it is letterboxed with bars at the sides.
- **The first run, on the iPhone simulator.** `simctl` cannot tap, so the shell was pointed at the dev server for one run (`server.url` in the generated, untracked `capacitor.config.json`) and a throwaway page sent the taps as synthetic pointer events through the dev hooks: Vesper's pages, the birth form (the name and place fields with the iOS keyboard up, the city found in the bundled table), the cast, the big three, today's reading to the small thing. The save was written through Preferences (it is in the app container's UserDefaults plist).
- **A save survives a relaunch.** The ordinary build, with the bundled files, was then installed over that one and launched: it opened on the first run's tour card, where the walk had stopped, not on Vesper's first page.
- **No network.** The app process held no network sockets while running, and the bundled files have no call to a remote host.
- **Unsigned Release archive** (`CODE_SIGNING_ALLOWED=NO archive`, the first step of `tools/release/ios.sh`) succeeds: `ios/App/build/App.xcarchive`, 2.5 MB app, version 1.0.0 (1), no usage-description keys.
- **Store screenshots** taken from the dev server in headless Chromium (not from the simulator): 1290×2796 and 2064×2752.

**In the store consoles (2026-12-11, from a second Mac, with its own builds of 1.0.0 (1) made before these native projects were pulled):**
- **Play Console** (the 302 Comedy account): the app was created (App, Free). A signed `app-release.aab`, 1 (1.0.0), was published to the internal testing track, which has no testers. Saved: privacy policy URL, ads (none), sign-in (nothing restricted), advertising ID (no), government (no), financial features (none), health features (none). Drafts: Data safety (nothing collected or shared; it waits on the target audience) and the store listing (text, icon, feature graphic, six phone screenshots, attached out of order). Open: target age groups, the listing's AI asset declaration, the content rating questionnaire, trader status and Terms of Service, category and contact details. Nothing was sent for review.
- **That bundle was built from a different generation of `android/`** than the one in this repo (no `ShareFilePlugin`), so the internal testing build lacks Journal → EXPORT's share sheet. Upload a bundle built from this repo, with `versionCode` 2, before adding testers.
- **App Store Connect:** the bundle id is registered and the app record "Sensible Stars" exists (iOS, English (U.S.), SKU `sensiblestars`, full access).
- **TestFlight (2026-12-13):** `tools/release/ios.sh`, run on that Mac from this repo's `ios/` at `1ad6d79`, uploaded 1.0.0 (1); App Store Connect reports the build VALID. `asc-listing.mjs` set the subtitle, privacy URL, categories, version and copyright, description, keywords, promotional text, content rights, age rating answers and review notes (every step ok). `asc-screenshot-set.mjs` uploaded six iPhone (1290×2796) and six iPad (2064×2752) screenshots. Still to do by hand: App Privacy ("Data Not Collected"), pricing and availability, the review contact details, choosing the build for the version, export compliance if asked, then submit. The build has not been installed on a device from TestFlight.
- **Consoles (2026-12-13, later the same day):** *Play:* `versionCode` went to 2 and `tools/release/android.sh` built a bundle from this repo's `android/`, signed with the key Play holds; it is internal-testing release 2 (no testers yet). The listing draft now has this repo's short and full description, the current feature graphic, six phone, six 7-inch and six 10-inch screenshots, and every image labelled as AI-made. Saved, not sent for review: target age 18 and over only, Data safety (nothing collected or shared), category Lifestyle, tags Horoscope and Lifestyle (Play has no Astrology, Zodiac or Journal tag). Open: the content rating questionnaire, the store listing contact email and website, countries, and whatever Publishing overview still lists. *App Store Connect:* App Privacy answered "Data Not Collected" (saved, not published), price free in all 175 regions, build 1 chosen for version 1.0.0. Open: publish the privacy answer, app availability, the review contact details, then Add for Review.
- **Consoles (2026-12-13, with the owner's go-ahead for each):** *Play:* content rating questionnaire done (All Other App Types, every answer No: Everyone / all ages), store listing contact email and website published, and the listing moved from draft to ready for review. Every setup task on the dashboard is ticked; what is left is the production track: choose countries, create a production release from bundle 2, then send for review. *App Store Connect:* the privacy answer is published and availability is all 175 regions. What is left: the App Review contact details, then Add for Review.
- **Play sent for review (2026-12-13, on the owner's instruction):** production track set to every country and region Play lists, production release `2 (1.0.0)` created from bundle 2 with the listing's release notes (one warning: no deobfuscation file), and all 12 pending changes sent to Google for review. Managed publishing is off, so the app goes live when Google approves it. App Store Connect is not submitted: the review contact is saved (owner's name, phone and email), but Add for Review was refused until two China-mainland declarations under App Compliance are answered (Security Assessment, and AI Generated or Synthetic Content; each is a Yes/No question the owner has to answer).
- **App Store sent for review (2026-12-13, on the owner's instruction):** China mainland removed from availability (174 regions; the owner's call, since the app has no Chinese localization, and it avoids the two China-mainland compliance declarations), then iOS 1.0.0 (1) submitted. Status: Waiting for Review. The version is set to release automatically once approved.
- **Live on both stores (checked 2026-12-15):** Apple's "review complete, eligible for distribution" mail came on 2026-12-14 and the version released itself: the public lookup shows Sensible Stars 1.0.0, free, 4+, seller 302 Comedy LLC, at `https://apps.apple.com/us/app/sensible-stars/id6846256354`. The Play listing is public at `https://play.google.com/store/apps/details?id=com.comedy302.sensiblestars` (no approval mail from Google was found; the public page is the evidence). Neither console was opened for this check, and neither store build has been installed on a device.

**Android, built and run (2026-12-11, version 1.0.0, versionCode 1; JDK 21, AGP 8.13, SDK 36; emulator 37.2.12 with the `system-images;android-36;google_apis;arm64-v8a` image, Android 16, a Pixel 7 profile at 1080×2400, system web view 133):**
- **Builds.** `assembleDebug` → `app-debug.apk`. `tools/release/android.sh` → `android/app/build/outputs/bundle/release/app-release.aab`, 3.4 MB, signed with the upload key (`jarsigner -verify`: verified; signer `CN=302 Comedy LLC`, the SHA-256 under "Store release"). `bundletool` is not installed, so the bundle itself was not turned into APKs and installed: what ran in the emulator was the debug APK of the same sources.
- **Boots to Vesper's first page.** The canvas sits below the status bar and camera cutout strip and is drawn at four device px a pixel with black bars at the sides (1080 is not a whole multiple of 240); nothing is cut off. Android shows its own "Viewing full screen" hint once.
- **The first run, by `adb shell input tap`:** Vesper's two pages, the birth form (the name typed with the Android keyboard up, the layout moving above it; "Lis" in the place field finding Lisbon, PT in the bundled table; MY TOWN ISN'T HERE's latitude and longitude form on another pass), SAVE, the cast, the big three, today's reading to the end, tonight's page written in the journal with the keyboard up, the main menu, My Chart, People.
- **Back button.** In today's reading it went back a page; from the Journal it went to the main menu; with the keyboard up it closed the keyboard; on the main menu it does nothing. It never closed the app.
- **A save survives force-stop.** `am force-stop` and a relaunch came back to where the first run had stopped, and later to the main menu with the person and the journal page kept (`shared_prefs/CapacitorStorage.xml`).
- **About → PRIVACY POLICY** started an `ACTION_VIEW` intent for the policy URL and Chrome came to the front. **Journal → EXPORT** opened the system share sheet with "Sharing 1 file: sensible-stars-journal.txt"; the file in `cache/share/` held the page. No target app was chosen, so no other app has been seen to open the file.
- **No network**: see the section below. With airplane mode on, the app relaunched and My Chart and People worked.
- **Store screenshots and the feature graphic** are taken in headless Chromium from the dev server (not from the emulator): 1080×1920, 1440×2560 and 2160×3840.

**Not done, not verified:**
- **No real Android phone or tablet has run the app, and no tablet emulator.** Nothing has been uploaded to Play. The signed release bundle has not been installed anywhere (only the debug APK).
- Android audio and haptics were not checked (the emulator ran without audio).
- No real iPhone or iPad has run the app. No signed export, no upload, nothing in App Store Connect or TestFlight.
- **iPad landscape in the shell**: the simulator could not be rotated from the command line. The same layout at 1376×1032 in Chromium letterboxes with bars at the sides; that is a web check.
- **About → PRIVACY POLICY and Journal → EXPORT need a real tap** (iOS ignores `window.open` and `navigator.share` from a synthetic event), so neither was seen working in the shell. What was checked: `navigator.canShare` accepts a text file in the shell's web view on iOS 26.5; the link is the same code path as Book Smart Blackjack's, which went through review. **Tap both on a device or in the Simulator by hand before submitting.** EXPORT on iOS 15 was not tried at all.
- Audio, haptics and the pause on app switch: not checked on either platform.

### No network
The app's code makes no network request (`tests/pwa.test.ts`). On Android the system web view is a second actor, and it was checked separately on the emulator by watching the app's uid in `dumpsys netstats` and the wire with `tcpdump`:

- **What was found.** The first time a text field took focus, the web view sent one HTTPS request (about 7 kB each way) to `content-autofill.googleapis.com`. That is Chromium's autofill asking Google what kind of form it is looking at, so that Android Autofill can offer to fill it. It carries a fingerprint of the form's structure, not what is typed, but it is a request made in the app's name, and the privacy policy says the app sends nothing.
- **What stops it.** `TextField` (`src/ui/textField.ts`) puts its `<input>` or `<textarea>` inside a `<form action="search">` that is never submitted. Chromium does not ask about search forms. Marking the web view "not important for autofill" in `MainActivity` (kept, since a name or a journal page is nothing to autofill) did **not** stop the request by itself, and neither did using a `<textarea>`.
- **What was measured after.** On a wiped emulator with the final build, the whole first run, a journal page, EXPORT and the privacy link: **0 bytes** for the app's uid. A bare `<input>` injected through DevTools as a control still produced the 7 kB request, so the measurement can see it.
- **What this rests on.** A heuristic inside Chromium, seen on web view 133 only. A later web view could change it. Re-check after a major web view release: `adb shell dumpsys netstats detail | grep -A2 "uid=<the app's uid> "` after typing a name on a fresh install should print nothing.
- **Unexplained.** In the very first session on the newly created emulator, before the fix, the app's uid was also charged about 2.9 MB received under a different socket tag. It did not happen again in four later sessions, including a wiped emulator and the control above, and no capture was running at the time, so what it was is not known. It is most likely the web view's own first-use download on that image, but that is a guess.

## Device QA checklist (needs real phones)
Fill in per game. Mark what was checked on a real device, what only in an emulator, and what not at all.

- ☐ No scroll/zoom/selection (`touch-action:none` on the canvas; `overscroll-behavior:none` and `user-select:none` on the body).
- ☐ Auto-pause on app switch; no catch-up burst on return.
- ☐ Notch / Dynamic Island / home indicator: HUD clear of them (simulator: yes, iPhone 17 Pro Max; no real device).
- ☐ Audio unlocks on the first tap (iOS silent switch: Web Audio follows the ringer).
- ☐ Save survives an app kill (simulator: yes; no real device).
- ☐ About → PRIVACY POLICY opens Safari; Journal → EXPORT opens the share sheet and Save to Files writes the file.
- ☐ 10-minute battery/thermal session (`?debug` FPS after 10 min).
- ☐ PWA install and offline launch on iOS Safari and Android Chrome.
- ☐ iPad: rotates, letterboxes, tap targets still ≥ 44 pt.

## Performance

Budget: 60 fps on a 2021 mid-range Android phone. Measure with `?debug` (overlay) or `?perf` (`window.__perf()` only, see `docs/tech-stack.md` → "Dev hooks"). To add an automated check, port `../captain-blastroid/e2e/perf.spec.ts`: it launches the heaviest moments with `?t=…&god&perf&mute`, applies Chromium's CPU throttle (4× is DevTools' "mid-tier mobile") and asserts on `window.__perf().run`.

| Scenario | Entities | Sim avg / max | Render avg / max | FPS |
|---|---|---|---|---|
| *(fill in: the heaviest moments, on what hardware, at what throttle)* | | | | |

If frame time exceeds 16 ms on a device, in order: cap the particle budget, cache static HUD drawing to an offscreen canvas, and only then consider a WebGL `Renderer` behind `gfx/renderer.ts`.

## Store release

Publisher: 302 Comedy LLC (Apple team id in `.env.local`, never in a tracked file). Bundle id / application id: `com.comedy302.sensiblestars`, permanent once a build is uploaded.

**Secrets stay out of the repo.** `.env.local` (gitignored) holds `ASC_KEY_ID`, `ASC_ISSUER_ID` and `APPLE_TEAM_ID` (stamping writes the team id there); the App Store Connect API key is `~/.appstoreconnect/private_keys/AuthKey_<id>.p8`; the Android upload keystore lives outside the repo and its passwords are in `android/local.properties` (gitignored) as `RELEASE_*`.

**The Android upload key** was made on this Mac on 2026-12-11: `~/keystores/sensible-stars-upload.jks` (JKS, RSA 2048, alias `upload`, valid 10,000 days to 2054-04-28, `CN=302 Comedy LLC, O=302 Comedy LLC, C=US`), mode 600. Its store and key passwords are one random value, held only in `android/local.properties` (mode 600, gitignored) beside `sdk.dir`. **Neither file exists anywhere else: copy both off this Mac before the first upload.** Enrol in Play App Signing (Google holds the app signing key) so that a lost upload key can be reset by Google. The certificate's fingerprints are public, and Play shows the same ones under App integrity → Upload key certificate:

- SHA-256 `58:22:92:54:40:FF:24:79:2E:14:1E:09:3E:BA:36:E1:85:25:B6:C2:74:FB:87:75:59:16:D2:D6:92:7B:92:3F`
- SHA-1 `DE:56:A7:85:B4:02:D1:C1:4D:EA:B9:3F:75:9F:8D:A4:6F:8F:34:DB`

**Two upload keys exist, and Play holds the second.** The key above was made on another Mac. A second key was made on the Mac the first bundle was uploaded from, at the same path (`~/keystores/sensible-stars-upload.jks`, PKCS12, RSA 2048, alias `upload`, `CN=302 Comedy LLC, O=302 Comedy LLC, C=US`, valid from 2026-12-11 14:25 MST to 2054-04-28), with its password in that Mac's `android/local.properties`. The bundle published to internal testing on 2026-12-11 was signed with this second key, so it is the one Play registered as the upload key:

- SHA-256 `34:75:2E:F9:9F:25:32:4F:77:F4:B0:FA:94:AC:A1:4E:F5:B2:41:DD:B8:AC:36:A9:78:26:41:CE:89:28:96:9B`
- SHA-1 `BF:E9:DE:9E:E3:53:94:4E:25:E2:D3:79:77:B3:B1:E5:19:6C:C1:19`

A bundle signed with the first key will be rejected by Play unless the upload key is reset. Check Play Console → App integrity → Upload key certificate before the next upload, and back up whichever key Play shows.

**Builds**
- Android: `tools/release/android.sh` → `android/app/build/outputs/bundle/release/app-release.aab` (signed when `RELEASE_*` are set). Check it with `jarsigner -verify` and `keytool -printcert -jarfile` from the JDK. A debug APK for the emulator: `cd android && JAVA_HOME=$(brew --prefix openjdk@21)/libexec/openjdk.jdk/Contents/Home ./gradlew assembleDebug`.
- iOS: `set -a; . ./.env.local; set +a; tools/release/ios.sh` archives, signs and uploads to TestFlight (`--no-upload` stops after the export). The app record has to exist in App Store Connect first.
- Bump `versionCode` (Android) and `CURRENT_PROJECT_VERSION` (iOS) for every upload; the marketing version comes from `package.json`.

**Listing**
- Copy, category, rating answers and review notes: `store/listing.md`. `node tools/release/asc-listing.mjs` pushes them to App Store Connect (safe to re-run; submits nothing).
- Screenshots: `npx vite --port 5141`, then `node tools/release/screenshots.mjs` writes `store/screenshots/{ios,ipad,android,android-tablet7,android-tablet10}` (gitignored; `SHOT_PLATFORM=ios` takes one set, `SHOT_ONLY=journal` one shot). Its `SHOTS` list is the store page's six moments: each is a URL using the "jump to moment" flags, then taps through the dev hooks. `node tools/release/asc-screenshot-set.mjs ios APP_IPHONE_67` (and `ipad APP_IPAD_PRO_3GEN_129`) uploads a set; `asc-screenshot.mjs <file>` replaces one.
- Play feature graphic (1024×500) and store icon (512×512): `node tools/release/feature-graphic.mjs`, with the same dev server up and after the screenshots → `store/screenshots/feature-graphic.png` and `play-icon-512.png`.
- Privacy policy: `public/privacy.html`, served at `privacy.html` on GitHub Pages and linked from About in the app (App Review requires the in-app link). It is also the listing's support URL: its Contact section has the address.

**Store-side steps (need the accounts)**
- App Store Connect: New App with the bundle id, App Privacy as in `store/listing.md` (entered on the web), age rating, the App Review contact (by hand: it is not in the repo), upload, TestFlight, submit. Answer the review notes' questions up front (purpose, access, purchases, external services): it avoids a 2.1 information request.
- Play Console: `store/listing.md` → "Google Play" has every answer and "The owner's click list" has the steps in order: create the app, the App content declarations, the store listing, Play App Signing, internal testing, production. Nothing has been uploaded.

**Ad creative:** `tools/ads/` (see `docs/tech-stack.md` → "Tools"). `capture.mjs` films clips frame-exactly from the dev server, `edit.mjs` cuts them to the music bed's beat in 9:16, 1:1 and 16:9, `stills.mjs` makes image ads. Output goes to `store/ads/` (gitignored).

## In-app purchases

The scaffold carries only the generic plumbing: `Platform.store` (`src/platform/platform.ts`), the native implementation (`src/platform/capacitor/store.ts`) and the dev fake (`src/platform/web/devStore.ts`). A game that sells or gates content ports these from `../captain-blastroid`:

| What | Port from |
|---|---|
| Which content a pack holds | `../captain-blastroid/src/content/packs.ts` (+ `packs.test.ts`) |
| Ownership: cached, refreshed from the store, never part of the save | `../captain-blastroid/src/meta/entitlements.ts` (+ `entitlements.test.ts`, `entitlements.paid.test.ts`) |
| Boot order (save → entitlements → enforce ownership) | `../captain-blastroid/src/scenes/BootScene.ts` |
| The store screen (get, buy, restore) | `../captain-blastroid/src/scenes/ExpansionScene.ts` |
| Dev flags `?dlc=0` (locked web build) and `?dlc=store` (fake store) | `../captain-blastroid/src/debug/flags.ts` |
| Web build without the paid content (`VITE_WEB_DLC=locked` in the Pages workflow) | `../captain-blastroid/.github/workflows/pages.yml` |
| Anonymous once-per-install milestone counts (optional) | `../captain-blastroid/src/meta/telemetry.ts`, `../captain-blastroid/tools/telemetry/supabase.sql` |

For a paid product: create a non-consumable with its `productId` on both stores, sign the Paid Apps agreement, and test buy / cancel / restore / refund with sandbox accounts.

## Known issues / follow-ups
- **iOS PWA:** Safari has no Screen Orientation lock, so landscape shows the letterboxed game; no `navigator.vibrate`, so haptics need the native app.
- **Android Back on the title screen does nothing** (Esc has no title action). Consider `App.exitApp()` there.
- **`@types/node`** used by `tools/pwa/*.ts` and `vite.config.ts` is a transitive dev dependency (via `@capacitor/cli`). Add it explicitly if that ever changes.
- **The native `public/` folders** are gitignored build output. Always `npx cap sync` after `npm run build`.
