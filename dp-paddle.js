/* Deeper Psychology — Paddle Billing v2 Merchant-of-Record Bridge
 * Paddle-only MoR since 20.12.2026: Paddle.com is the sole Merchant of Record for all paid products
 * (US Sales Tax / EU VAT handled by Paddle). No alternative payment provider, no ?pay= override.
 * Supports ?_ptxn=... Default Payment Link transactions. If paddle.js cannot load, onFail(msg) is called.
 */
(function () {
  window.DP_CHECKOUT_PROVIDER = "paddle";
  var CLIENT_TOKEN = "live_5018794a5912d6503b029a20e5e";
  var PADDLE_PRICES = {
  "vol2_marriage_17": "pri_01ma2ks60k8t5bthaqvn8qbp6c",
  "vol3_family_17": "pri_01ma2ks6ge7q7jj2wc8vzqkc7b",
  "vol4_midlife_17": "pri_01ma2ks6yfqdkh67z0cry2eyhp",
  "bundle_34": "pri_01ma2ks7c2nccnez78argg6c3h",
  "coach_60m_29": "pri_01ma2sjav19c3s9mp5d55b93kj",
  "coach_monthly_39": "pri_01ma2sjbbk8c4c9dgghtrh5hr5"
};
  var paddleReady = false;
  var loadingCallbacks = [];
  var failCallbacks = [];
  var FAIL_MSG = "Secure checkout is loading. Please disable content blockers or try again in a moment.";
  window.DP_CHECKOUT_FAIL_MSG = FAIL_MSG;

  function failAll() {
    var f = failCallbacks.slice();
    loadingCallbacks = [];
    failCallbacks = [];
    f.forEach(function (fn) { try { fn(FAIL_MSG); } catch (e) {} });
  }

  function ensurePaddle(cb, onFail) {
    if (paddleReady && window.Paddle) { cb(); return; }
    loadingCallbacks.push(cb);
    if (onFail) failCallbacks.push(onFail);
    if (loadingCallbacks.length > 1) return;
    var timer = setTimeout(function () { if (!paddleReady) failAll(); }, 15000);
    var s = document.createElement("script");
    s.src = "https://cdn.paddle.com/paddle/v2/paddle.js";
    s.async = true;
    s.onerror = function () { clearTimeout(timer); if (s.parentNode) s.parentNode.removeChild(s); failAll(); };
    s.onload = function () {
      clearTimeout(timer);
      if (!window.Paddle) { failAll(); return; }
      window.Paddle.Initialize({
        token: CLIENT_TOKEN,
        checkout: { settings: { displayMode: "overlay", theme: "light", locale: "en" } },
        eventCallback: function (evt) {
          if (evt && evt.name === "checkout.completed" && evt.data && evt.data.transaction_id) {
            window.location.href = "https://t.deeperpsychology.com/fulfill?ptxn=" + encodeURIComponent(evt.data.transaction_id);
          }
        }
      });
      paddleReady = true;
      var q = loadingCallbacks.slice();
      loadingCallbacks = [];
      failCallbacks = [];
      q.forEach(function (fn) { fn(); });
    };
    document.head.appendChild(s);
  }

  window.dpOpenPaddleCheckout = function (sku, onFail) {
    if (!PADDLE_PRICES[sku]) return false;
    var fail = onFail || function (msg) { window.alert(msg); };
    ensurePaddle(function () {
      try {
        window.Paddle.Checkout.open({
          items: [{ priceId: PADDLE_PRICES[sku], quantity: 1 }],
          customData: { sku: sku }
        });
      } catch (e) { fail(FAIL_MSG); }
    }, fail);
    return true;
  };

  var initQs = new URLSearchParams(window.location.search || "");
  if (initQs.get("_ptxn") || window.DP_CHECKOUT_PROVIDER === "paddle") {
    ensurePaddle(function () {});
  }
})();
