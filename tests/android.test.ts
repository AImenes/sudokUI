// The app from Google Play (android/, docs/play-store-plan.md): a Trusted
// Web Activity that Bubblewrap builds from android/twa-manifest.json, and
// the Android project Bubblewrap generated from it. The shell opens
// https://sudokui.app at /?from=play and holds nothing else of the app, so
// what it says must agree with the web manifest (src/content/manifest.ts):
// a change to the name, the colours, the icons or the start address there
// needs a new upload to Play (android/README.md). It asks for no Android
// permission, carries no feature beyond the default, and its upload key
// lives outside the repository.
import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { WEB_MANIFEST, MASKABLE_ICON } from '../src/content/manifest';
import { APP_NAVIGATION } from '../src/content/home';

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
