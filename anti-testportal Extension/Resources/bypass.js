"use strict";

(function () {
    /**
     * @param {{ stealth: boolean, extraTime: boolean }} cfg
     */
    function injectedMain(cfg) {
        "use strict";

        const SYNC = cfg.sync;
        const regexpTest = RegExp.prototype.test;
        let regexpHooked = false;
        let stealthTimer = null;
        let timeTimer = null;

        const hookRegExpTest = () => {
            if (regexpHooked) return;
            RegExp.prototype.test = function (s) {
                const src = this.source;
                if (src.includes("native code") && src.includes("function")) {
                    return true;
                }
                return regexpTest.call(this, s);
            };
            regexpHooked = true;
        };

        const unhookRegExpTest = () => {
            if (!regexpHooked) return;
            RegExp.prototype.test = regexpTest;
            regexpHooked = false;
        };

        const quietBlurSpy = () => {
            const spy = window.blurSpy;
            if (spy && typeof spy.stop === "function") {
                try {
                    spy.stop();
                } catch (_) {}
            }
        };

        const patchHasFocus = () => {
            document.hasFocus = function () {
                return true;
            };
        };

        const logStub = function () {
            return false;
        };
        let savedLog;
        let logSaved = false;

        const patchLogging = () => {
            const cur = window.logToServer;
            if (cur !== logStub) {
                savedLog = cur;
                logSaved = true;
            }
            window.logToServer = logStub;
        };

        const restoreLogging = () => {
            if (!logSaved) return;
            if (window.logToServer === logStub) {
                if (savedLog === undefined) delete window.logToServer;
                else window.logToServer = savedLog;
            }
            savedLog = undefined;
            logSaved = false;
        };

        const stealthTick = () => {
            quietBlurSpy();
            patchHasFocus();
            patchLogging();
        };

        const setStealth = (on) => {
            if (on) {
                hookRegExpTest();
                stealthTick();
                if (!stealthTimer)
                    stealthTimer = setInterval(stealthTick, 1500);
                return;
            }
            if (stealthTimer) {
                clearInterval(stealthTimer);
                stealthTimer = null;
            }
            unhookRegExpTest();
            restoreLogging();
            try {
                delete document.hasFocus;
            } catch (_) {}
        };

        const setExtraTime = (on) => {
            if (on) {
                window.onCountdownFinished = function () {
                    return 0;
                };
                if (!timeTimer) {
                    timeTimer = setInterval(() => {
                        window.startTime = Date.now();
                    }, 250);
                }
                return;
            }
            if (timeTimer) {
                clearInterval(timeTimer);
                timeTimer = null;
            }
        };

        const onSync = (data) => {
            if (!data || data.t !== SYNC) return;
            if ("s" in data) setStealth(!!data.s);
            if ("e" in data) setExtraTime(!!data.e);
        };

        window.addEventListener("message", (event) => {
            if (event.source !== window) return;
            onSync(event.data);
        });

        setStealth(!!cfg.stealth);
        setExtraTime(!!cfg.extraTime);
    }

    const scriptFor = (settings, sync) => {
        if (!settings?.stealth && !settings?.extraTime) return "";
        const cfg = {
            stealth: !!settings.stealth,
            extraTime: !!settings.extraTime,
            sync,
        };
        return `(${injectedMain.toString()})(${JSON.stringify(cfg)});`;
    };

    globalThis.__atpScriptFor = scriptFor;
})();
