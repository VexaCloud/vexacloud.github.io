/**
 * Built-in experiment loader (no domain gate, no remote fetches).
 * Loads UnityWebModkit then the Poxel experiment after the global is ready.
 */
(function () {
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = src;
      s.async = false;
      s.onload = function () { resolve(); };
      s.onerror = function (e) { reject(e); };
      document.head.appendChild(s);
    });
  }

  function waitForGlobal(name, timeoutMs) {
    timeoutMs = timeoutMs || 15000;
    return new Promise(function (resolve, reject) {
      var start = Date.now();
      (function check() {
        if (window[name] !== undefined) return resolve(window[name]);
        if (Date.now() - start > timeoutMs) return reject(new Error(name + " not found"));
        setTimeout(check, 40);
      })();
    });
  }

  // Clear Unity asset cache so hooks see a clean load
  try {
    var del = indexedDB.deleteDatabase("UnityCache");
    del.onsuccess = function () { console.log("[experiment] UnityCache deleted"); };
    del.onerror = function () { console.warn("[experiment] UnityCache delete failed"); };
    del.onblocked = function () { console.warn("[experiment] UnityCache delete blocked — close other tabs"); };
  } catch (e) {}

  var base = (function () {
    var scripts = document.getElementsByTagName("script");
    for (var i = 0; i < scripts.length; i++) {
      var src = scripts[i].src || "";
      if (src.indexOf("local-loader.js") !== -1) {
        return src.replace(/local-loader\.js(\?.*)?$/, "");
      }
    }
    return "experiment/";
  })();

  (async function () {
    try {
      console.log("[experiment] loading UnityWebModkit from", base + "uwmk.js");
      await loadScript(base + "uwmk.js");
      await waitForGlobal("UnityWebModkit", 10000);
      console.log("[experiment] UnityWebModkit ready");

      // Optional early plugin shell (Recte also creates ctx if missing)
      try {
        if (!window.ctx && window.UnityWebModkit && window.UnityWebModkit.Runtime) {
          window.ctx = window.UnityWebModkit.Runtime.createPlugin({
            name: "Hax",
            version: "1.0.0",
            referencedAssemblies: [
              "ACTk.Runtime.dll",
              "System.Runtime.InteropServices.dll",
              "mscorlib.dll",
              "Assembly-CSharp.dll",
              "UnityEngine.CoreModule.dll",
              "UnityEngine.PhysicsModule.dll",
              "UnityEngine.IMGUIModule.dll",
              "Unity.TextMeshPro.dll",
              "UnityEngine.AnimationModule.dll",
              "ColyseusSDK.dll"
            ]
          });
          console.log("[experiment] Hax plugin ctx created");
        }
      } catch (e) {
        console.warn("[experiment] early plugin create:", e);
      }

      console.log("[experiment] loading recte.js");
      await loadScript(base + "recte.js");
      console.log("[experiment] recte loaded");
    } catch (err) {
      console.error("[experiment] loader failed:", err);
    }
  })();
})();
