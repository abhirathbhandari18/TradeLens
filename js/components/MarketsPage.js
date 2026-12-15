/**
 * TradeLens — Markets Page (NSE, BSE, or US/NASDAQ)
 * Dedicated exchange directory with category/sector filters, sorting, and one-click chart navigation.
 */

window.MarketsPage = function MarketsPage({
  exchangeFilter = "NSE",
  watchlist,
  onToggleWatchlist,
  onOpenChart,
  settings,
  onShowToast,
}) {
  const h = React.createElement;
  const [filterText, setFilterText] = React.useState("");
  const [selectedSector, setSelectedSector] = React.useState("All");
  const [sortBy, setSortBy] = React.useState("default");
  const [, setTick] = React.useState(0);
  const [usStatus, setUsStatus] = React.useState(() => window.TradeLensData.getUsMarketStatus());
  const [nseStatus, setNseStatus] = React.useState(() => window.TradeLensData.getNseMarketStatus());

  React.useEffect(() => {
    setSelectedSector("All");
    setFilterText("");
  }, [exchangeFilter]);

  React.useEffect(() => {
    const tId = window.setInterval(() => {
      setUsStatus(window.TradeLensData.getUsMarketStatus());
      setNseStatus(window.TradeLensData.getNseMarketStatus());
    }, 1000);
    return () => window.clearInterval(tId);
  }, []);

  // Auto-refresh NSE, BSE & US stocks every 1.8 seconds
  React.useEffect(() => {
    let active = true;
    const refreshAll = async () => {
      try {
        await Promise.all([
          window.TradeLensAPI.fetchAllStocks(),
          window.TradeLensAPI.fetchAllUsStocks(),
        ]);
        if (active) setTick((t) => t + 1);
      } catch {
        // Keep current prices if fetch fails
      }
    };
    refreshAll();
    const pollId = window.setInterval(refreshAll, 1800);
    return () => {
      active = false;
      window.clearInterval(pollId);
    };
  }, []);

  async function handleRefreshAllClick() {
    await Promise.all([
      window.TradeLensAPI.fetchAllStocks(),
      window.TradeLensAPI.fetchAllUsStocks(),
    ]);
    setTick((t) => t + 1);
    if (onShowToast) {
      onShowToast(`Refreshed ${exchangeFilter === "US" ? "US (NASDAQ & NYSE)" : exchangeFilter} stock prices`);
    }
  }

  async function handleRefreshStock(e, symbol, exchange) {
    e.stopPropagation();
    const fresh = await window.TradeLensAPI.fetchLiveQuote(symbol);
    setTick((t) => t + 1);
    if (onShowToast) {
      onShowToast(`${symbol}: ${window.TradeLensData.formatStockPrice(fresh.price, exchange)}`);
    }
  }

  const exchangeStocks =
    exchangeFilter === "US"
      ? (window.TradeLensData.US_STOCKS || [])
      : (window.TradeLensData.STOCKS || []).filter((s) =>
          exchangeFilter === "All" ? true : s.exchange === exchangeFilter
        );
  const sectors = ["All", ...Array.from(new Set(exchangeStocks.map((s) => s.sector)))];

  let visibleStocks = exchangeStocks.filter((s) => {
    const matchesSector = selectedSector === "All" || s.sector === selectedSector;
    const q = filterText.trim().toLowerCase();
    const matchesQuery =
      !q || s.symbol.toLowerCase().includes(q) || s.name.toLowerCase().includes(q);
    return matchesSector && matchesQuery;
  });

  if (sortBy === "gainers") {
    visibleStocks = [...visibleStocks].sort((a, b) => b.changePercent - a.changePercent);
  } else if (sortBy === "losers") {
    visibleStocks = [...visibleStocks].sort((a, b) => a.changePercent - b.changePercent);
  } else if (sortBy === "price") {
    visibleStocks = [...visibleStocks].sort((a, b) => b.price - a.price);
  }

  function MiniSparkline({ symbol, price, isUp }) {
    const pts = window.TradeLensData.generateSeries(symbol, price, "1W").slice(-16);
    const vals = pts.map((p) => p.close);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const range = max - min || 1;
    const d = pts
      .map((p, i) => {
        const x = (i / (pts.length - 1)) * 78;
        const y = 22 - ((p.close - min) / range) * 18;
        return `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(" ");

    return h(
      "svg",
      { width: 82, height: 26, viewBox: "0 0 82 26" },
      h("path", {
        d,
        fill: "none",
        stroke: isUp ? "#15803d" : "#dc2626",
        strokeWidth: 1.75,
        strokeLinecap: "round",
      })
    );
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
        h("h1", { className: "page-title" },
          exchangeFilter === "NSE" ? "NSE Stocks" : exchangeFilter === "BSE" ? "BSE Stocks" : exchangeFilter === "US" ? "US Stocks (NASDAQ & NYSE)" : "All Stocks"
        ),
        h(
          "p",
          { className: "page-subtitle" },
          exchangeFilter === "US"
            ? `Browse ${exchangeStocks.length} listed US stocks · ${usStatus.label} (09:30–16:00 ET, Mon–Fri)`
            : `Browse ${exchangeStocks.length} listed ${exchangeFilter} stocks · ${nseStatus.label} (09:15–15:30 IST, Mon–Fri)`
        )
      ),
      h(
        "div",
        { style: { display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" } },
        h("input", {
          className: "input",
          style: { width: 220 },
          placeholder: "Filter by name or symbol...",
          value: filterText,
          onChange: (e) => setFilterText(e.target.value),
        }),
        h(
          "select",
          {
            className: "select",
            style: { width: 165 },
            value: sortBy,
            onChange: (e) => setSortBy(e.target.value),
          },
          h("option", { value: "default" }, "Sort: Default"),
          h("option", { value: "gainers" }, "Top Gainers"),
          h("option", { value: "losers" }, "Top Losers"),
          h("option", { value: "price" }, "Highest Price")
        ),
        h(
          "button",
          {
            type: "button",
            className: "btn btn-secondary",
            onClick: handleRefreshAllClick,
          },
          "↻ Refresh All"
        )
      )
    ),

    // Category / Sector Filter Pills
    h(
      "div",
      { style: { display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16, alignItems: "center" } },
      sectors.map((sec) =>
        h(
          "button",
          {
            key: sec,
            type: "button",
            className: `btn btn-sm ${selectedSector === sec ? "btn-primary" : "btn-secondary"}`,
            onClick: () => setSelectedSector(sec),
          },
          sec
        )
      )
    ),

    // Stocks Table
    h(
      "div",
      { className: "card" },
      h(
        "div",
        { className: "card-header" },
        h("h2", { className: "card-title" }, `${exchangeFilter === "US" ? "NASDAQ & NYSE" : exchangeFilter} Equity Screener`),
        h("span", { className: "text-muted", style: { fontSize: "12.5px" } }, `Showing ${visibleStocks.length} of ${exchangeStocks.length} stocks`)
      ),
      h(
        "div",
        { className: "table-wrap" },
        h(
          "table",
          { className: "data-table" },
          h(
            "thead",
            null,
            h(
              "tr",
              null,
              h("th", null, "Stock"),
              h("th", null, "Sector"),
              h("th", null, "7D Trend"),
              h("th", null, "LTP"),
              h("th", null, "Day Change"),
              h("th", null, "Day High / Low"),
              h("th", null, "Volume"),
              h("th", null, "Mkt Cap"),
              h("th", null, "P/E"),
              h("th", { style: { textAlign: "right" } }, "Watchlist")
            )
          ),
          h(
            "tbody",
            null,
            visibleStocks.map((stock) => {
              const up = stock.change >= 0;
              const isWatched = watchlist.some((w) => w.symbol === stock.symbol);
              return h(
                "tr",
                {
                  key: stock.symbol,
                  style: { cursor: "pointer" },
                  onClick: () => onOpenChart(stock.symbol),
                },
                h(
                  "td",
                  null,
                  h(
                    "div",
                    { style: { display: "flex", alignItems: "center", gap: 6 } },
                    h("span", { style: { fontWeight: 600 } }, stock.symbol),
                    h("span", { className: "stock-exchange" }, stock.exchange || "NSE")
                  ),
                  h("div", { className: "text-muted", style: { fontSize: "12px" } }, stock.name)
                ),
                h("td", { className: "text-muted", style: { fontSize: "12.5px" } }, stock.sector),
                h("td", null, h(MiniSparkline, { symbol: stock.symbol, price: stock.price, isUp: up })),
                h(
                  "td",
                  { className: "mono", style: { fontWeight: 600 } },
                  window.TradeLensData.formatStockPrice(stock.price, stock.exchange)
                ),
                h(
                  "td",
                  null,
                  h(
                    "span",
                    { className: `pill-badge ${up ? "pill-gain" : "pill-loss"}` },
                    `${up ? "+" : ""}${stock.changePercent.toFixed(2)}%`
                  )
                ),
                h(
                  "td",
                  { className: "mono text-muted", style: { fontSize: "12px" } },
                  `${window.TradeLensData.formatStockPrice(stock.high, stock.exchange)} / ${window.TradeLensData.formatStockPrice(stock.low, stock.exchange)}`
                ),
                h("td", { className: "mono" }, stock.volume),
                h("td", { className: "mono" }, stock.marketCap),
                h("td", { className: "mono" }, stock.peRatio),
                h(
                  "td",
                  { style: { textAlign: "right", whiteSpace: "nowrap" } },
                  h(
                    "button",
                    {
                      type: "button",
                      className: "btn btn-secondary btn-sm",
                      style: { marginRight: 6 },
                      onClick: (e) => handleRefreshStock(e, stock.symbol, stock.exchange),
                    },
                    "↻ Live"
                  ),
                  h(
                    "button",
                    {
                      type: "button",
                      className: isWatched ? "btn btn-secondary btn-sm" : "btn btn-primary btn-sm",
                      onClick: (e) => {
                        e.stopPropagation();
                        onToggleWatchlist(stock.symbol);
                      },
                    },
                    isWatched ? "★ Watching" : "☆ Watch"
                  )
                )
              );
            })
          )
        )
      )
    )
  );
};

