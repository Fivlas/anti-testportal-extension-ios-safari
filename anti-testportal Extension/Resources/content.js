"use strict";

const KEY = "antiTestportal";
const SYNC = globalThis.crypto.getRandomValues(new Uint32Array(1))[0];

const scriptFor = globalThis.__atpScriptFor;

function normalizeSettings(raw) {
    if (!raw) return { night: false, stealth: false, extraTime: false };
    return {
        night: !!raw.night,
        stealth: !!raw.stealth,
        extraTime: !!raw.extraTime,
    };
}

function buildCss(s) {
    if (!s.night) return "";
    return [
        "html{filter:invert(1) hue-rotate(180deg)!important;background:#fff!important}",
        'img,video,picture,svg,canvas,iframe,[style*="background-image"]' +
            "{filter:invert(1) hue-rotate(180deg)!important}",
    ].join("\n");
}

const style = document.createElement("style");

let pageScriptInjected = false;

function withRoot(fn) {
    const root = document.head || document.documentElement;
    if (root) {
        fn(root);
        return;
    }
    const onReady = () => {
        const target = document.head || document.documentElement;
        if (!target) return;
        document.removeEventListener("readystatechange", onReady);
        fn(target);
    };
    document.addEventListener("readystatechange", onReady);
}

function mountStyle() {
    if (style.isConnected) return;
    withRoot((root) => root.append(style));
}

function injectPageScript(code) {
    withRoot((root) => {
        const el = document.createElement("script");
        el.textContent = code;
        root.appendChild(el);
        el.remove();
    });
}

function syncPage(settings) {
    if (!pageScriptInjected) return;
    window.postMessage(
        { t: SYNC, s: !!settings.stealth, e: !!settings.extraTime },
        "*",
    );
}

function apply(raw) {
    const settings = normalizeSettings(raw);
    style.textContent = buildCss(settings);
    if (settings.night) mountStyle();
    else style.remove();

    if (
        settings.stealth ||
        settings.extraTime &&
        !pageScriptInjected &&
        typeof scriptFor === "function"
    ) {
        const code = scriptFor(settings, SYNC);
        if (code) {
            injectPageScript(code);
            pageScriptInjected = true;
        }
    }

    syncPage(settings);
}

const storage = globalThis.browser?.storage ?? globalThis.chrome?.storage;
if (storage?.local) {
    storage.local.get(KEY).then((r) => apply(r[KEY]));
    storage.onChanged.addListener((changes, area) => {
        if (area === "local" && changes[KEY]) {
            apply(changes[KEY].newValue);
        }
    });
}
