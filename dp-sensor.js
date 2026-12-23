/* COACH PAUSED 2026-12-23 (begin): hides every entrance to the AI coach on pages whose HTML is not edited. Delete this block to bring it back. */
(function () {
  "use strict";
  try {
    if (/^\/(coach|terms|privacy|consumer-health-data)\.html$/.test(window.location.pathname)) return;
    var css = document.createElement("style");
    css.id = "dp-coach-paused";
    css.textContent = 'a[href*="/coach.html"],.coach-bridge{display:none!important}';
    document.head.appendChild(css);
    var SUB = [
      ["PRIVATE AI COACH, ", ""],
      ["Start 3 free private root-cause reflections right in your browser (silent text or live 2-way voice), take", "Take"],
      [" Passes your result straight into 3 free private AI Coach reflections.", ""]
    ];
    var clean = function () {
      var links = document.querySelectorAll('a[href*="/coach.html"]');
      for (var i = 0; i < links.length; i++) {
        var prev = links[i].previousSibling;
        if (prev && prev.nodeType === 3 && /\u00b7\s*$/.test(prev.nodeValue)) prev.nodeValue = prev.nodeValue.replace(/\s*\u00b7\s*$/, "");
        links[i].parentNode.removeChild(links[i]);
      }
      var els = document.querySelectorAll("#dp-reader-next-step div, #dp-reader-next-step p, aside p, main p, p.lead");
      for (var j = 0; j < els.length; j++) {
        if (els[j].children.length === 1 && /Open Private Reflection With This Pattern in Coach/.test(els[j].textContent) && els[j].textContent.length < 400) { els[j].style.display = "none"; continue; }
        if (els[j].children.length) continue;
        var t = els[j].textContent, n = t;
        for (var k = 0; k < SUB.length; k++) n = n.replace(SUB[k][0], SUB[k][1]);
        if (n !== t) els[j].textContent = n;
      }
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", clean); else clean();
  } catch (e) {}
})();
/* COACH PAUSED (end) */
/* Deeper Psychology — privacy-friendly reading statistics.
   No cookies, no localStorage/sessionStorage, no fingerprinting, nothing stored on the reader's device.
   See https://deeperpsychology.com/privacy.html (section 3). */
(function () {
  "use strict";
  if (typeof window === "undefined" || typeof document === "undefined") return;

  // Optional internal tags, read only from the current page URL (never stored on the device).
  var urlParams = new URLSearchParams(window.location.search || "");
  var ownerParam = (urlParams.get("owner") || "").toLowerCase();
  var ownerTag = ownerParam === "roman" || ownerParam === "1" ? "roman" : "";
  var agentTag = (urlParams.get("dp_agent") || "").slice(0, 40);
  // Respect browser privacy signals: Global Privacy Control / Do Not Track = no statistics at all.
  var optOut = false;
  try {
    optOut = navigator.globalPrivacyControl === true ||
      navigator.doNotTrack === "1" || window.doNotTrack === "1";
  } catch (e) {}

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
    var sp = urlParams;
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
      lang: navigator.language || "",
      sec: Math.round(engagedMs / 1000),
      scroll: maxScroll
    });
  }

  function sendEvent(evtName) {
    if (!endpointUrl || optOut) return;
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
    fetch("/dp_telemetry.json?t=" + Math.floor(Date.now() / 120000), {
      cache: "no-store"
    })
      .then(function (r) {
        return r.json();
      })
      .then(function (d) {
        if (d && d.endpoint) {
          endpointUrl = d.endpoint;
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
        if (!safeFrame) {
          var alertBody = JSON.stringify({
            vid: vid,
            event: "iframe_hijack",
            host: "iframe:" + refHost,
            href: refUrl,
            path: window.location.pathname || "/"
          });
          if (!optOut && endpointUrl) {
            try { navigator.sendBeacon(endpointUrl, new Blob([alertBody], { type: "text/plain;charset=UTF-8" })); } catch (e) {}
          }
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
      if (isIgBio && endpointUrl && !optOut) {
        var igFeedUrl = endpointUrl.replace(/collect\/?$/, "ig-featured");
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

    // Reader Next-Step Bridge: only for live human readers on /articles/* (zero HTML change for Googlebot / AI crawlers).
    try {
      var artPath = window.location.pathname || "";
      var ua = navigator.userAgent || "";
      var isBot = Boolean(navigator.webdriver) ||
        /bot|crawl|spider|slurp|googleother|bingpreview|pinterest|facebookexternalhit|gptbot|oai-searchbot|claudebot|perplexitybot/i.test(ua);
      if (!isBot && artPath.indexOf("/articles/") === 0) {
        var slugSeg = artPath.replace(/^\/articles\//, "").replace(/\/.*$/, "").replace(/\.html$/, "");
        var PILLAR_QUIZ_LABELS = {
          "marriage-intimacy-and-resentment": "Free 60-Sec Marriage & Resentment Quiz",
          "boundaries-and-good-girl-conditioning": "Free 60-Sec Boundaries & Guilt Quiz",
          "female-burnout-and-nervous-system-load": "Free 60-Sec Burnout & Freeze Quiz",
          "overthinking-and-mental-loops": "Free 60-Sec 3 A.M. Overthinking Quiz",
          "attachment-and-unavailable-partners": "Free 60-Sec Attachment & Closure Quiz",
          "inner-child-family-scripts-and-self-worth": "Free 60-Sec Family Scripts Quiz",
          "feminine-energy-and-personal-rhythm": "Free 60-Sec Personal Rhythm Quiz",
          "shadow-work-and-root-fractures": "Free 60-Sec Shadow Pattern Quiz"
        };
        var pilLink = document.querySelector('a[href^="/pillars/"]');
        var pilSlug = "";
        if (pilLink) {
          var pm = (pilLink.getAttribute("href") || "").match(/^\/pillars\/([a-z0-9-]+)\/?/);
          if (pm && PILLAR_QUIZ_LABELS[pm[1]]) pilSlug = pm[1];
        }
        var topicQuizHref = pilSlug ? ("/quizzes/" + pilSlug + "/?utm_source=article_bridge") : "/quiz.html?utm_source=article_bridge";
        var topicQuizText = pilSlug ? PILLAR_QUIZ_LABELS[pilSlug] : "Free 60-Sec Pattern Quiz";

        var existingNext = document.getElementById("dp-reader-next-step");
        if (existingNext) {
          var qLink = existingNext.querySelector('a[href^="/quiz.html"]');
          if (qLink && pilSlug) {
            qLink.setAttribute("href", topicQuizHref);
            qLink.innerHTML = topicQuizText + " &rarr;";
          }
        } else {
          var guideBox = document.querySelector(".dp-guide-box");
          var relBlock = document.querySelector(".rel-block");
          var artRoot = document.querySelector("article");
          if (guideBox || relBlock || artRoot) {
            var nextCard = document.createElement("aside");
            nextCard.id = "dp-reader-next-step";
            nextCard.setAttribute("aria-label", "Interactive self-discovery and guided tools");
            nextCard.style.cssText =
              "background:#F5EFE6;border:1.5px solid #DCCBB2;border-radius:14px;padding:22px 24px;margin:26px 0;";
            nextCard.innerHTML =
              '<div style="font:800 0.73rem/1.4 -apple-system,BlinkMacSystemFont,\'Segoe UI\',Roboto,sans-serif;letter-spacing:0.14em;text-transform:uppercase;color:#7C2D12;margin-bottom:6px;">NEXT STEP &middot; 60-SEC QUIZ &amp; PRACTICUMS</div>' +
              '<h2 style="font-family:Georgia,\'Iowan Old Style\',\'Palatino Linotype\',Palatino,serif;font-size:1.38rem;line-height:1.25;margin:0 0 8px;color:#191817;">Want to unpack how this exact pattern operates in your own life right now?</h2>' +
              '<p style="margin:0 0 16px;font-size:0.95rem;line-height:1.6;color:#3d3732;">Take this topic’s 60-second pattern quiz, or explore our 14-day fillable practicums.</p>' +
              '<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">' +
                '<a href="' + topicQuizHref + '" style="background:#FFFDF9;color:#191817;border:1.5px solid #D4C3A8;border-radius:999px;padding:10px 18px;font-size:0.9rem;font-weight:700;text-decoration:none;display:inline-block;">' + topicQuizText + ' &rarr;</a>' +
                '<a href="/practicums.html?utm_source=article_bridge" style="color:#7C2D12;font-size:0.89rem;font-weight:700;text-decoration:underline;padding:6px 4px;display:inline-block;">14-Day Practicums &amp; 6 Free PDFs &rarr;</a>' +
              '</div>';
            if (guideBox && guideBox.parentNode) {
              guideBox.parentNode.insertBefore(nextCard, guideBox.nextSibling);
            } else if (relBlock && relBlock.parentNode) {
              relBlock.parentNode.insertBefore(nextCard, relBlock);
            } else if (artRoot) {
              artRoot.appendChild(nextCard);
            }
          }
        }
      }
    } catch (e) {}

    setInterval(function () {
      if (document.visibilityState === "visible" && engagedMs < 3600000) {
        sendEvent("heartbeat");
      }
    }, 15000);
  });

  // Explicit reader-initiated email signup for the free printable PDF workbook (GDPR Art. 6(1)(a) consent).
  window.dpSubscribe = function (ev, formEl) {
    if (ev && ev.preventDefault) ev.preventDefault();
    if (!formEl) return false;
    var emailInput = formEl.querySelector('input[type="email"]');
    var consentBox = formEl.querySelector('input[type="checkbox"]');
    var btn = formEl.querySelector('button[type="submit"]');
    var msgBox = formEl.querySelector(".dp-sub-status");
    var email = emailInput ? String(emailInput.value || "").trim() : "";
    if (!email || email.indexOf("@") === -1) {
      if (msgBox) {
        msgBox.style.color = "#9a3412";
        msgBox.textContent = "Please enter a valid email address.";
      }
      return false;
    }
    if (!consentBox || !consentBox.checked) {
      if (msgBox) {
        msgBox.style.color = "#9a3412";
        msgBox.textContent = "Please tick the consent box to receive the free PDF workbook.";
      }
      return false;
    }
    if (btn) btn.disabled = true;
    if (msgBox) {
      msgBox.style.color = "#57534e";
      msgBox.textContent = "Preparing your workbook…";
    }

    function submitTo(epBase) {
      var subUrl = String(epBase || "").replace(/collect\/?$/, "subscribe");
      if (!subUrl) throw new Error("no_ep");
      var utmSrc = "";
      try { utmSrc = (new URLSearchParams(window.location.search || "").get("utm_source") || ""); } catch (e) {}
      return fetch(subUrl, {
        method: "POST",
        mode: "cors",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email,
          consent: true,
          source_path: window.location.pathname || "/",
          utm_source: utmSrc
        })
      }).then(function (r) {
        if (!r.ok) throw new Error("http_" + r.status);
        return r.json();
      });
    }

    var p = endpointUrl
      ? Promise.resolve(endpointUrl)
      : fetch("/dp_telemetry.json?t=" + Date.now(), { cache: "no-store" })
          .then(function (r) { return r.json(); })
          .then(function (d) { return (d && d.endpoint) ? String(d.endpoint) : ""; });

    p.then(submitTo)
      .then(function (res) {
        var dl = (res && res.download_url) || "/downloads/Why-Your-Mind-Wont-Shut-Off-at-3AM-Book-and-Practicum.pdf";
        var instantKitHtml =
          '<div style="margin-top:12px;background:#FFFDF9;border:1.5px solid #D4C3A8;border-radius:12px;padding:14px 16px;color:#191817;text-align:left;">' +
            '<div style="font-size:0.72rem;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:#166534;margin-bottom:4px;">✓ Instant 3 A.M. Phone Kit Unlocked Right Now</div>' +
            '<p style="margin:0 0 10px;font-size:0.89rem;line-height:1.5;color:#3d3732;">Start immediately on your phone below — and tap the 1-click confirmation button we just sent from <code>hello@deeperpsychology.com</code> to keep your permanent 32-page iPad/Print PDF in your inbox:</p>' +
            '<audio controls preload="none" src="/downloads/audio/vol1-3am-nervous-system-exhale.mp3" style="width:100%;height:36px;margin-bottom:10px;"></audio>' +
            '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">' +
              '<a rel="nofollow" href="' + "/" + 'companion-vol1.html?welcome=1" style="background:#7c2d12;color:#fff;padding:9px 16px;border-radius:999px;text-decoration:none;font-weight:700;font-size:0.85rem;display:inline-block;">📱 Open Interactive Phone Companion &rarr;</a>' +
              '<a href="/downloads/phone-cards/Vol1-3AM-Bedside-SOS-Card.png" download style="background:#F5EFE6;color:#191817;border:1px solid #D4C3A8;padding:8px 14px;border-radius:999px;text-decoration:none;font-weight:700;font-size:0.83rem;display:inline-block;">⬇ Save 9:16 Phone SOS Card</a>' +
              (!res || !res.pending ? '<a href="' + dl + '" download style="color:#7c2d12;font-weight:700;font-size:0.84rem;text-decoration:underline;">Download 32-Page PDF &rarr;</a>' : '') +
            '</div>' +
          '</div>';
        if (msgBox) {
          msgBox.style.color = "#166534";
          msgBox.innerHTML = instantKitHtml;
        }
        formEl.reset();
        if (btn) btn.disabled = false;
      })
      .catch(function () {
        if (btn) btn.disabled = false;
        if (msgBox) {
          msgBox.style.color = "#166534";
          msgBox.innerHTML =
            '<div style="margin-top:10px;background:#FFFDF9;border:1.5px solid #D4C3A8;border-radius:12px;padding:13px 15px;color:#191817;">' +
              '<strong>Your complimentary 3 A.M. Phone Edition &amp; 32-Page PDF are unlocked:</strong><br>' +
              '<a rel="nofollow" href="' + "/" + 'companion-vol1.html?welcome=1" style="display:inline-block;margin:8px 8px 0 0;background:#7c2d12;color:#fff;padding:8px 15px;border-radius:999px;text-decoration:none;font-weight:700;font-size:0.84rem;">📱 Open Phone Companion + 3-Min Audio &rarr;</a>' +
              '<a href="/downloads/Why-Your-Mind-Wont-Shut-Off-at-3AM-Book-and-Practicum.pdf" download style="font-weight:700;color:#7c2d12;font-size:0.85rem;">Download 32-Page PDF &rarr;</a>' +
            '</div>';
        }
      });
    return false;
  };
})();
