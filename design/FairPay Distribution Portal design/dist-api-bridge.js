/**
 * Distribution API bridge — live-only hydration for Design Canvas.
 * Fail-closed: never injects mock/demo seed data.
 *
 * Set window.__DIST_API__ before load, or defaults to relative origin
 * (works on Railway where API + design are on same host).
 */
(function () {
  const API = (typeof window !== "undefined" && window.__DIST_API__) || "";

  function banner(msg, ok) {
    let el = document.getElementById("fp-dist-api-banner");
    if (!el) {
      el = document.createElement("div");
      el.id = "fp-dist-api-banner";
      el.style.cssText =
        "position:fixed;z-index:99999;left:12px;right:12px;top:12px;padding:10px 14px;border-radius:10px;font:600 13px/1.4 system-ui,sans-serif;box-shadow:0 8px 24px rgba(15,29,51,.18)";
      document.body.appendChild(el);
    }
    el.style.background = ok ? "#dcf5e4" : "#fbe8ea";
    el.style.color = ok ? "#15803d" : "#c4202f";
    el.style.border = ok ? "1px solid #86efac" : "1px solid #f1a8b0";
    el.textContent = msg;
    if (ok) setTimeout(() => el.remove(), 6000);
  }

  async function get(path) {
    const res = await fetch(`${API}${path}`, { headers: { Accept: "application/json" } });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`${res.status} ${path}${body ? ": " + body.slice(0, 180) : ""}`);
    }
    return res.json();
  }

  async function hydrate() {
    banner("Loading Distribution data…", true);

    try {
      const [health, agentsResp, dashboard, cardsResp, walletsResp, txnsResp] = await Promise.all([
        get("/api/distribution/v1/health"),
        get("/api/distribution/v1/agents"),
        get("/api/distribution/v1/dashboard"),
        get("/api/distribution/v1/cards"),
        get("/api/distribution/v1/wallets"),
        get("/api/distribution/v1/transactions"),
      ]);

      const data = {
        agents: agentsResp.agents || [],
        agentCount: agentsResp.count || 0,
        dashboard,
        cards: cardsResp.cards || [],
        cardCount: cardsResp.count || 0,
        wallets: walletsResp.wallets || [],
        walletCount: walletsResp.count || 0,
        transactions: txnsResp.transactions || [],
        transactionCount: txnsResp.count || 0,
        dbMode: health.db && health.db.mode,
        dbConnected: health.db && health.db.connected,
      };

      window.__FAIRPAY_DIST_LIVE__ = data;

      banner(
        `Distribution API connected — ${data.agentCount} agents, ${data.cardCount} cards, ${data.walletCount} wallets loaded`,
        true
      );

      if (typeof window.__onDistDataReady === "function") {
        window.__onDistDataReady(data);
      }
    } catch (err) {
      banner("Distribution API unavailable: " + err.message, false);
      console.error("[dist-api-bridge]", err);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", hydrate);
  } else {
    hydrate();
  }
})();
