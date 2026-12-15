/**
 * TradeLens — Mutual Funds Page
 * Displays 20 top Indian mutual funds with verified AMFI categories,
 * clickable Fund Detail page with live mfapi.in historical NAV chart,
 * Buy/Sell (Lumpsum), Start SIP, and interactive Return Calculator.
 */

window.MutualFundsPage = function MutualFundsPage({
  cashBalance,
  onAddFunds,
  onWithdrawFunds,
  onShowToast,
}) {
  const h = React.createElement;
  const [funds, setFunds] = React.useState(() => window.TradeLensData.MUTUAL_FUNDS || []);
  const [selectedCategory, setSelectedCategory] = React.useState("All");
  const [filterText, setFilterText] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  // Detail view state
  const [selectedFund, setSelectedFund] = React.useState(null);
  const [historyData, setHistoryData] = React.useState([]);
  const [historyLoading, setHistoryLoading] = React.useState(false);
  const [timeframe, setTimeframe] = React.useState("1Y");
  const [chartHoverIdx, setChartHoverIdx] = React.useState(null);

  // Holdings & SIPs persisted locally
  const [mfHoldings, setMfHoldings] = React.useState(() => {
    try {
      return JSON.parse(localStorage.getItem("tradelens_mf_holdings") || "{}");
    } catch {
      return {};
    }
  });
  const [mfSips, setMfSips] = React.useState(() => {
    try {
      return JSON.parse(localStorage.getItem("tradelens_mf_sips") || "[]");
    } catch {
      return [];
    }
  });

  // Order / SIP form state
  const [tradeTab, setTradeTab] = React.useState("BUY"); // BUY | SELL | SIP
  const [orderAmount, setOrderAmount] = React.useState("5000");
  const [sellUnits, setSellUnits] = React.useState("");
  const [sipAmount, setSipAmount] = React.useState("2500");
  const [sipDay, setSipDay] = React.useState("5");
  const [sipYears, setSipYears] = React.useState("5");

  // Return Calculator state
  const [calcMode, setCalcMode] = React.useState("SIP"); // SIP | LUMPSUM
  const [calcAmount, setCalcAmount] = React.useState(5000);
  const [calcRate, setCalcRate] = React.useState(14);
  const [calcYears, setCalcYears] = React.useState(5);

  const loadFunds = React.useCallback(async (showMsg = false) => {
    setLoading(true);
    try {
      const list = await window.TradeLensAPI.fetchMutualFunds();
      if (Array.isArray(list) && list.length > 0) {
        setFunds([...list]);
      }
      if (showMsg && onShowToast) {
        onShowToast("Loaded latest daily Mutual Fund NAVs");
      }
    } finally {
      setLoading(false);
    }
  }, [onShowToast]);

  React.useEffect(() => {
    loadFunds(false);
  }, [loadFunds]);

  function saveHoldings(next) {
    setMfHoldings(next);
    try {
      localStorage.setItem("tradelens_mf_holdings", JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }

  function saveSips(next) {
    setMfSips(next);
    try {
      localStorage.setItem("tradelens_mf_sips", JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }

  async function openFundDetail(fund) {
    setSelectedFund(fund);
    setTradeTab("BUY");
    setOrderAmount("5000");
    setSellUnits("");
    setHistoryData([]);
    setHistoryLoading(true);
    try {
      const res = await window.TradeLensAPI.fetchMutualFundHistory(fund.schemeCode);
      const raw = res && Array.isArray(res.data) ? res.data : [];
      // Parse DD-MM-YYYY -> Date & numeric NAV, sorted oldest -> newest
      const parsed = raw
        .map((item) => {
          const parts = String(item.date || "").split("-");
          if (parts.length !== 3) return null;
          const dt = new Date(`${parts[2]}-${parts[1]}-${parts[0]}T00:00:00`);
          const val = Number(item.nav);
          if (Number.isNaN(dt.getTime()) || Number.isNaN(val) || val <= 0) return null;
          return { dateStr: item.date, time: dt.getTime(), nav: val };
        })
        .filter(Boolean)
        .reverse();
      setHistoryData(parsed);

      // Pre-fill calculator expected return from online 1Y or 3Y CAGR if available
      if (parsed.length > 30) {
        const latest = parsed[parsed.length - 1];
        const oneYearAgo = latest.time - 365 * 86400 * 1000;
        const p1y = parsed.find((p) => p.time >= oneYearAgo) || parsed[0];
        const yearsSpan = Math.max(0.25, (latest.time - p1y.time) / (365 * 86400 * 1000));
        const cagr = (Math.pow(latest.nav / p1y.nav, 1 / yearsSpan) - 1) * 100;
        if (Number.isFinite(cagr) && cagr > 1 && cagr < 60) {
          setCalcRate(Number(cagr.toFixed(1)));
        }
      }
    } catch {
      setHistoryData([]);
    } finally {
      setHistoryLoading(false);
    }
  }

  async function handleBuyLumpsum() {
    const amt = Number(orderAmount);
    if (!amt || amt < 100) {
      if (onShowToast) onShowToast("Minimum investment amount is ₹100");
      return;
    }
    if (typeof cashBalance === "number" && amt > cashBalance) {
      if (onShowToast) onShowToast("Insufficient margin balance. Deposit funds in Portfolio.");
      return;
    }
    const nav = Number(selectedFund.nav);
    const units = amt / nav;
    if (onWithdrawFunds) {
      await onWithdrawFunds(amt);
    }
    const existing = mfHoldings[selectedFund.schemeCode] || {
      schemeCode: selectedFund.schemeCode,
      schemeName: selectedFund.schemeName,
      units: 0,
      invested: 0,
    };
    const next = {
      ...mfHoldings,
      [selectedFund.schemeCode]: {
        ...existing,
        units: Number((existing.units + units).toFixed(4)),
        invested: Number((existing.invested + amt).toFixed(2)),
      },
    };
    saveHoldings(next);
    if (onShowToast) {
      onShowToast(`Bought ${units.toFixed(3)} units of ${selectedFund.schemeName} (₹${amt.toLocaleString("en-IN")})`);
    }
  }

  async function handleSellLumpsum() {
    const existing = mfHoldings[selectedFund.schemeCode];
    const ownedUnits = existing ? Number(existing.units) : 0;
    const unitsToSell = Number(sellUnits);
    if (!unitsToSell || unitsToSell <= 0) {
      if (onShowToast) onShowToast("Enter valid units to redeem");
      return;
    }
    if (unitsToSell > ownedUnits + 0.0001) {
      if (onShowToast) onShowToast(`You only hold ${ownedUnits.toFixed(4)} units`);
      return;
    }
    const nav = Number(selectedFund.nav);
    const proceeds = Number((unitsToSell * nav).toFixed(2));
    if (onAddFunds) {
      await onAddFunds(proceeds);
    }
    const remainingUnits = Math.max(0, Number((ownedUnits - unitsToSell).toFixed(4)));
    const next = { ...mfHoldings };
    if (remainingUnits <= 0.0001) {
      delete next[selectedFund.schemeCode];
    } else {
      const ratio = remainingUnits / ownedUnits;
      next[selectedFund.schemeCode] = {
        ...existing,
        units: remainingUnits,
        invested: Number((existing.invested * ratio).toFixed(2)),
      };
    }
    saveHoldings(next);
    setSellUnits("");
    if (onShowToast) {
      onShowToast(`Redeemed ${unitsToSell.toFixed(3)} units for ₹${proceeds.toLocaleString("en-IN")}`);
    }
  }

  async function handleStartSip() {
    const amt = Number(sipAmount);
    if (!amt || amt < 500) {
      if (onShowToast) onShowToast("Minimum monthly SIP amount is ₹500");
      return;
    }
    if (typeof cashBalance === "number" && amt > cashBalance) {
      if (onShowToast) onShowToast("Insufficient margin for 1st SIP installment.");
      return;
    }
    const nav = Number(selectedFund.nav);
    const firstUnits = amt / nav;
    if (onWithdrawFunds) {
      await onWithdrawFunds(amt);
    }
    const existing = mfHoldings[selectedFund.schemeCode] || {
      schemeCode: selectedFund.schemeCode,
      schemeName: selectedFund.schemeName,
      units: 0,
      invested: 0,
    };
    saveHoldings({
      ...mfHoldings,
      [selectedFund.schemeCode]: {
        ...existing,
        units: Number((existing.units + firstUnits).toFixed(4)),
        invested: Number((existing.invested + amt).toFixed(2)),
      },
    });
    const newSip = {
      id: "SIP-" + Date.now(),
      schemeCode: selectedFund.schemeCode,
      schemeName: selectedFund.schemeName,
      amount: amt,
      day: Number(sipDay),
      years: Number(sipYears),
      startedAt: new Date().toLocaleDateString("en-IN"),
    };
    saveSips([newSip, ...mfSips]);
    if (onShowToast) {
      onShowToast(`SIP started: ₹${amt.toLocaleString("en-IN")}/month on ${sipDay}th of every month`);
    }
  }

  function handleCancelSip(sipId) {
    saveSips(mfSips.filter((s) => s.id !== sipId));
    if (onShowToast) onShowToast("SIP cancelled");
  }

  // DETAIL VIEW
  if (selectedFund) {
    const isUp = Number(selectedFund.changePercent || 0) >= 0;
    const owned = mfHoldings[selectedFund.schemeCode];
    const ownedUnits = owned ? Number(owned.units) : 0;
    const currentValue = ownedUnits * Number(selectedFund.nav);

    // Slice historical NAV points based on timeframe
    const nowMs = historyData.length > 0 ? historyData[historyData.length - 1].time : Date.now();
    const tfDays = timeframe === "1M" ? 30 : timeframe === "6M" ? 182 : timeframe === "1Y" ? 365 : timeframe === "3Y" ? 1095 : 99999;
    const cutoff = nowMs - tfDays * 86400 * 1000;
    const chartPts = historyData.filter((p) => p.time >= cutoff);
    const sampled = chartPts.length > 120
      ? chartPts.filter((_, i) => i % Math.ceil(chartPts.length / 120) === 0 || i === chartPts.length - 1)
      : chartPts;

    // Performance stats from real online AMFI data
    const calcCagr = (days) => {
      if (historyData.length < 10) return null;
      const latest = historyData[historyData.length - 1];
      const targetTime = latest.time - days * 86400 * 1000;
      if (historyData[0].time > targetTime + 30 * 86400 * 1000) return null;
      const base = historyData.find((p) => p.time >= targetTime) || historyData[0];
      const yrs = Math.max(0.1, (latest.time - base.time) / (365 * 86400 * 1000));
      return (Math.pow(latest.nav / base.nav, 1 / yrs) - 1) * 100;
    };
    const cagr1Y = calcCagr(365);
    const cagr3Y = calcCagr(1095);
    const tfReturn = sampled.length >= 2
      ? ((sampled[sampled.length - 1].nav - sampled[0].nav) / sampled[0].nav) * 100
      : null;

    // Interactive SVG Chart geometry
    const chartW = 720;
    const chartH = 260;
    const padL = 12;
    const padR = 72;
    const padT = 16;
    const padB = 28;
    const plotW = chartW - padL - padR;
    const plotH = chartH - padT - padB;

    let svgPath = "";
    let svgArea = "";
    let minNav = 0;
    let maxNav = 0;
    let yTicks = [];
    let xTickIndices = [];
    let coords = [];
    if (sampled.length >= 2) {
      const vals = sampled.map((p) => p.nav);
      const rawMin = Math.min(...vals);
      const rawMax = Math.max(...vals);
      const pad = (rawMax - rawMin) * 0.08 || rawMax * 0.02 || 1;
      minNav = rawMin - pad;
      maxNav = rawMax + pad;
      const range = maxNav - minNav || 1;
      coords = sampled.map((p, i) => {
        const x = padL + (i / (sampled.length - 1)) * plotW;
        const y = padT + (1 - (p.nav - minNav) / range) * plotH;
        return [x, y];
      });
      svgPath = coords.map((pt, i) => `${i === 0 ? "M" : "L"} ${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`).join(" ");
      svgArea = `${svgPath} L ${coords[coords.length - 1][0].toFixed(1)} ${(padT + plotH).toFixed(1)} L ${coords[0][0].toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;
      yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
        val: maxNav - t * (maxNav - minNav),
        y: padT + t * plotH,
      }));
      xTickIndices = sampled.length > 4
        ? [0, Math.floor((sampled.length - 1) * 0.25), Math.floor((sampled.length - 1) * 0.5), Math.floor((sampled.length - 1) * 0.75), sampled.length - 1]
        : sampled.map((_, i) => i);
    }
    const activeHoverIdx = chartHoverIdx !== null && sampled[chartHoverIdx] ? chartHoverIdx : sampled.length - 1;
    const activeNavPt = sampled[activeHoverIdx] || null;
    const activeCoord = coords[activeHoverIdx] || null;

    // Return Calculator math
    const r = Number(calcRate) || 0;
    const yrs = Math.max(1, Number(calcYears) || 1);
    const amt = Math.max(500, Number(calcAmount) || 500);
    let investedTotal = 0;
    let totalValue = 0;
    if (calcMode === "SIP") {
      const months = yrs * 12;
      const i = r / 12 / 100;
      investedTotal = amt * months;
      totalValue = i > 0 ? amt * ((Math.pow(1 + i, months) - 1) / i) * (1 + i) : investedTotal;
    } else {
      investedTotal = amt;
      totalValue = amt * Math.pow(1 + r / 100, yrs);
    }
    const estReturns = Math.max(0, totalValue - investedTotal);
    const investedPct = totalValue > 0 ? (investedTotal / totalValue) * 100 : 50;

    const fundSips = mfSips.filter((s) => s.schemeCode === selectedFund.schemeCode);

    return h(
      "div",
      null,
      h(
        "div",
        { style: { marginBottom: 14, display: "flex", justifyContent: "space-between", alignItems: "center" } },
        h(
          "button",
          {
            type: "button",
            className: "btn btn-secondary btn-sm",
            onClick: () => setSelectedFund(null),
          },
          "← Back to Mutual Funds"
        ),
        h("span", { className: "pill-badge pill-neutral mono" }, `AMFI Code: ${selectedFund.schemeCode}`)
      ),

      // Header Card
      h(
        "div",
        { className: "card", style: { padding: 20, marginBottom: 16 } },
        h(
          "div",
          { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 } },
          h(
            "div",
            null,
            h("div", { style: { display: "flex", gap: 8, alignItems: "center", marginBottom: 6 } },
              h("span", { className: "pill-badge pill-neutral" }, selectedFund.category),
              h("span", { className: "text-muted", style: { fontSize: 13 } }, selectedFund.fundHouse)
            ),
            h("h1", { style: { fontSize: 21, fontWeight: 700, margin: 0 } }, selectedFund.schemeName)
          ),
          h(
            "div",
            { style: { textAlign: "right" } },
            h("div", { className: "mono", style: { fontSize: 26, fontWeight: 700 } }, `₹${Number(selectedFund.nav).toFixed(4)}`),
            h(
              "div",
              { className: `mono ${isUp ? "text-gain" : "text-loss"}`, style: { fontSize: 13 } },
              `${isUp ? "+" : ""}${Number(selectedFund.change || 0).toFixed(4)} (${isUp ? "+" : ""}${Number(selectedFund.changePercent || 0).toFixed(2)}%) · NAV Date: ${selectedFund.navDate}`
            )
          )
        ),

        // Key metrics strip
        h(
          "div",
          {
            style: {
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
              gap: 12,
              marginTop: 16,
              paddingTop: 14,
              borderTop: "1px solid var(--border-color, #e5e7eb)",
            },
          },
          h("div", null,
            h("div", { className: "text-muted", style: { fontSize: 12 } }, "1Y Return (CAGR)"),
            h("div", { className: `mono ${cagr1Y != null && cagr1Y >= 0 ? "text-gain" : ""}`, style: { fontWeight: 600, fontSize: 15 } },
              cagr1Y != null ? `${cagr1Y >= 0 ? "+" : ""}${cagr1Y.toFixed(2)}% p.a.` : "—"
            )
          ),
          h("div", null,
            h("div", { className: "text-muted", style: { fontSize: 12 } }, "3Y Return (CAGR)"),
            h("div", { className: `mono ${cagr3Y != null && cagr3Y >= 0 ? "text-gain" : ""}`, style: { fontWeight: 600, fontSize: 15 } },
              cagr3Y != null ? `${cagr3Y >= 0 ? "+" : ""}${cagr3Y.toFixed(2)}% p.a.` : "—"
            )
          ),
          h("div", null,
            h("div", { className: "text-muted", style: { fontSize: 12 } }, `${timeframe} Absolute`),
            h("div", { className: `mono ${tfReturn != null && tfReturn >= 0 ? "text-gain" : "text-loss"}`, style: { fontWeight: 600, fontSize: 15 } },
              tfReturn != null ? `${tfReturn >= 0 ? "+" : ""}${tfReturn.toFixed(2)}%` : "—"
            )
          ),
          h("div", null,
            h("div", { className: "text-muted", style: { fontSize: 12 } }, "Your Holdings"),
            h("div", { className: "mono", style: { fontWeight: 600, fontSize: 15 } },
              ownedUnits > 0 ? `${ownedUnits.toFixed(3)} units (₹${currentValue.toLocaleString("en-IN", { maximumFractionDigits: 0 })})` : "0 units"
            )
          )
        )
      ),

      // NAV History Chart Card (Interactive with Hover Crosshair & Gridlines)
      h(
        "div",
        { className: "card", style: { padding: 18, marginBottom: 16 } },
        h(
          "div",
          { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, flexWrap: "wrap", gap: 8 } },
          h(
            "div",
            { style: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" } },
            h("div", { style: { fontWeight: 600, fontSize: 15 } }, "Historical NAV Performance (Live AMFI Data)"),
            tfReturn !== null &&
              h(
                "span",
                { className: `pill-badge ${tfReturn >= 0 ? "pill-gain" : "pill-loss"} mono` },
                `${timeframe}: ${tfReturn >= 0 ? "+" : ""}${tfReturn.toFixed(2)}%`
              )
          ),
          h(
            "div",
            { className: "segmented" },
            ["1M", "6M", "1Y", "3Y", "ALL"].map((tf) =>
              h(
                "button",
                {
                  key: tf,
                  type: "button",
                  className: timeframe === tf ? "active" : "",
                  onClick: () => {
                    setTimeframe(tf);
                    setChartHoverIdx(null);
                  },
                },
                tf
              )
            )
          )
        ),
        activeNavPt &&
          h(
            "div",
            { style: { display: "flex", gap: 16, fontSize: 12.5, marginBottom: 8 }, className: "mono text-muted" },
            h("span", null, `Date: ${activeNavPt.dateStr}`),
            h("span", { style: { color: "var(--text-primary, #111827)", fontWeight: 600 } }, `NAV: ₹${activeNavPt.nav.toFixed(4)}`)
          ),
        historyLoading
          ? h("div", { className: "text-muted", style: { padding: "48px 0", textAlign: "center" } }, "Loading historical NAVs from mfapi.in...")
          : sampled.length < 2
          ? h("div", { className: "text-muted", style: { padding: "48px 0", textAlign: "center" } }, "Historical NAV data unavailable offline.")
          : h(
              "div",
              null,
              h(
                "svg",
                {
                  viewBox: `0 0 ${chartW} ${chartH}`,
                  style: { width: "100%", height: "auto", maxHeight: 280, display: "block", cursor: "crosshair" },
                  onMouseMove: (e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const relX = ((e.clientX - rect.left) / rect.width) * chartW;
                    const clamped = Math.max(padL, Math.min(padL + plotW, relX));
                    const idx = Math.round(((clamped - padL) / plotW) * (sampled.length - 1));
                    setChartHoverIdx(Math.max(0, Math.min(sampled.length - 1, idx)));
                  },
                  onMouseLeave: () => setChartHoverIdx(null),
                },
                // Horizontal gridlines + Y-axis labels
                yTicks.map((t, i) =>
                  h(
                    "g",
                    { key: i },
                    h("line", {
                      x1: padL,
                      y1: t.y,
                      x2: padL + plotW,
                      y2: t.y,
                      stroke: "#e5e7eb",
                      strokeDasharray: "3 3",
                    }),
                    h(
                      "text",
                      {
                        x: padL + plotW + 8,
                        y: t.y + 4,
                        fontSize: 11,
                        fill: "#6b7280",
                        fontFamily: "monospace",
                      },
                      `₹${t.val.toFixed(2)}`
                    )
                  )
                ),
                // Area + Line
                h("path", { d: svgArea, fill: (tfReturn || 0) >= 0 ? "rgba(21,128,61,0.12)" : "rgba(220,38,38,0.12)" }),
                h("path", { d: svgPath, fill: "none", stroke: (tfReturn || 0) >= 0 ? "#15803d" : "#dc2626", strokeWidth: 2.2 }),
                // X-axis date ticks
                xTickIndices.map((idx) =>
                  h(
                    "text",
                    {
                      key: idx,
                      x: coords[idx] ? coords[idx][0] : padL,
                      y: chartH - 6,
                      fontSize: 10.5,
                      fill: "#6b7280",
                      textAnchor: idx === 0 ? "start" : idx === sampled.length - 1 ? "end" : "middle",
                      fontFamily: "monospace",
                    },
                    sampled[idx] ? sampled[idx].dateStr : ""
                  )
                ),
                // Hover crosshair + dot
                activeCoord &&
                  h(
                    "g",
                    null,
                    h("line", {
                      x1: activeCoord[0],
                      y1: padT,
                      x2: activeCoord[0],
                      y2: padT + plotH,
                      stroke: "#9ca3af",
                      strokeDasharray: "3 3",
                    }),
                    h("circle", {
                      cx: activeCoord[0],
                      cy: activeCoord[1],
                      r: 4.5,
                      fill: (tfReturn || 0) >= 0 ? "#15803d" : "#dc2626",
                      stroke: "#ffffff",
                      strokeWidth: 2,
                    })
                  )
              )
            )
      ),

      // 2-column grid: Buy/Sell/SIP + Return Calculator
      h(
        "div",
        { style: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 } },

        // Left: Buy / Sell / Start SIP
        h(
          "div",
          { className: "card", style: { padding: 18 } },
          h(
            "div",
            { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 } },
            h("div", { style: { fontWeight: 700, fontSize: 15 } }, "Invest / Redeem / SIP"),
            h("span", { className: "text-muted mono", style: { fontSize: 12 } },
              `Margin: ₹${Number(cashBalance || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`
            )
          ),
          h(
            "div",
            { className: "segmented", style: { marginBottom: 14, width: "100%" } },
            [
              { id: "BUY", label: "Buy Lumpsum" },
              { id: "SELL", label: "Redeem (Sell)" },
              { id: "SIP", label: "Start SIP" },
            ].map((t) =>
              h(
                "button",
                {
                  key: t.id,
                  type: "button",
                  className: tradeTab === t.id ? "active" : "",
                  style: { flex: 1 },
                  onClick: () => setTradeTab(t.id),
                },
                t.label
              )
            )
          ),

          tradeTab === "BUY" &&
            h(
              "div",
              null,
              h("label", { className: "text-muted", style: { fontSize: 12.5, display: "block", marginBottom: 6 } }, "Investment Amount (₹)"),
              h("input", {
                className: "input mono",
                type: "number",
                min: 100,
                value: orderAmount,
                onChange: (e) => setOrderAmount(e.target.value),
              }),
              h(
                "div",
                { style: { display: "flex", gap: 6, marginTop: 8, marginBottom: 12, flexWrap: "wrap" } },
                [1000, 5000, 10000, 25000].map((preset) =>
                  h(
                    "button",
                    {
                      key: preset,
                      type: "button",
                      className: "btn btn-secondary btn-sm",
                      onClick: () => setOrderAmount(String(preset)),
                    },
                    `+₹${preset.toLocaleString("en-IN")}`
                  )
                )
              ),
              h("div", { className: "text-muted mono", style: { fontSize: 12.5, marginBottom: 12 } },
                `Est. Units @ ₹${Number(selectedFund.nav).toFixed(2)}: ${((Number(orderAmount) || 0) / Number(selectedFund.nav)).toFixed(4)}`
              ),
              h(
                "button",
                { type: "button", className: "btn btn-primary", style: { width: "100%" }, onClick: handleBuyLumpsum },
                "Buy Mutual Fund"
              )
            ),

          tradeTab === "SELL" &&
            h(
              "div",
              null,
              h("div", { className: "text-muted", style: { fontSize: 12.5, marginBottom: 8 } },
                `Available to redeem: ${ownedUnits.toFixed(4)} units (₹${currentValue.toLocaleString("en-IN", { maximumFractionDigits: 2 })})`
              ),
              h("label", { className: "text-muted", style: { fontSize: 12.5, display: "block", marginBottom: 6 } }, "Units to Redeem"),
              h(
                "div",
                { style: { display: "flex", gap: 8, marginBottom: 12 } },
                h("input", {
                  className: "input mono",
                  type: "number",
                  step: "0.001",
                  value: sellUnits,
                  placeholder: "0.000",
                  onChange: (e) => setSellUnits(e.target.value),
                }),
                h(
                  "button",
                  {
                    type: "button",
                    className: "btn btn-secondary",
                    onClick: () => setSellUnits(String(ownedUnits)),
                  },
                  "Max"
                )
              ),
              h("div", { className: "text-muted mono", style: { fontSize: 12.5, marginBottom: 12 } },
                `Est. Proceeds: ₹${((Number(sellUnits) || 0) * Number(selectedFund.nav)).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`
              ),
              h(
                "button",
                {
                  type: "button",
                  className: "btn btn-danger",
                  style: { width: "100%" },
                  disabled: ownedUnits <= 0,
                  onClick: handleSellLumpsum,
                },
                "Redeem Units"
              )
            ),

          tradeTab === "SIP" &&
            h(
              "div",
              null,
              h("label", { className: "text-muted", style: { fontSize: 12.5, display: "block", marginBottom: 6 } }, "Monthly SIP Amount (₹)"),
              h("input", {
                className: "input mono",
                type: "number",
                min: 500,
                value: sipAmount,
                onChange: (e) => setSipAmount(e.target.value),
              }),
              h(
                "div",
                { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 10, marginBottom: 12 } },
                h("div", null,
                  h("label", { className: "text-muted", style: { fontSize: 12, display: "block", marginBottom: 4 } }, "SIP Date"),
                  h("select", { className: "select", value: sipDay, onChange: (e) => setSipDay(e.target.value) },
                    ["1", "5", "10", "15", "20", "25"].map((d) => h("option", { key: d, value: d }, `${d}th of month`))
                  )
                ),
                h("div", null,
                  h("label", { className: "text-muted", style: { fontSize: 12, display: "block", marginBottom: 4 } }, "Duration (Years)"),
                  h("input", { className: "input mono", type: "number", min: 1, max: 30, value: sipYears, onChange: (e) => setSipYears(e.target.value) })
                )
              ),
              h(
                "button",
                { type: "button", className: "btn btn-primary", style: { width: "100%" }, onClick: handleStartSip },
                `Start Monthly SIP (₹${Number(sipAmount || 0).toLocaleString("en-IN")})`
              ),
              fundSips.length > 0 &&
                h(
                  "div",
                  { style: { marginTop: 14, paddingTop: 12, borderTop: "1px solid var(--border-color, #e5e7eb)" } },
                  h("div", { style: { fontWeight: 600, fontSize: 13, marginBottom: 8 } }, "Active SIPs in this Fund"),
                  fundSips.map((s) =>
                    h(
                      "div",
                      { key: s.id, style: { display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12.5, marginBottom: 6 } },
                      h("span", { className: "mono" }, `₹${s.amount.toLocaleString("en-IN")}/mo · ${s.day}th · ${s.years}Y`),
                      h("button", { type: "button", className: "btn btn-secondary btn-sm", onClick: () => handleCancelSip(s.id) }, "Cancel")
                    )
                  )
                )
            )
        ),

        // Right: Return Calculator (SIP & Lumpsum)
        h(
          "div",
          { className: "card", style: { padding: 18 } },
          h(
            "div",
            { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 } },
            h("div", { style: { fontWeight: 700, fontSize: 15 } }, "Return Calculator"),
            h(
              "div",
              { className: "segmented" },
              ["SIP", "LUMPSUM"].map((m) =>
                h(
                  "button",
                  {
                    key: m,
                    type: "button",
                    className: calcMode === m ? "active" : "",
                    onClick: () => setCalcMode(m),
                  },
                  m === "SIP" ? "SIP" : "Lumpsum"
                )
              )
            )
          ),
          h(
            "div",
            { style: { marginBottom: 12 } },
            h("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 } },
              h("span", { className: "text-muted" }, calcMode === "SIP" ? "Monthly Investment" : "Total Investment"),
              h("strong", { className: "mono" }, `₹${amt.toLocaleString("en-IN")}`)
            ),
            h("input", {
              type: "range",
              min: 500,
              max: calcMode === "SIP" ? 100000 : 1000000,
              step: 500,
              value: calcAmount,
              style: { width: "100%" },
              onChange: (e) => setCalcAmount(Number(e.target.value)),
            })
          ),
          h(
            "div",
            { style: { marginBottom: 12 } },
            h("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 } },
              h("span", { className: "text-muted" }, "Expected Return Rate (p.a.)"),
              h("strong", { className: "mono" }, `${r.toFixed(1)}%`)
            ),
            h("input", {
              type: "range",
              min: 1,
              max: 35,
              step: 0.5,
              value: calcRate,
              style: { width: "100%" },
              onChange: (e) => setCalcRate(Number(e.target.value)),
            })
          ),
          h(
            "div",
            { style: { marginBottom: 16 } },
            h("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 4 } },
              h("span", { className: "text-muted" }, "Time Period"),
              h("strong", { className: "mono" }, `${yrs} Years`)
            ),
            h("input", {
              type: "range",
              min: 1,
              max: 30,
              step: 1,
              value: calcYears,
              style: { width: "100%" },
              onChange: (e) => setCalcYears(Number(e.target.value)),
            })
          ),

          // Split Bar
          h("div", { style: { height: 10, borderRadius: 99, overflow: "hidden", display: "flex", background: "#e5e7eb", marginBottom: 14 } },
            h("div", { style: { width: `${investedPct.toFixed(1)}%`, background: "#2563eb" } }),
            h("div", { style: { flex: 1, background: "#16a34a" } })
          ),

          h(
            "div",
            { style: { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, textAlign: "center" } },
            h("div", null,
              h("div", { className: "text-muted", style: { fontSize: 11.5 } }, "Invested"),
              h("div", { className: "mono", style: { fontWeight: 600, fontSize: 13.5 } }, `₹${Math.round(investedTotal).toLocaleString("en-IN")}`)
            ),
            h("div", null,
              h("div", { className: "text-muted", style: { fontSize: 11.5 } }, "Est. Returns"),
              h("div", { className: "mono text-gain", style: { fontWeight: 600, fontSize: 13.5 } }, `₹${Math.round(estReturns).toLocaleString("en-IN")}`)
            ),
            h("div", null,
              h("div", { className: "text-muted", style: { fontSize: 11.5 } }, "Total Value"),
              h("div", { className: "mono", style: { fontWeight: 700, fontSize: 14.5 } }, `₹${Math.round(totalValue).toLocaleString("en-IN")}`)
            )
          )
        )
      )
    );
  }

  // LIST VIEW
  const categories = ["All", ...Array.from(new Set(funds.map((f) => f.category)))];
  const visible = funds.filter((f) => {
    const matchCat = selectedCategory === "All" || f.category === selectedCategory;
    const q = filterText.trim().toLowerCase();
    const matchQ =
      !q ||
      f.schemeName.toLowerCase().includes(q) ||
      f.fundHouse.toLowerCase().includes(q) ||
      String(f.schemeCode).includes(q);
    return matchCat && matchQ;
  });

  return h(
    "div",
    null,
    h(
      "div",
      { className: "page-header" },
      h(
        "div",
        null,
        h("h1", { className: "page-title" }, "Mutual Funds"),
        h(
          "p",
          { className: "page-subtitle" },
          "20 top Indian Direct Growth schemes · Click any fund to view historical NAV chart, Buy/Sell, Start SIP & Return Calculator."
        )
      ),
      h(
        "div",
        { style: { display: "flex", gap: 10, alignItems: "center" } },
        h("input", {
          className: "input",
          style: { width: 220 },
          placeholder: "Search scheme or AMC...",
          value: filterText,
          onChange: (e) => setFilterText(e.target.value),
        }),
        h(
          "button",
          {
            type: "button",
            className: "btn btn-secondary",
            disabled: loading,
            onClick: () => loadFunds(true),
          },
          loading ? "Syncing..." : "↻ Refresh NAV"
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

    // Table Card
    h(
      "div",
      { className: "card" },
      h(
        "div",
        { className: "card-header" },
        h("span", { className: "card-title" }, `Direct Plan - Growth (${visible.length})`),
        h("span", { className: "text-muted", style: { fontSize: 12.5 } }, "Click any row for Buy / Sell / SIP / Calculator")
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
              h("th", null, "Scheme"),
              h("th", null, "Category"),
              h("th", { className: "right" }, "NAV (₹)"),
              h("th", { className: "right" }, "1D Change"),
              h("th", { className: "right" }, "NAV Date"),
              h("th", { className: "right" }, "Action")
            )
          ),
          h(
            "tbody",
            null,
            visible.map((mf) => {
              const isUp = Number(mf.changePercent || 0) >= 0;
              return h(
                "tr",
                {
                  key: mf.schemeCode,
                  style: { cursor: "pointer" },
                  onClick: () => openFundDetail(mf),
                },
                h(
                  "td",
                  null,
                  h("div", { style: { fontWeight: 600 } }, mf.schemeName),
                  h("div", { className: "text-muted", style: { fontSize: 12 } }, `${mf.fundHouse} · Code: ${mf.schemeCode}`)
                ),
                h("td", null, h("span", { className: "pill-badge pill-neutral" }, mf.category)),
                h("td", { className: "right mono", style: { fontWeight: 600 } }, `₹${Number(mf.nav).toFixed(4)}`),
                h(
                  "td",
                  { className: "right" },
                  h(
                    "span",
                    { className: `pill-badge ${isUp ? "pill-gain" : "pill-loss"} mono` },
                    `${isUp ? "+" : ""}${Number(mf.changePercent || 0).toFixed(2)}%`
                  )
                ),
                h("td", { className: "right mono text-muted" }, mf.navDate || "—"),
                h(
                  "td",
                  { className: "right" },
                  h(
                    "button",
                    {
                      type: "button",
                      className: "btn btn-secondary btn-sm",
                      onClick: (e) => {
                        e.stopPropagation();
                        openFundDetail(mf);
                      },
                    },
                    "Details →"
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
