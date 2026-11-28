"use strict";

const KEY = "antiTestportal";
const night = document.getElementById("night");
const stealth = document.getElementById("stealth");
const extraTime = document.getElementById("extraTime");
const form = document.querySelector("form");

const storage = globalThis.browser?.storage ?? globalThis.chrome?.storage;

const read = () => ({
    night: night.checked,
    stealth: stealth.checked,
    extraTime: extraTime.checked,
});

const write = (s) => {
    night.checked = !!s.night;
    stealth.checked = !!s.stealth;
    extraTime.checked = !!s.extraTime;
};

const save = () => storage.local.set({ [KEY]: read() });

storage.local.get(KEY).then((r) => {
    const raw = r[KEY];
    raw ? write(raw) : save();
    requestAnimationFrame(() =>
        document.documentElement.classList.remove("restoring"),
    );
});

form.addEventListener("change", save);
form.addEventListener("reset", () => setTimeout(save, 0));
