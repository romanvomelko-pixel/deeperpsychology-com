/* Deeper Psychology — Zero-Cookie 0-EUR First-Party Reading Sensor (NVIDIA Spark) */
(function () {
  "use strict";
  if (typeof window === "undefined" || typeof document === "undefined") return;

  var OWNER_KEY = "dp_owner_tag";
  var AGENT_KEY = "dp_agent_tag";
  var EP_CACHE_KEY = "dp_spark_ep_v1";

  try {
    var sp = new URLSearchParams(window.location.search || "");
    var ow = (sp.get("owner") || "").toLowerCase();
    if (ow === "roman" || ow === "1") {
      localStorage.setItem(OWNER_KEY, "roman");
      showOwnerToast("✅ Устройство помечено: Владелец (Роман). Ваши заходы не смешиваются со статистикой читателей.");
    } else if (ow === "clear" || ow === "off") {
      localStorage.removeItem(OWNER_KEY);
      showOwnerToast("Метка владельца снята на этом устройстве.");
    }
    if (sp.get("dp_agent")) {
      localStorage.setItem(AGENT_KEY, sp.get("dp_agent"));
    }
  } catch (e) {}

  function showOwnerToast(msg) {
    function render() {
      var d = document.createElement("div");
      d.textContent = msg;
      d.style.cssText =
        "position:fixed;bottom:18px;left:50%;transform:translateX(-50%);z-index:99999;" +
        "background:#142820;color:#faf7f2;padding:12px 20px;border-radius:10px;" +
        "font:600 14px/1.4 -apple-system,BlinkMacSystemFont,sans-serif;" +
        "box-shadow:0 10px 28px rgba(0,0,0,0.22);max-width:92vw;text-align:center;";
      document.body.appendChild(d);
      setTimeout(function () {
        if (d.parentNode) d.parentNode.removeChild(d);
      }, 5500);
    }
    if (document.body) render();
    else document.addEventListener("DOMContentLoaded", render);
  }

  var vid =
    Math.random().toString(36).slice(2, 10) +
    Date.now().toString(36).slice(-6);
  var engagedMs = 0;
  var lastVisibleTs = document.visibilityState === "visible" ? Date.now() : 0;
  var maxScroll = 0;
  var endpointUrl = "";

  function calcScrollPct() {
    var doc = document.documentElement;
    var body = document.body || {};
    var scrollTop = window.pageYOffset || doc.scrollTop || body.scrollTop || 0;
    var winH = window.innerHeight || doc.clientHeight || 1;
    var fullH = Math.max(
      body.scrollHeight || 0,
      doc.scrollHeight || 0,
      winH
    );
    if (fullH <= winH + 40) return 100;
    var pct = Math.round(((scrollTop + winH) / fullH) * 100);
    return Math.max(0, Math.min(100, pct));
  }

  function updateMetrics() {
    var now = Date.now();
    if (document.visibilityState === "visible") {
      if (lastVisibleTs > 0) engagedMs += Math.min(now - lastVisibleTs, 30000);
      lastVisibleTs = now;
    } else {
      if (lastVisibleTs > 0) engagedMs += Math.min(now - lastVisibleTs, 30000);
      lastVisibleTs = 0;
    }
    var sc = calcScrollPct();
    if (sc > maxScroll) maxScroll = sc;
  }

  function buildPayload(evtName) {
    updateMetrics();
    var ownerTag = "";
    var agentTag = "";
    try {
      ownerTag = localStorage.getItem(OWNER_KEY) || "";
      agentTag = localStorage.getItem(AGENT_KEY) || sessionStorage.getItem(AGENT_KEY) || "";
    } catch (e) {}
    var sp = new URLSearchParams(window.location.search || "");
    var tz = "";
    try {
      tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    } catch (e) {}
    return JSON.stringify({
      vid: vid,
      event: evtName || "ping",
      host: window.location.hostname || "",
      href: window.location.href || "",
      path: window.location.pathname || "/",
      ref: document.referrer || "",
      utm_source: sp.get("utm_source") || "",
      owner_tag: ownerTag,
      agent_tag: agentTag,
      webdriver: Boolean(navigator.webdriver),
      sw: window.screen ? window.screen.width || 0 : 0,
      tz: tz,
      lang: navigator.language || "",
      sec: Math.round(engagedMs / 1000),
      scroll: maxScroll
    });
  }

  function sendEvent(evtName) {
    if (!endpointUrl) return;
    var body = buildPayload(evtName);
    try {
      if (navigator.sendBeacon) {
        var blob = new Blob([body], { type: "text/plain;charset=UTF-8" });
        if (navigator.sendBeacon(endpointUrl, blob)) return;
      }
    } catch (e) {}
    try {
      fetch(endpointUrl, {
        method: "POST",
        body: body,
        headers: { "Content-Type": "text/plain;charset=UTF-8" },
        keepalive: true,
        mode: "cors"
      }).catch(function () {});
    } catch (e) {}
  }

  function resolveEndpoint(cb) {
    try {
      var cached = sessionStorage.getItem(EP_CACHE_KEY);
      if (cached) {
        var obj = JSON.parse(cached);
        if (obj && obj.ep && Date.now() - obj.ts < 600000) {
          endpointUrl = obj.ep;
          cb();
          return;
        }
      }
    } catch (e) {}
    fetch("/dp_telemetry.json?t=" + Math.floor(Date.now() / 120000), {
      cache: "no-store"
    })
      .then(function (r) {
        return r.json();
      })
      .then(function (d) {
        if (d && d.endpoint) {
          endpointUrl = d.endpoint;
          try {
            sessionStorage.setItem(
              EP_CACHE_KEY,
              JSON.stringify({ ep: endpointUrl, ts: Date.now() })
            );
          } catch (e) {}
          cb();
        }
      })
      .catch(function () {});
  }

  window.addEventListener(
    "scroll",
    function () {
      var sc = calcScrollPct();
      if (sc > maxScroll) maxScroll = sc;
    },
    { passive: true }
  );

  document.addEventListener("visibilitychange", function () {
    updateMetrics();
    if (document.visibilityState === "hidden") sendEvent("hide");
  });

  window.addEventListener("pagehide", function () {
    sendEvent("pagehide");
  });

  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest("a.pin-btn") : null;
    if (a) sendEvent("pin_click");
  });

  resolveEndpoint(function () {
    // Anti-iframe hijack shield (100% crawler-safe: bots never frame in third-party wrappers; search/social previews whitelisted)
    try {
      if (window.top !== window.self) {
        var refUrl = document.referrer || "";
        var refHost = "";
        if (refUrl) {
          try { refHost = new URL(refUrl).hostname.toLowerCase(); } catch (e) {}
        }
        var safeFrame = !refHost ||
          refHost === "deeperpsychology.com" ||
          refHost.endsWith(".deeperpsychology.com") ||
          refHost.indexOf("google.") !== -1 ||
          refHost.endsWith("googleusercontent.com") ||
          refHost.endsWith("gstatic.com") ||
          refHost.indexOf("pinterest.") !== -1 ||
          refHost === "pin.it" ||
          refHost.endsWith("bing.com") ||
          refHost.endsWith("facebook.com") ||
          refHost.endsWith("instagram.com") ||
          refHost.endsWith("threads.net") ||
          refHost.endsWith("threads.com") ||
          refHost.endsWith("t.me") ||
          refHost.endsWith("archive.org") ||
          refHost === "localhost" ||
          refHost === "127.0.0.1";
        if (!safeFrame && endpointUrl) {
          var alertBody = JSON.stringify({
            vid: vid,
            event: "iframe_hijack",
            host: "iframe:" + refHost,
            href: refUrl,
            path: window.location.pathname || "/"
          });
          try { navigator.sendBeacon(endpointUrl, new Blob([alertBody], { type: "text/plain;charset=UTF-8" })); } catch (e) {}
          window.top.location.replace(window.self.location.href);
          return;
        }
      }
    } catch (e) {}

    maxScroll = calcScrollPct();
    sendEvent("pageview");

    // Smart Bio-Link Shelf: only for live human readers arriving on "/" from Instagram Bio (?utm_source=instagram or instagram.com referrer).
    // Zero HTML change for Googlebot / Bingbot / Pinterestbot / AI crawlers.
    try {
      var pth = window.location.pathname || "/";
      var qsp = new URLSearchParams(window.location.search || "");
      var isIgBio = (pth === "/" || pth === "/index.html") &&
        ((qsp.get("utm_source") || "").toLowerCase().indexOf("instagram") !== -1 ||
         (document.referrer || "").toLowerCase().indexOf("instagram.com") !== -1);
      if (isIgBio && endpointUrl) {
        var igFeedUrl = endpointUrl.replace(/\/collect\/?$/, "/ig-featured");
        fetch(igFeedUrl, { mode: "cors" })
          .then(function (r) { return r.json(); })
          .then(function (d) {
            if (!d || !d.items || !d.items.length) return;
            var anchor = document.getElementById("featured") || document.querySelector("main section");
            if (!anchor || !anchor.parentNode || document.getElementById("dp-ig-bio-shelf")) return;
            var box = document.createElement("section");
            box.id = "dp-ig-bio-shelf";
            box.style.cssText =
              "margin:22px 0 12px 0;padding:24px 24px 20px 24px;border-radius:16px;" +
              "background:#F5F0E8;border:1px solid #D8D0C4;box-shadow:0 10px 28px rgba(43,38,32,0.06);";
            var html = '<div style="font:700 12px/1.4 -apple-system,BlinkMacSystemFont,sans-serif;letter-spacing:0.15em;text-transform:uppercase;color:#B4553C;margin-bottom:8px;">From Our Instagram · @deeperpsychologyjournal</div>' +
              '<div style="font:600 20px/1.35 Georgia,serif;color:#2B2620;margin-bottom:14px;">Looking for an essay from a recent carousel? Tap straight in:</div>' +
              '<div style="display:grid;gap:10px;">';
            for (var i = 0; i < d.items.length; i++) {
              var it = d.items[i];
              html += '<a href="' + it.url + '?utm_source=instagram&utm_medium=bio_shelf" ' +
                'style="display:flex;justify-content:space-between;align-items:center;padding:13px 16px;border-radius:11px;' +
                'background:#FDFBF7;border:1px solid #DFD7CA;color:#2B2620;text-decoration:none;font:500 16px/1.35 -apple-system,BlinkMacSystemFont,sans-serif;">' +
                '<span>' + it.title.replace(/</g, "&lt;") + '</span>' +
                '<span style="color:#B4553C;font-weight:700;margin-left:12px;white-space:nowrap;">Read →</span></a>';
            }
            html += "</div>";
            box.innerHTML = html;
            anchor.parentNode.insertBefore(box, anchor);
          })
          .catch(function () {});
      }
    } catch (e) {}

    setInterval(function () {
      if (document.visibilityState === "visible" && engagedMs < 3600000) {
        sendEvent("heartbeat");
      }
    }, 15000);
  });
})();
