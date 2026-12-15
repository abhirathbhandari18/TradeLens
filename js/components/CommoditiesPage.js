/**
 * TradeLens — Commodities Page
 * Displays Gold, Silver, Crude Oil (WTI), Brent Crude, Natural Gas, and Copper.
 * Prices are fetched from Yahoo Finance in USD and displayed in INR by default (with USD toggle).
 */

window.CommoditiesPage = function CommoditiesPage({ onShowToast }) {
  const h = React.createElement;
  const [items, setItems] = React.useState(() => window.TradeLensData.COMMODITIES || []);
  const [currency, setCurrency] = React.useState("INR"); // INR default as requested
  const [selectedCategory, setSelectedCategory] = React.useState("All");
  const [loading, setLoading] = React.useState(false);

  const loadCommodities = React.useCallback(async (showMsg = false) => {
    setLoading(true);
    try {
      const list = await window.TradeLensAPI.fetchCommodities();
      if (Array.isArray(list) && list.length > 0) {
        setItems([...list]);
      }
      if (showMsg && onShowToast) {
        onShowToast("Refreshed live commodity prices from Yahoo Finance");
      }
    } finally {
      setLoading(false);
    }
  }, [onShowToast]);

  React.useEffect(() => {
    loadCommodities(false);
    const id = window.setInterval(() => loadCommodities(false), 5000);
    return () => window.clearInterval(id);
  }, [loadCommodities]);

  const categories = ["All", ...Array.from(new Set(items.map((c) => c.category)))];
  const visible = items.filter((c) => selectedCategory === "All" || c.category === selectedCategory);
  const fxRate = items.length > 0 && items[0].fxRateInr ? Number(items[0].fxRateInr) : 91.99;

  function formatCommodityVal(num, isInr) {
    const val = Number(num) || 0;
    if (isInr) {
      return `₹${val.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
    return `$${val.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 3 })}`;
  }

  function getIndianUnitQuote(c) {
    const inr = Number(c.priceInr) || 0;
    if (c.symbol === "GC=F") {
      // 1 troy oz = 31.1034768g -> Indian MCX standard is per 10g
      return { label: "per 10g (India)", value: inr * (10 / 31.1034768) };
    }
    if (c.symbol === "SI=F") {
      // 1 troy oz = 31.1034768g -> Indian MCX standard is per 1 kg
      return { label: "per 1 kg (India)", value: inr * (1000 / 31.1034768) };
    }
    if (c.symbol === "HG=F") {
      // 1 lb = 0.45359237 kg -> Indian MCX standard is per 1 kg
      return { label: "per 1 kg (India)", value: inr / 0.45359237 };
    }
    if (c.symbol === "CL=F" || c.symbol === "BZ=F") {
      // 1 barrel = 158.9873 litres
      return { label: "per litre (India)", value: inr / 158.9873 };
    }
    return { label: `per ${c.unit} (India)`, value: inr };
  }

  return h(
    "div",
    null,
    h(
      "div",
      { className: "page-header" },
      h(
        "div",
        null,
        h("h1", { className: "page-title" }, "Commodities"),
        h(
          "p",
          { className: "page-subtitle" },
          `Gold, Silver, Crude Oil, Brent Crude, Natural Gas & Copper · INR default with Indian units & USD quotes (1 USD = ₹${fxRate.toFixed(2)})`
        )
      ),
      h(
        "div",
        { style: { display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" } },
        h(
          "div",
          { className: "segmented" },
          ["INR", "USD"].map((cur) =>
            h(
              "button",
              {
                key: cur,
                type: "button",
                className: currency === cur ? "active" : "",
                onClick: () => setCurrency(cur),
              },
              cur === "INR" ? "INR (₹)" : "USD ($)"
            )
          )
        ),
        h(
          "button",
          {
            type: "button",
            className: "btn btn-secondary",
            disabled: loading,
            onClick: () => loadCommodities(true),
          },
          loading ? "Syncing..." : "↻ Refresh"
        )
      )
    ),

    // Category filter pills
    h(
      "div",
      { style: { display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 } },
      categories.map((cat) =>
        h(
          "button",
          {
            key: cat,
            type: "button",
            className: `btn btn-sm ${selectedCategory === cat ? "btn-primary" : "btn-secondary"}`,
            onClick: () => setSelectedCategory(cat),
          },
          cat
        )
      )
    ),

    // Cards Grid
    h(
      "div",
      {
        style: {
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(310px, 1fr))",
          gap: 14,
          marginBottom: 20,
        },
      },
      visible.map((c) => {
        const isInr = currency === "INR";
        const price = isInr ? c.priceInr : c.priceUsd;
        const prev = isInr ? c.prevCloseInr : c.prevCloseUsd;
        const chg = isInr ? c.changeInr : c.changeUsd;
        const pct = Number(c.changePercent || 0);
        const isUp = pct >= 0;
        const indianQuote = getIndianUnitQuote(c);

        return h(
          "div",
          { key: c.symbol, className: "card", style: { padding: 18 } },
          h(
            "div",
            { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 } },
            h(
              "div",
              null,
              h("div", { style: { fontWeight: 700, fontSize: 16 } }, c.name),
              h("div", { className: "text-muted", style: { fontSize: 12 } }, `${c.symbol} · per ${c.unit}`)
            ),
            h("span", { className: "pill-badge pill-neutral" }, c.category)
          ),
          h(
            "div",
            { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 8 } },
            h(
              "div",
              { className: "mono", style: { fontSize: 22, fontWeight: 700 } },
              formatCommodityVal(price, isInr)
            ),
            h(
              "span",
              { className: `pill-badge ${isUp ? "pill-gain" : "pill-loss"} mono` },
              `${isUp ? "+" : ""}${pct.toFixed(2)}%`
            )
          ),
          // Indian Unit + USD Price Strip (always visible)
          h(
            "div",
            {
              style: {
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 8,
                marginTop: 12,
                padding: "8px 10px",
                borderRadius: 8,
                background: "var(--surface-muted, #f8fafc)",
                fontSize: 12,
              },
            },
            h(
              "div",
              null,
              h("div", { className: "text-muted", style: { fontSize: 11 } }, indianQuote.label),
              h("div", { className: "mono", style: { fontWeight: 600 } }, formatCommodityVal(indianQuote.value, true))
            ),
            h(
              "div",
              { style: { textAlign: "right" } },
              h("div", { className: "text-muted", style: { fontSize: 11 } }, `USD / ${c.unit}`),
              h("div", { className: "mono", style: { fontWeight: 600 } }, formatCommodityVal(c.priceUsd, false))
            )
          ),
          h(
            "div",
            {
              style: {
                display: "flex",
                justifyContent: "space-between",
                marginTop: 10,
                paddingTop: 10,
                borderTop: "1px solid var(--border-color, #e5e7eb)",
                fontSize: 12.5,
              },
            },
            h("span", { className: "text-muted" }, `Prev Close: ${formatCommodityVal(prev, isInr)}`),
            h(
              "span",
              { className: `mono ${isUp ? "text-gain" : "text-loss"}` },
              `${isUp ? "+" : ""}${formatCommodityVal(chg, isInr)}`
            )
          )
        );
      })
    )
  );
};
