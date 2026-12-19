/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

/** app version from package.json, injected at build time by vite `define` */
declare const __APP_VERSION__: string;

/** Revision for the source link, empty in a source archive without Git. */
declare const __APP_COMMIT__: string;
