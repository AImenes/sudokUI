// The app from Google Play (android/, docs/play-store-plan.md): a Trusted
// Web Activity that Bubblewrap builds from android/twa-manifest.json, and
// the Android project Bubblewrap generated from it. The shell opens
// https://sudokui.app at /?from=play, the marker the app and the Worker
// read (src/content/googlePlay.ts), and holds nothing else of the app, so
// what it says must agree with the web manifest (src/content/manifest.ts):
// a change to the name, the colours, the icons or the start address there
// needs a new upload to Play (android/README.md). Android also hands it
// every https://sudokui.app link tapped in another app, and it puts the
// marker on those too: the one edit by hand in its Java, which `bubblewrap
// update` takes out (android/README.md, "The one hand edit"). It asks for
// no Android permission, carries no feature beyond the default, and its
// upload key lives outside the repository.
import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { WEB_MANIFEST, MASKABLE_ICON } from '../src/content/manifest';
import { APP_NAVIGATION } from '../src/content/home';
import { PLAY_MARKER, PLAY_PACKAGE, PLAY_START, hasPlayMarker, withoutPlayMarker, withPlayMarker } from '../src/content/googlePlay';
import { isLanding, openedByPlayApp } from '../worker/telemetry';

const SITE = 'https://sudokui.app';
const text = (path: string) => readFileSync(path, 'utf8');
const twa = JSON.parse(text('android/twa-manifest.json'));

/** what a build on the owner's computer leaves in android/, which git ignores (android/.gitignore) */
const LOCAL_ONLY = new Set(['build', '.gradle', '.idea', '.cxx', '.kotlin', 'captures']);

/** every file under a folder that is part of the project, as paths relative to the repository */
function filesUnder(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (!statSync(path).isDirectory()) return [path];
    return LOCAL_ONLY.has(name) ? [] : filesUnder(path);
  });
}

describe('android/twa-manifest.json', () => {
  it('names the package, the site and the start address the Play listing is made for', () => {
    expect(twa).toMatchObject({
      packageId: 'app.sudokui',
      host: 'sudokui.app',
      name: 'sudokUI',
      launcherName: 'sudokUI',
      startUrl: '/?from=play',
      fullScopeUrl: `${SITE}/`,
      webManifestUrl: `${SITE}/manifest.webmanifest`
    });
    // the marker that tells a game in the Play app from one in a browser is the same for everyone: one fixed word, nothing per device
    expect(new URL(twa.startUrl, SITE).searchParams.toString()).toBe('from=play');
  });

  it('opens the address the app reads as the Play marker, under the package the Worker knows (src/content/googlePlay.ts)', () => {
    expect(twa.startUrl).toBe(PLAY_START);
    expect(twa.packageId).toBe(PLAY_PACKAGE);
    const start = new URL(twa.startUrl, SITE);
    expect(hasPlayMarker(start.search)).toBe(true);
    // the page takes the marker out and is left at the bare home page
    expect(withoutPlayMarker(start.search)).toBe('');
    // the app's first open reaches the Worker as a browser's navigation: it is no landing, by the marker or by the app's own referrer
    const browser = 'Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36';
    const open = (url: string, referer?: string) =>
      new Request(url, { headers: { 'user-agent': browser, 'sec-fetch-mode': 'navigate', 'sec-fetch-dest': 'document', ...(referer ? { referer } : {}) } });
    for (const request of [open(start.href), open(start.href, `android-app://${twa.packageId}`), open(`${SITE}/`, `android-app://${twa.packageId}/`)]) {
      expect(openedByPlayApp(request)).toBe(true);
      expect(isLanding(request)).toBe(false);
    }
    // while the same browser opening the bare home page from outside is one
    expect(isLanding(open(`${SITE}/`))).toBe(true);
  });

  it('starts inside the web app’s scope, at an address its service worker answers offline', () => {
    const start = new URL(twa.startUrl, SITE);
    const scope = new URL(WEB_MANIFEST.scope, SITE);
    expect(start.origin).toBe(scope.origin);
    expect(start.pathname.startsWith(scope.pathname)).toBe(true);
    expect(APP_NAVIGATION.test(start.pathname + start.search)).toBe(true);
    // the browser's own install keeps its start address and id
    expect(WEB_MANIFEST).toMatchObject({ id: '/', start_url: '/', scope: '/' });
  });

  it('takes its name, display and colours from the web manifest', () => {
    expect(twa.name).toBe(WEB_MANIFEST.name);
    expect(twa.launcherName).toBe(WEB_MANIFEST.short_name);
    expect(twa.display).toBe(WEB_MANIFEST.display);
    expect(twa.orientation).toBe('default');
    const colour = WEB_MANIFEST.theme_color.toUpperCase();
    expect(WEB_MANIFEST.background_color.toUpperCase()).toBe(colour);
    for (const key of ['themeColor', 'themeColorDark', 'navigationColor', 'navigationColorDark', 'navigationDividerColor', 'navigationDividerColorDark', 'backgroundColor']) {
      expect(twa[key], key).toBe(colour);
    }
  });

  it('takes its icons from the site: the web icon and the full-bleed maskable one, both in the web manifest', () => {
    const icon = WEB_MANIFEST.icons.find((i) => i.sizes === '512x512' && !('purpose' in i));
    const maskable = WEB_MANIFEST.icons.find((i) => 'purpose' in i && i.purpose === 'maskable');
    expect(twa.iconUrl).toBe(`${SITE}/${icon!.src}`);
    expect(twa.maskableIconUrl).toBe(`${SITE}/${MASKABLE_ICON}`);
    expect(maskable!.src).toBe(MASKABLE_ICON);
    for (const url of [twa.iconUrl, twa.maskableIconUrl]) expect(existsSync(`public${new URL(url).pathname}`), url).toBe(true);
  });

  it('asks for nothing more: no notifications, no extra feature, the Custom Tab fallback, no shortcut of its own', () => {
    expect(twa.enableNotifications).toBe(false);
    expect(twa.features).toEqual({});
    expect(twa.fallbackType).toBe('customtabs');
    expect(twa.shortcuts).toEqual([]);
    expect(twa.additionalTrustedOrigins).toEqual([]);
    expect(twa.shareTarget).toBeUndefined();
    expect(twa.alphaDependencies).toEqual({ enabled: false });
    expect(twa.serviceAccountJsonFile).toBeUndefined();
  });

  it('has a version code and a version name, both names of the version agreeing', () => {
    // 1 and 1.0.0 for the first upload; each `bubblewrap update` raises the code (android/README.md)
    expect(Number.isInteger(twa.appVersionCode) && twa.appVersionCode >= 1).toBe(true);
    expect(twa.appVersionName).toMatch(/^\d+\.\d+\.\d+$/);
    // Bubblewrap reads `appVersion` and writes both
    expect(twa.appVersion).toBe(twa.appVersionName);
  });

  it('keeps the upload key outside the repository, beside the folder it is checked out in', () => {
    const repo = resolve('.');
    const key = resolve('android', twa.signingKey.path);
    expect(relative(repo, key).startsWith('..' + sep)).toBe(true);
    expect(key).toBe(resolve(repo, '..', 'sudokui-upload.keystore'));
    expect(twa.signingKey.alias).toBe('upload');
  });
});

describe('the Android project Bubblewrap generated', () => {
  const gradle = text('android/app/build.gradle');
  const manifest = text('android/app/src/main/AndroidManifest.xml');

  it('was generated from this twa-manifest.json, so `bubblewrap build` builds it as it is', () => {
    // Bubblewrap regenerates (and bumps the version) when the checksum differs
    const sum = createHash('sha1').update(readFileSync('android/twa-manifest.json')).digest('hex');
    expect(text('android/manifest-checksum.txt')).toBe(sum);
  });

  it('builds the package, start address and version the manifest names, for Android 16', () => {
    expect(gradle).toContain(`applicationId: '${twa.packageId}'`);
    expect(gradle).toContain(`hostName: '${twa.host}'`);
    expect(gradle).toContain(`launchUrl: '${twa.startUrl}'`);
    expect(gradle).toContain(`fallbackType: '${twa.fallbackType}'`);
    expect(gradle).toContain('enableNotifications: false');
    expect(gradle).toMatch(new RegExp(`versionCode ${twa.appVersionCode}\\b`));
    expect(gradle).toContain(`versionName "${twa.appVersionName}"`);
    const target = Number(/targetSdkVersion (\d+)/.exec(gradle)?.[1]);
    expect(target).toBeGreaterThanOrEqual(36);
    expect(Number(/minSdkVersion (\d+)/.exec(gradle)?.[1])).toBe(twa.minSdkVersion);
    // the one library a TWA needs, and nothing else
    const libraries = [...gradle.matchAll(/^\s*implementation '([^']+)'/gm)].map((m) => m[1].split(':').slice(0, 2).join(':'));
    expect(libraries).toEqual(['com.google.androidbrowserhelper:androidbrowserhelper']);
  });

  it('puts the marker on every sudokui.app address it opens, a link tapped in another app included: the one hand edit, which `bubblewrap update` takes out', () => {
    // Android hands the app every https link to the site (App Links, verified by assetlinks.json), on any path
    const links = /<intent-filter android:autoVerify="true">([\s\S]*?)<\/intent-filter>/.exec(manifest)?.[1] ?? '';
    expect(links).toContain('android.intent.action.VIEW');
    expect(links).toContain('android.intent.category.BROWSABLE');
    expect(links).toMatch(/android:scheme="https"\s+android:host="@string\/hostName"/);
    expect(links).not.toMatch(/android:path/);
    // and the launcher hands each address it opens, the start address and a tapped link alike, through withPlayMarker
    const launcher = text('android/app/src/main/java/app/sudokui/LauncherActivity.java');
    const launching = /protected Uri getLaunchingUrl\(\) \{([\s\S]*?)\n    \}/.exec(launcher)?.[1] ?? '';
    expect(launching).toMatch(/Uri uri = super\.getLaunchingUrl\(\);[\s\S]*\n\s*uri = withPlayMarker\(uri\);[\s\S]*return uri;/);
    expect(launcher).toMatch(/static Uri withPlayMarker\(Uri uri\) \{/);
    expect(launcher).toMatch(/static String queryWithPlayMarker\(String query\) \{/);
    // the marker and the site it writes are the ones the page and the Worker read
    expect(launcher).toContain(`static final String PLAY_MARKER = "${PLAY_MARKER}";`);
    expect(launcher).toContain(`static final String PLAY_HOST = "${twa.host}";`);
    // it adds the marker at the end of the query, as withPlayMarker does, and the page takes it out again
    const tapped = new URL(`${SITE}/daily/2026-12-08?utm_source=chat#x`);
    const opened = new URL(`${tapped.origin}${tapped.pathname}${withPlayMarker(tapped.search)}${tapped.hash}`);
    expect(opened.href).toBe(`${SITE}/daily/2026-12-08?utm_source=chat&from=play#x`);
    expect(APP_NAVIGATION.test(opened.pathname + opened.search)).toBe(true);
    expect(withoutPlayMarker(opened.search)).toBe(tapped.search);
  });

  it('asks for no Android permission, and nothing in it knows an advertising ID', () => {
    expect(manifest).not.toMatch(/<uses-permission/);
    for (const file of filesUnder('android').filter((f) => /\.(xml|gradle|java|json|properties)$/.test(f))) {
      expect(text(file), file).not.toMatch(/AD_ID|advertising/i);
    }
  });

  it('keeps keys, builds and local paths out of git', () => {
    const rules = text('android/.gitignore')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith('#'));
    for (const rule of ['*.keystore', '*.jks', '*.aab', '*.apk', '*.idsig', 'local.properties', 'build/', '.gradle/']) expect(rules, rule).toContain(rule);
    for (const name of LOCAL_ONLY) expect(rules, name).toContain(`${name}/`);
    // and nothing it un-ignores
    expect(rules.filter((r) => r.startsWith('!'))).toEqual([]);
  });
});
