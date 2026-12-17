/* Deeper Psychology — Paddle Billing v2 Merchant-of-Record Bridge
 * Default active provider: "paddle" (Merchant of Record — US Sales Tax / EU VAT handled automatically).
 * Supports ?_ptxn=... Default Payment Link transactions & ?pay=stripe fallback override.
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

  function ensurePaddle(cb) {
    if (paddleReady && window.Paddle) { cb(); return; }
    loadingCallbacks.push(cb);
    if (loadingCallbacks.length > 1) return;
    var s = document.createElement("script");
    s.src = "https://cdn.paddle.com/paddle/v2/paddle.js";
    s.async = true;
    s.onload = function () {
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
      q.forEach(function (fn) { fn(); });
    };
    document.head.appendChild(s);
  }

  window.dpOpenPaddleCheckout = function (sku) {
    var qs = new URLSearchParams(window.location.search || "");
    if (qs.get("pay") === "stripe") return false;
    var usePaddle = (window.DP_CHECKOUT_PROVIDER === "paddle") || (qs.get("pay") === "paddle");
    if (!usePaddle || !PADDLE_PRICES[sku]) return false;
    ensurePaddle(function () {
      window.Paddle.Checkout.open({
        items: [{ priceId: PADDLE_PRICES[sku], quantity: 1 }],
        customData: { sku: sku }
      });
    });
    return true;
  };

  var initQs = new URLSearchParams(window.location.search || "");
  if (initQs.get("_ptxn") || initQs.get("pay") === "paddle" || window.DP_CHECKOUT_PROVIDER === "paddle") {
    ensurePaddle(function () {});
  }
})();
