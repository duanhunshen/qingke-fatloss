# Qingke · Fat-Loss Companion

A native fat-loss app built with **Expo / React Native**. All data stays on the device — no server required. The core loop is **real-time calorie balance → weight estimation → calibration against real weigh-ins → trend visualization**.

> Note: the app interface is currently in Chinese; this repository documentation is in English.

## ✨ Features

1. **BMI and ideal weight**: WHO-standard BMI, ideal weight calculated at BMI = 22, with a healthy range of 18.5–24.
2. **BMR and TDEE**: BMR from the Mifflin-St Jeor formula, multiplied by an activity factor to get TDEE; basal burn is accrued every second.
3. **Real-time weight estimation**: 7700 kcal ≈ 1 kg of fat; weight is recalculated every second (5 decimal places) and shown with smooth number animation.
4. **Today's calorie balance**: Intake (positive), exercise burn (negative) and basal burn (accrued per second) are combined into a net balance (2 decimal places). Surplus is red, deficit is green. Calculation starts from zero when a new profile is created.
5. **Fat-loss plan**: Height, age and weight use bounded picker options; target weight is suggested from BMI 22. The app recommends a duration at roughly 0.5 kg/week and derives the daily deficit from "weight to lose ÷ days". Everything is adjustable.
6. **Manual logging**: 140 common foods in 10 categories (staples / meat, eggs, fish & shrimp / dairy & soy / vegetables & mushrooms / fruit / drinks / nuts & snacks / ready meals / Chinese dishes / feast) plus 21 exercises. Foods are logged by everyday portions (bowl, slice, piece, cup, box, serving, meal, etc.) with approximate weights in parentheses. The "Feast" category contains a single item for an unusually large meal. Anything not in the library can be entered manually and saved to the food or exercise library in one tap.
7. **Daily and overall progress**: Two side-by-side rings on the home screen (today's deficit / overall progress) with a grey track, themed fill and a checkmark when complete. The career page has 28 achievement badges in five groups (starter / consistency / data nerd / easter eggs / ultimate challenges), each with its unlock time and a pop-up when earned.
8. **Calibration**: Enter a measured weight at any time as the new starting point without clearing historical calorie data.
9. **Dual-line weight chart**: Green solid line = measured weight, grey dashed line = estimated weight, covering the last 14 days; tap a point to see its value.
10. **Local storage**: All data is stored on the device with AsyncStorage. Nothing is uploaded; no network access.
11. **Settings**: Gender, height, age, weight, goal, activity level, plan duration and data reset.
12. **Weight units**: kg / jin (1 kg = 2 jin). Only display changes; historical data is untouched. Home screen, chart, target weight and calibration all follow the selected unit.
13. **Days remaining and smart forecast**: The home screen shows days left to the goal. After 7 days of use, the first open each day predicts the goal date from the average deficit of the last 7 completed calendar days, with a toggle between "smart forecast" and "plan estimate".
14. **Today's records drawer**: A unified bottom sheet shows today's entries and supports editing (name / calories / intake or burn) and deletion. The old standalone Records tab was removed; the drawer is opened from the home calorie card.
15. **Custom entries**: When entering custom calories, tick "save to library" to store a name, quantity, unit, calories per serving and category as a food or exercise item. Custom items are marked with ⭐ and can be deleted; they appear in their category next time.
16. **Tone and spacing**: The top greeting combines 21 fixed lines (7 time slots × 3 daily calorie states) with a progress-milestone subtitle, then checks birthday / 7th consecutive logging day / holidays / weekend easter eggs in that order. It refreshes every second and when the app returns to the foreground. Top padding follows the status-bar height to avoid notches and punch-hole cameras; long explanations are collapsed or shortened by default.
17. **Themes**: The profile page switches between original / dark / follow system. The whole UI, charts, dialogs and status bar follow the theme, and the preference is saved locally.
18. **App icon**: Minimal geometric design — green rounded square, white ring and three descending bars (steady weight loss), including an Android adaptive icon.

## 🚀 Run & Preview

### Requirements
- Node.js 18+ (verified with Node 22.22.2 / npm 10.9.7)
- **Expo Go** on your phone ([iOS](https://apps.apple.com/app/expo-go/id982107779) / [Android](https://play.google.com/store/apps/details?id=host.exp.exponent))

### Start (Windows notes)
With a Chinese-character path, `npx expo` fails with a "not recognized as an internal or external command" error due to encoding. Use either approach below:

**Option A — invoke the CLI through node (recommended)**
```bash
cd "<project directory>"
node node_modules/expo/bin/cli start
```
The terminal prints a QR code; scan it with Expo Go for on-device preview (phone and computer must share the same Wi-Fi).

**Option B — change the npm scripts to call node**
Update `scripts` in package.json:
```json
"start": "node node_modules/expo/bin/cli start",
"android": "node node_modules/expo/bin/cli start --android",
"ios": "node node_modules/expo/bin/cli start --ios",
"web": "node node_modules/expo/bin/cli start --web"
```
Then `npm start` works as usual.

**Web preview (no phone needed)**
```bash
node node_modules/expo/bin/cli start --web
```
It opens in a browser and supports all interactions (chart, logging, live numbers).

### Building native apps (APK / IPA)
Release APKs are local build artifacts (named like `qingke-v*.apk`); large binaries are not included in this repository. You can build from source.
v2.2.0 was built in a local ASCII-only build directory (Chinese paths break Gradle/SDK encoding):
```bash
cd "C:/flbuild2/android"
JAVA_HOME="<local JDK 17 directory>" \
./gradlew assembleRelease --no-daemon
```
Output: `C:/flbuild2/android/app/build/outputs/apk/release/app-release.apk`; copy it back and rename by version.

### Home-screen widget build (important)

The final widget design is **native Canvas full-card rendering + SharedPreferences snapshot + native alarm-based linear extrapolation**.
All native changes live in the build directory under `node_modules/expo-widgets` and `android/app`.
**Re-run the patch script after every `npm install` / `prebuild --clean`**, or the widget falls back to the default layout or stops working:
```bash
cd "<project directory>"
node scripts/patch-widget-native.js
```
The script is idempotent. It applies 9 changes: copies 3 Qingke files from `scripts/widget-native-templates/` into the build directory, then injects anchors into `ExpoWidgetsPeekWidget` (Canvas routing), `ExpoWidgetsAppWidgetProvider` / `WidgetsUpdater` (alarm renewal), `WidgetsModule` (capability detection), `AndroidManifest` (receiver), `proguard-rules.pro` (R8 keep), the 48dp ring layout and tap-to-open behavior.
After `prebuild --clean`, also restore the branded splash/icon assets (backed up in `C:/flbuild2/android-backup-prewidget`) and make sure `versionCode` has been bumped in both `app.json` and `android/app/build.gradle`.

Widget constraints (lessons learned):
- **MIUI background limits**: Users must set "Unrestricted" battery strategy for the widget to tick in the background; the app shows a guide dialog.
- **Exact-alarm permission**: `setExactAndAllowWhileIdle` / `setAlarmClock` need manual authorization on targetSdk 33+ and otherwise throw `SecurityException`. The app uses permission-free `setAndAllowWhileIdle`, with roughly 1–3 minutes of drift on MIUI.
- **R8 stripping**: Qingke classes are only referenced statically from the Manifest, so they need proguard `-keep`; otherwise they are absent from dex and alarms never fire.
- **Broadcast lifecycle**: Redrawing must finish synchronously inside the `goAsync()` coroutine, or the process is reclaimed before the async redraw completes.
- **Cross-midnight extrapolation**: After midnight, today's net balance keeps extrapolating from zero with manual intake reset to 0, and weight continues from the estimate; opening the app recalibrates with real data.
- History: v1.9.x JSX layouts were limited by RemoteViews (`weight` / `spaceBetween` ineffective, `fillMaxHeight` breaking layout, fixed 32dp progress bar) and were fully replaced with Canvas rendering.

iOS builds are not possible locally on Windows; use **EAS cloud build** for IPA:
```bash
npm install -g eas-cli
eas login                      # sign in to Expo
eas build --platform android   # cloud APK/AAB build; scan or download to install
```
iOS requires an Apple Developer account and either macOS or EAS.
Building APKs locally also needs JDK 17 + Android Studio with `ANDROID_HOME`, which is heavy; not recommended at the prototyping stage.

## 🧪 Verification

- Core algorithm unit tests: BMI, BMI category, ideal weight, BMR (male/female), TDEE, 7700 kcal/kg conversion, one-day metabolic estimate, weight after intake, today's balance — **all passed**.
- Full Expo Metro bundle: `node node_modules/expo/bin/cli export --platform android` — **725 modules compiled, 0 errors** (v1.1.0).
- Added algorithm tests: recommended days, daily-deficit bounds, 4-decimal weight, 2-decimal balance — **all passed**.

## ⚠️ Risk notes & common pitfalls

1. **Estimate ≠ measurement**: The model is a linear approximation (7700 kcal/kg). Real weight is affected by water, glycogen, hormones and metabolic adaptation, so short-term fluctuation is normal. Calibrate regularly and follow the trend.
2. **Source of the live numbers**: Weight and balance changes come from real per-second calorie arithmetic plus smooth number animation. At the user's request, v1.1.0 removed the earlier decorative random motion layered on the display.
3. **Calibration resets the estimate origin**: After entering a measured weight, later estimates start from that point. Historical calorie records remain for statistics and charts — this is expected behavior.
4. **Daily snapshots**: On the first open of each calendar day, the app records the estimated weight (chart estimate line) and backfills the real net balance for the last 7 completed days (day's records + full-day TDEE) for the smart forecast. If the app is never opened on a given day, that day's estimate point may be missing; forecast data is computed on the next open.
5. **Exercise burn scales with weight**: Based on 65 kg and scaled linearly to current weight (clamped to 0.4–2.5×); a rough estimate.
6. **Local data safety**: Data stays only on this device and cannot be recovered after uninstall or "clear data". Keep important records yourself.
7. **Windows Chinese paths**: `npx expo` may fail; always call `node node_modules/expo/bin/cli ...` (see above).

## 📁 Project structure

```
App.js                          Root component / tab switching / dialog dispatch
index.js                        Expo entry point
src/
  constants/theme.js            Theme (colors / sizes / shadows)
  constants/libraries.js        Food library / exercise library / common combos
  utils/calculations.js         Core algorithms (pure functions)
  utils/achievements.js         28 achievement definitions and engine (pure functions)
  utils/greeting.js             Greeting engine (21 main lines + milestones + special-day easter eggs)
  utils/storage.js              AsyncStorage wrapper
  utils/date.js                 Date helpers
  context/AppContext.js         Global state / 1-second heartbeat / derived values
  components/AnimatedNumber.js  Smooth number animation
  components/SelectField.js     Lightweight picker (RN/Web)
  components/EntrySheet.js      Logging sheet
  components/RecordSheet.js     Today's records drawer (view / edit / delete)
  components/TabBar.js          Bottom navigation (Home / Career / Profile)
  components/AppTextInput.js    Unified text input (fixes Android text clipping)
  context/ThemeContext.js       Theme mode (original / dark / system) and dynamic styles
  components/WeightChart.js     SVG dual-line chart
  components/ui.js              Shared UI components
  screens/SetupScreen.js        First-run setup
  screens/HomeScreen.js         Home (dual progress rings + shortcuts)
  screens/ProgressScreen.js     Career (chart + achievements)
  screens/SettingsScreen.js     Profile / settings
```

---

**Version** v2.2.0 (entry-experience improvements: log by grams, split custom-entry flows, simpler library form) · Data is stored only on the device · Estimates are for health management reference only and do not replace professional medical advice.

### v2.2.0 release notes
- **Single version source**: Added `src/constants/appInfo.js` as the only version source; "Data & About" no longer shows the stale v1.8.1.
- **Log food by grams**: After selecting a food, switch between "by serving" and "by gram"; grams are converted using calories per serving and serving weight. Small / regular / large bowls of rice were merged into one "Rice" entry; no other duplicate food items remain.
- **Unified custom entry**: The home calorie card keeps only three buttons — log food, log exercise, records. Custom calories are entered from within the food/exercise libraries, with the type fixed by the entry point instead of a manual toggle.
- **Scenario-specific forms**: The intake form shows "Intake calories (kcal)" with placeholder "e.g. beef noodle soup"; the burn form shows "Burned calories (kcal)" with placeholder "e.g. Five-Animal Frolics". The name field is prefilled with the search term.
- **Simpler library saving**: The food form takes "calories per serving + Kcal/KJ toggle + measure word + grams"; the exercise form takes "calories burned per minute". Redundant hints were removed and the preview shows name, calories, unit and category directly.

### v2.1.0 release notes (home-screen widgets)
- **Native Canvas widgets**: 4×2 daily overview + 2×2 minimal ring, with dark mode, rounded corners and tap-to-open; layout matches the preview exactly.
- **Self-ticking numbers**: With the app closed, net balance/weight still change linearly with basal metabolism, bypassing MIUI's WorkManager background limits. No exact-alarm permission needed; refresh roughly every 1–3 minutes.
- **Cross-midnight extrapolation**: If the app is not opened overnight, the widget keeps displaying and updating the forecast instead of freezing at yesterday's snapshot.
- **Battery-strategy guidance**: When a widget is added but "Unrestricted" battery strategy is off, the app prompts automatically; a permanent entry also lives in settings. Power use is under 1%.
- **Build reproducibility**: All native changes are captured in `scripts/patch-widget-native.js` plus the template directory, and can be restored in one command after `prebuild`.

### v1.8.1 release notes
- The estimate area of the fat-loss plan card on the profile page no longer shows age; only BMR, TDEE and ideal-weight range remain. Age is still used for metabolic calculation and saved in the profile.

### v1.8.0 release notes
- **Copy trimmed**: Removed the "manual entry is more accurate..." hint below height/weight; the welcome page no longer says "required, age is calculated automatically" on the birthday title; age and plan results are shown together in the estimate area.
- **Manual birthday entry**: Year / month / day became three numeric fields; finishing year jumps to month, finishing month jumps to day. Changing year/month clamps the day to the correct month length, and existing users without a birthday are supported.
- **Page redesign**: Welcome page split into "basic info / fat-loss goal" cards; profile page split into profile, plan, theme and data-about cards; estimate data uses aligned key-value rows for clearer hierarchy.
- **Compatibility**: Age is still derived from birth year; existing users without a birthday keep their age; all inputs still avoid the keyboard and support scrolling.

### v1.7.0 release notes
- **Focused custom saving**: Ticking "save to library" now decides the library type from the "intake / burn" choice above — intake shows only food categories, burn only exercise categories. No repeated type selection or name entry. The card header reads "Save 'name' to food library / exercise library", or "Not filled in" when the name is empty.
- **Keyboard avoidance fixed**: The logging sheet, records drawer, welcome page and profile page all avoid the keyboard; bottom fields for portion/unit, duration and record editing scroll into view when focused.
- **Home forecast countdown**: Before 7 days of use, the home screen shows "Smart forecast starts in N days", with N as the real number of days left.
- **Profile input rework**: Height and weight on the welcome and profile pages became manual numeric fields; birthday is required on welcome and editable in profile, unified as three pickers for year / month / day. The age field was removed and age is derived from the birth year, with a fallback for existing users without a birthday.

### v1.6.1 release notes
- **Native splash rewrite**: Added `SplashActivity` with a full-window brand green `#16A34A`, a centered white geometric logo and the app name. The app name is rendered by the system TextView so it stays sharp at any device size and font scale.
- **All Android versions**: Lower versions use a brand-color layer-list with a centered logo as `windowBackground`; Android 12+ also sets `windowSplashScreenBackground` and `windowSplashScreenAnimatedIcon`, so the system splash and app splash match with no white flash or default ring.
- **Assets and config**: Added `assets/splash.png` and `splash_mark.png` for each density; `app.json` splash background was updated; build-directory manifest / styles / colors were wired accordingly.

### v1.6.0 release notes
- **21 main greeting lines**: 7 time slots (morning / late morning / noon / afternoon / evening / late night / early hours) × 3 daily calorie states (deficit / surplus / flat or no records), matched to humorous copy. With no manual records today, the app treats the day as "just opened" even if basal burn produced a tiny deficit.
- **Milestone subtitle**: Appended from the raw percentage of weight lost / total target loss; picks the highest tier of 0% / 25% / 50% / 75% / 100% / over 100%, never drops back to a lower tier, and shows an easter egg below target weight.
- **Special-day easter eggs**: Birthday > 7th consecutive logging day > holiday > weekend; the highest priority replaces the main line but keeps the subtitle. Birthday can be entered in profile (YYYY-MM-DD or MM-DD); holidays include fixed Gregorian dates plus lunar Spring Festival / Dragon Boat / Mid-Autumn, with Qingming from a 21st-century formula, fully offline.
- **Refresh strategy**: Global 1-second heartbeat plus an immediate recalculation on returning to the foreground (AppState active); the main line supports multiple lines and disables system font scaling so long text is never clipped.

### v1.5.0 release notes
- **New achievement system**: 28 achievements replaced the original 9 badges, in five groups (starter 6 / consistency 8 / data nerd 6 / easter eggs 5 / ultimate 3). All checks are local, pure functions with 40 unit tests. Earned achievements are permanent and timestamped; the career page shows progress and dates by group.
- **Unlock feedback**: Earning an achievement pops an animated lit card; multiple unlocks are queued in order.
- **Achievement tracking**: Added counters for estimate views, unit switches, custom saves, chart taps, first forecast view and long-absence returns; existing user data is compatible.
- **Leaner profile page**: Removed the weight-calibration card duplicated on the home screen (precise calibration now goes through "Log weight" on home); "Data & About" now credits author "Weishengbai".

### v1.4.2 release notes
- **Smaller food library**: Reduced from 183 to 140 common foods, removing less common items such as corn flakes, croissants, scallops, clams and figs; scrolling is smoother and the category structure is unchanged.
- **Category pill fix**: Fixed stretched category pills in the food/exercise screens. Cause: system font scaling was not disabled on category text (large fonts made pills taller), combined with the default cross-axis stretch of the horizontal scroll container. Font scaling is now off, the scroll content is center-aligned, and pills have a fixed, non-shrinkable height.
- **Reuse name in library form**: The expanded "save to library" form no longer asks for the name again; it reuses the name entered on the custom-calorie page.
- **Even badge spacing**: Achievement badge rows and columns now both use 12px spacing, so the two columns no longer touch.

### v1.4.1 release notes
- **Sheet scrolling fix**: Fixed the expanded "save to library" form overflowing the screen without being scrollable. Cause: the logging sheet body was a plain View with a fixed max height and no scroll container. It is now a ScrollView with nested scrolling enabled, and automatically scrolls to the form when expanded.

### v1.4.0 release notes
- **Expanded food library**: From 46 to 183 items (about 4×) and from 8 to 10 categories — staples / meat, eggs, fish & shrimp / dairy & soy / vegetables & mushrooms / fruit / drinks / nuts & snacks / ready meals / Chinese dishes / feast. Added many common home-cooked Chinese dishes and takeaway meals, still logged by everyday portions.
- **Custom saving**: Added a "save to library" switch on the custom-calorie screen, with free-form name, library (food/exercise), category, quantity, unit and calories per serving. Saved items appear in the matching category next time, marked ⭐ and individually deletable.
- **Removed quick-add**: Removed the "common meals / one-tap exercise" horizontal strip from the records drawer for a cleaner list.

### v1.3.0 release notes
- **Themes**: Added original / dark / follow-system modes from the profile page; the preference persists and reacts live to system appearance changes. All pages, cards, charts, dialogs and status bar follow the theme.
- **Badge layout**: Achievement badges are now strictly two columns (50% width each, spacing via internal padding to avoid percentage-margin rounding wrapping); text remains unclipped.
- **App icon**: Switched to minimal geometric style — green rounded square, white ring and three descending bars, with Android adaptive foreground/background layers.

### v1.2.1 release notes
- **Bottom navigation**: Removed the records button, leaving Home / Career / Profile. Bar height increased to 78px. All icons are hand-written SVG line icons; selected state is a green filled icon, bold green text and a small bottom dot, unselected is grey outline.
- **Text clipping fixed**: Added unified `AppTextInput` — border, background and padding are drawn by an outer View; the native TextInput has zero padding/margin and system font scaling disabled, with a safe minimum height. All inputs in the logging sheet, records drawer, settings and welcome page were replaced.
- **Achievement badges**: Changed from three to two columns; description text no longer has a hardcoded 26px height — title and description flow by line count with font scaling disabled, so long copy is fully visible.

### v1.2.0 release notes
- **Home redesign**: Removed the "live estimate / live calculation" labels; the main card's top-right action became "Log weight"; the calorie card gained four shortcuts — log food, log exercise, custom, records. Daily and overall progress merged into side-by-side rings (grey track + themed fill + checkmark); four duplicate bottom shortcuts were removed; the disclaimer is unchanged.
- **Records drawer**: Added a unified bottom sheet for today's records with edit (name / calories / intake or burn) and delete, plus common meal and exercise quick-adds. The standalone Records page was removed; the drawer opens from the home calorie card (no records button in the bottom bar since v1.2.1).
- **Career page**: Removed three data cards and the goal progress bar, leaving only the SVG dual-line chart and achievement badges; the page was renamed "Career".
- **Safe area and copy**: Dynamic top padding from `StatusBar.currentHeight` avoids the status bar / notch / punch-hole; long copy was shortened and smart-forecast details collapsed by default; greetings change by time of day and progress (good morning / noon / afternoon / evening + encouragement).

### v1.1.5 release notes
- Trimmed the "Feast" category per feedback: removed buffet and wedding banquet, keeping only "Feast Meal" (about 1500 g / 2000 kcal per meal) for an unusually large meal; still stackable by servings.

### v1.1.4 release notes
- **Log food**: Added the "Feast" category with feast meal (about 1500 g / 2000 kcal), buffet (about 1200 g / 1800 kcal) and wedding banquet (about 1500 g / 2200 kcal) for large meals; still stackable by servings.
- **Log exercise**: Added table tennis to ball sports (about 5 kcal/min at 65 kg, scaled to current weight).

### v1.1.3 release notes
- **Input text clipping**: Search, servings, minutes, custom calories and weight-calibration fields in the logging sheet now use auto height (no fixed height/lineHeight; paddingVertical instead), so Android font scaling no longer clips text or requires vertical dragging.
- **5-decimal weight + unit switch**: Home estimate shows 5 decimals; kg / jin can be switched in profile; settings target weight, calibration, home and chart all follow the current unit.
- **Days left and smart forecast**: Home shows days left to the goal; after 7 days of use, the first open each day predicts the goal date from the average deficit of the last 7 completed days.
- **Upgrade compatibility**: Older data without a profile-creation time falls back to the balance-start time or the first measured-weight time; daily net balance is backfilled only for completed calendar days so near-zero early-morning live values do not dilute the average deficit.

### v1.1.2 release notes
- **Incomplete input text**: Added vertical centering and adjusted height/line height for all text inputs, fixing clipped text on some Android devices that required dragging to read fully.
- **Daily deficit cap of 1000 removed**: The plan duration now uses generated options that filter out too-short durations hitting the deficit cap, and the cap was raised to 1500 kcal. Every duration option now changes the deficit in real terms (fewer days = larger deficit); above 1000 kcal an "aggressive plan" hint is shown.
