# The app from Google Play

## What this is

sudokUI on Google Play is a **Trusted Web Activity**: a tiny Android app
whose only job is to open https://sudokui.app full screen in the phone's
browser, usually Chrome, without an address bar. There is no copy of the
game in it. The browser runs the same site, with the same service worker,
storage and "new version" prompt as the installed web app, so every web
deploy reaches the Play app too, without a new upload. The site proves the
app is its own with `public/.well-known/assetlinks.json`, which names the
package and the fingerprints of the keys it is signed with; without that
file the app still opens the site, but with an address bar.

This folder is the Android project that Google's
[Bubblewrap](https://github.com/GoogleChromeLabs/bubblewrap) generated from
`twa-manifest.json`. The plan is
[docs/play-store-plan.md](../docs/play-store-plan.md); the store listing's
pictures and words, the Play Console answers (Data safety among them) and
the testers' invitation are in [promo/play/](../promo/play/README.md).

| Setting (twa-manifest.json) | Value |
|---|---|
| `packageId` | `app.sudokui`. Permanent: Play never lets it change |
| `host`, `startUrl` | `sudokui.app`, `/?from=play`: the fixed marker the app reads at start-up to tell a Play game from a browser's (kept in memory only); it is `PLAY_START` in src/content/googlePlay.ts, and the two must stay the same. The app puts the same marker on a sudokui.app link it opens from another app ("The one hand edit", below) |
| `name`, `launcherName` | `sudokUI` |
| colours | `#222422` everywhere, the web manifest's `theme_color` and `background_color` |
| `iconUrl`, `maskableIconUrl` | https://sudokui.app/icon-512.png and https://sudokui.app/icon-maskable-512.png (scripts/make-icons.mjs) |
| `display`, `orientation` | `standalone`, `default` |
| `enableNotifications`, `features` | `false`, none: no notifications, location, billing or anything else, so no Android permission |
| `fallbackType` | `customtabs`: on a phone with no browser that supports TWAs, a Custom Tab (the site with a thin address bar) |
| `appVersionCode`, `appVersionName` | `1`, `1.0.0` |
| `signingKey` | `../../sudokui-upload.keystore`, alias `upload`: outside the repository (below) |

What else is here: the generated Gradle project (`app/`, `build.gradle`,
`gradle/`, `gradlew`), with one edit by hand in its Java (below), and
`manifest-checksum.txt`, Bubblewrap's checksum of `twa-manifest.json`.
While the two agree, `bubblewrap build` builds the project as it is. Never
here: the upload key, and anything a build writes (`.gitignore` keeps them
out).

The Play listing's icon is `promo/play/icon-512.png`, a full square with no
transparency, as Play asks. Bubblewrap also writes a `store_icon.png` here
on every update; it has see-through corners, so it is ignored and never
uploaded.

## What you need, once per computer

- **Windows:** do everything below inside WSL2 (Ubuntu), not in PowerShell.
  On Windows itself Bubblewrap downloads a 32-bit Java, which often cannot
  reserve the memory Gradle asks for. Keep the checkout inside WSL's own
  disk (`~/...`), not under `/mnt/c/`, and install Node.js inside WSL.
- **macOS, Linux, WSL2:** Node.js 18 or newer (`node --version`) and git.

On Windows, once: in PowerShell, `wsl --install`, restart Windows, then
open **Ubuntu** from the Start menu and choose a user name and password.
In that Ubuntu window (Ubuntu's own Node.js is too old, so it comes from
nvm):

```sh
sudo apt update && sudo apt install -y git curl
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
# close the Ubuntu window and open it again, then:
nvm install 22
mkdir -p ~/code && cd ~/code && git clone https://github.com/AImenes/sudokUI.git
```

The commands below start from `~/code`, the folder that holds the checkout,
and name it `sudokUI`; if yours has another name, write that instead.

Install Bubblewrap's Java and Android SDK:

```sh
cd sudokUI/android
npx @bubblewrap/cli@1.28.1 doctor
```

The first run asks three things. Answer **Yes** to "Do you want Bubblewrap
to install the JDK (recommended)?" (Java 17, into `~/.bubblewrap/jdk/`),
**Yes** to "Do you want Bubblewrap to install the Android SDK
(recommended)?", and **Yes** to the Android SDK terms (into
`~/.bubblewrap/android_sdk/`). It ends with "Your jdkpath and
androidSdkPath are valid." Bubblewrap remembers both paths in
`~/.bubblewrap/config.json`.

Every command here names Bubblewrap 1.28.1, the newest on 8 December 2026,
so the build is the one this project was checked with. (1.27.0, the version
in the plan, fetches the same 1.28.1 core; both generated this folder byte
for byte the same.)

These lines find the tools Bubblewrap installed (on macOS, Java's tools sit
one folder deeper); run them in each new terminal before the commands that
use `$KEYTOOL` or `$SDK`:

```sh
JDK="$(node -p "require(require('os').homedir() + '/.bubblewrap/config.json').jdkPath")"
SDK="$(node -p "require(require('os').homedir() + '/.bubblewrap/config.json').androidSdkPath")"
KEYTOOL="$JDK/bin/keytool"; [ "$(uname)" = Darwin ] && KEYTOOL="$JDK/Contents/Home/bin/keytool"
"$KEYTOOL" -help 2>&1 | head -1    # prints "Key and Certificate Management Tool"
```

## The upload key, once ever

You sign every build with your **upload key**; Play checks it and then signs
the app for players with its own **app signing key**, which Google keeps
(Play App Signing, required for new apps). The upload key lives **next to**
your sudokUI checkout, never inside it: `twa-manifest.json` names it as
`../../sudokui-upload.keystore`, a path from `android/`. With the checkout
at `~/code/sudokUI`, the key is `~/code/sudokui-upload.keystore`. Outside
the repository, no `git add` can ever pick it up. (The path cannot start
with `~`: Bubblewrap passes it to the signing tools in quotes, where the
shell does not expand `~`.)

Create it once:

```sh
cd sudokUI/android
"$KEYTOOL" -genkeypair -v -keystore ../../sudokui-upload.keystore -alias upload \
  -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Gnist Tools"
```

It asks for a password twice. **Use letters and digits only**, 20 or more
(a few words run together, with no spaces, work well), and keep it in your
password manager. Bubblewrap hands the password to the signing tools
through a shell, inside double quotes, so a `$`, `` ` ``, `"` or `\` in it
would be changed on the way and every build would fail with a wrong
password, although `keytool` took it. The key is valid for 10,000 days, about 27 years;
Android's guide asks for at least 25. The file is a PKCS12 key store,
which has one password for the store and the key: when Bubblewrap asks for
both, give the same password twice.

**Back it up now**, in two places off this computer, for example your
password manager (as an attached file, beside the password) and an
encrypted USB stick. Never e-mail it, put it in a chat or commit it. If it
is ever lost or leaks, the app is not lost: Play Console can reset the
upload key (Test and release > App integrity, "Request upload key reset"),
which takes a new key and a few days.

## Build

```sh
cd sudokUI/android
npx @bubblewrap/cli@1.28.1 build
```

- The first build installs Android's build tools 36.1.0 ("Installing
  Android Build Tools. Please, read and accept the license agreement":
  type `y`), and Gradle downloads itself and the Android plugin. Allow ten
  minutes; later builds take one or two.
- It asks "Password for the Key Store:" and "Password for the Key:": the
  same password, both times.
- It writes, here in `android/`:
  - `app-release-bundle.aab`, the bundle you **upload to Play**;
  - `app-release-signed.apk`, the same app for a phone, installed by hand.

  Both are git-ignored. To try the APK, copy it to the phone (in WSL,
  `explorer.exe .` opens this folder in Windows) and open it there,
  allowing the install when Android asks; or skip it and use Internal
  testing (below), which installs from Play. A copy installed by hand is
  signed with your upload key, the one from Play with Google's: remove
  one before installing the other.
- If it says "There are changes in twa-manifest.json. Would you like to
  apply them to the project before building?", someone changed
  `twa-manifest.json` without regenerating: see "When to build again".
  Yes regenerates the project, which drops the hand edit: put it back
  before the build ("The one hand edit").

Check that the app asks for no permission and knows no advertising ID:

```sh
"$SDK/build-tools/36.1.0/aapt2" dump permissions app-release-signed.apk
```

It should print `package: app.sudokui` and no `uses-permission` line a
player would see: no `INTERNET`, no `POST_NOTIFICATIONS`, no location and
no `com.google.android.gms.permission.AD_ID`. Android's own library may add
`app.sudokui.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION`: that one is the
app's own, signature-level, and asks the player nothing. Anything else:
stop and ask.

## Upload

Once the app exists in Play Console (the plan's owner's step 4):

1. Play Console > sudokUI > Test and release > Testing > **Closed testing**
   (the 14-day test with 12 testers; Internal testing is the quicker way
   to get it on your own phone first, and does not count toward the 14
   days). Open the closed track Play made, or create one.
2. **Countries / regions** tab: add the countries the test is open in.
   Choose all of them, or at least Norway and every country a tester
   lives in: a tester in a country not on the list cannot install the
   app. The production release asks again later: all countries, unless
   you want fewer.
3. **Testers** tab: choose **Google Groups** and give the testers'
   group's address, `sudokui-testers@googlegroups.com` (its page is
   https://groups.google.com/g/sudokui-testers: anyone can join, only you
   can post or see the members). Testers join the group themselves, with
   the Google account they use in Play Store
   ([promo/play/testers.md](../promo/play/testers.md)), so no e-mail
   addresses go into Play Console, and one who joins later is on the test
   with nothing to change here. If it asks for a feedback address,
   `feedback@sudokui.app`.
4. Create a release. Keep Play App Signing with the key Google generates
   (the default for a new app).
5. Upload `app-release-bundle.aab`. Release name `1.0.0`; the release
   notes are in promo/play/listing.md ("Release notes for the first test
   release").
6. Save it, then send the changes for review (Publishing overview).
7. Send the testers the opt-in link from the Testers tab only once the
   review has passed **and** the `assetlinks.json` checks in the next
   section pass; before that, the app shows an address bar. Post it to
   the group, which mails it to every member: each opens it on the phone,
   signed in with the Google account they joined the group with. Put it in
   the group's welcome message as well, for those who join later: the post
   does not reach them (promo/play/testers.md).

## The two fingerprints, and assetlinks.json

Once the first bundle is uploaded, both SHA-256 fingerprints exist:

- **App signing key** (Google's; what players' copies are signed with):
  Play Console > Test and release > **App integrity** > Play app signing,
  "App signing key certificate", **SHA-256 certificate fingerprint**. The
  same page shows the upload key's certificate too, and offers a ready
  Digital Asset Links snippet.
- **Upload key** (yours; what a build installed by hand is signed with):

  ```sh
  "$KEYTOOL" -list -v -keystore ../../sudokui-upload.keystore -alias upload
  ```

  The line `SHA256: 62:CE:58:…` (32 pairs). It must match the upload
  certificate Play Console shows.

Fingerprints are not secrets: the site publishes them. Send both to the
code session, or put them in `public/.well-known/assetlinks.json` yourself,
app signing key first:

```json
[{
  "relation": ["delegate_permission/common.handle_all_urls"],
  "target": {
    "namespace": "android_app",
    "package_name": "app.sudokui",
    "sha256_cert_fingerprints": [
      "<app signing key, from Play Console>",
      "<upload key, from keytool>"
    ]
  }
}]
```

`tests/assetLinks.test.ts` checks the file (the package, the relation, the
format of each fingerprint) and that the build and the hosting serve it as
it is. After the deploy:

```sh
curl -sI https://sudokui.app/.well-known/assetlinks.json
# HTTP/2 200, content-type: application/json, and no location: line
curl -s 'https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://sudokui.app&relation=delegate_permission/common.handle_all_urls'
# lists the statement with app.sudokui and both fingerprints
```

Then open the app from Play on your phone: no address bar. If the bar
shows, the app signing fingerprint is missing or wrong, or the file was not
live yet. The browser may remember a failed check for a while: after
fixing it, clear the app's storage or reinstall it.

## When to build and upload again

- **Never for a web change.** A merge to `main` reaches the Play app with
  the deploy, as it reaches the browser.
- **When the shell changes:** anything in `twa-manifest.json` (the name,
  colours, icons, start address), or the icons it names. Change the web
  manifest and the icons first and deploy them, since Bubblewrap fetches
  them from https://sudokui.app.
- **Once a year, before 31 August:** Google raises the Android version new
  updates must target each August. Rebuild with the newest Bubblewrap,
  whose template targets it.

Both take the same two commands, with the hand edit put back between
them:

```sh
cd sudokUI/android
npx @bubblewrap/cli@latest update --appVersionName=1.1.0
# put the hand edit back: "The one hand edit", below
npx @bubblewrap/cli@latest build
```

`update` regenerates this project from the newest template and raises
`appVersionCode` by one (Play refuses a code it has seen); give each
upload a new version name, `1.1.0`, then `1.2.0` and so on. Upload the new
`app-release-bundle.aab` as a new release, then commit `android/`
(`twa-manifest.json`, `manifest-checksum.txt` and the regenerated files)
and change the version named in this README to the one you used. The
fingerprints do not change: the keys stay the same.

## The one hand edit

Android hands this app every https://sudokui.app link tapped in another
app on a phone that has it, not only its start address: the
`autoVerify` intent filter in `app/src/main/AndroidManifest.xml`, which
`assetlinks.json` verifies, makes it the phone's handler for the site. So
that every page it opens says it plays in the app from Google Play,
`app/src/main/java/app/sudokui/LauncherActivity.java` has a few lines
added by hand, each marked `sudokUI`: `getLaunchingUrl()` hands the
address through `withPlayMarker`, which adds `from=play` at the end of its
query unless it is there already (the page takes it out again as it
starts). `tests/android.test.ts` fails while they are missing.

`bubblewrap update` (and Yes to "apply them to the project" in `build`)
writes that file afresh from Bubblewrap's template, so it drops them.
After it, before `build`, look at what changed in the file:

```sh
git diff app/src/main/java/app/sudokui/LauncherActivity.java
```

If every line it shows is a removed sudokUI line (red, starting with `-`),
with nothing added, put the file back as it was and check:

```sh
git checkout -- app/src/main/java/app/sudokui/LauncherActivity.java
grep -c withPlayMarker app/src/main/java/app/sudokui/LauncherActivity.java   # prints 2
```

If it shows other changes too (a newer template), keep the new file and
ask a code session to add the sudokUI lines to it before you build.

## Do not

- **Do not run `bubblewrap init` here.** It rebuilds `twa-manifest.json`
  from questions and the web manifest, and would lose the package name,
  start address and key path.
- **Do not use `bubblewrap fingerprint add`.** It writes the fingerprints
  into `twa-manifest.json`, which changes its checksum, so the next build
  wants to regenerate and raise the version. They belong in
  `public/.well-known/assetlinks.json` only.
- **Do not change `packageId`.** On Play it is the app, for good.
- **Do not build after an `update` without the hand edit back.** The app
  would still work, but the games of links opened in it would count as
  the browser's on /admin, not the Play app's ("The one hand edit").
- **Do not give the upload key a password with `$`, `` ` ``, `"` or `\`**
  (above): Bubblewrap's signing would fail.

## What was checked, 8 December 2026

- This folder was generated with Bubblewrap 1.27.0 and 1.28.1 (core
  1.28.1), byte for byte the same, from the files the site's build makes
  (the two icons and `manifest.webmanifest`), with `update
  --skipVersionUpgrade`, so version code 1 stays. Two things differ
  from what `update` writes: `app/src/main/res/xml/shortcuts.xml` is
  committed as the build rewrites it, so a build leaves git clean; and
  the sudokUI lines in `LauncherActivity.java` ("The one hand edit"),
  which were compiled with javac against Android's API (the `android.jar`
  stubs on Maven Central, with a stand-in for android-browser-helper's
  `LauncherActivity`), and whose query rule was run on ten addresses.
- Bubblewrap 1.28.1's own code, read in its npm package: `update`
  deletes `app/` and writes `LauncherActivity.java` from its template;
  `build` passes the key passwords to `apksigner` and `jarsigner` through
  a shell, inside double quotes and unescaped.
- The `keytool` commands were tried with a throwaway key.
- It was **not built** there: that machine could reach neither
  dl.google.com (the Android SDK and Google's Maven, where the Android
  Gradle plugin lives) nor github.com (Bubblewrap's Java); Gradle stopped
  at the plugin. So your first `bubblewrap build` is the first build;
  check its permissions as above.
- `tests/android.test.ts` holds what can be checked without a build: the
  manifest agrees with the web manifest, the project with the manifest,
  no permission or advertising ID in the sources, the key outside the
  repository.
