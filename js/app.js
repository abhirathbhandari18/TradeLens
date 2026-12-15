/**
 * TradeLens — Root Application Shell & Router
 */

(() => {
  const h = React.createElement;

  function App() {
    const [user, setUser] = React.useState(() => window.TradeLensAPI.getSession());
    const [authView, setAuthView] = React.useState("login"); // "login" | "signup"
    const [activePage, setActivePage] = React.useState("dashboard");
    const [selectedSymbol, setSelectedSymbol] = React.useState("RELIANCE");
    const [watchlist, setWatchlist] = React.useState([]);
    const [holdings, setHoldings] = React.useState([]);
    const [orders, setOrders] = React.useState([]);
    const [cashBalance, setCashBalance] = React.useState(145000);
    const [settings, setSettings] = React.useState(() => window.TradeLensAPI.getSettings());
    const [searchQuery, setSearchQuery] = React.useState("");
    const [toast, setToast] = React.useState("");
    const [marketStatus, setMarketStatus] = React.useState(() =>
      window.TradeLensData.getNseMarketStatus()
    );
    const [usMarketStatus, setUsMarketStatus] = React.useState(() =>
      window.TradeLensData.getUsMarketStatus()
    );

    React.useEffect(() => {
      const id = window.setInterval(() => {
        setMarketStatus(window.TradeLensData.getNseMarketStatus());
        setUsMarketStatus(window.TradeLensData.getUsMarketStatus());
      }, 1000);
      return () => window.clearInterval(id);
    }, []);

    function showToast(msg) {
      setToast(msg);
      window.clearTimeout(window.__tlToastTimer);
      window.__tlToastTimer = window.setTimeout(() => setToast(""), 2800);
    }

    const syncUserData = React.useCallback(async () => {
      try {
        const [portfolio, wl] = await Promise.all([
          window.TradeLensAPI.getPortfolio(),
          window.TradeLensAPI.getWatchlist(),
        ]);
        setCashBalance(portfolio.cash ?? 145000);
        setHoldings(portfolio.holdings || []);
        setOrders(portfolio.orders || []);
        setWatchlist(wl || []);
      } catch {
        // Ignore if session expired or backend not running yet
      }
    }, []);

    React.useEffect(() => {
      if (user) {
        syncUserData();
      }
    }, [user, syncUserData]);

    async function handleAuthSuccess(loggedInUser) {
      setUser(loggedInUser);
      await syncUserData();
      setActivePage("dashboard");
      showToast(`Welcome back, ${loggedInUser.name}`);
    }

    async function handleLogout() {
      await window.TradeLensAPI.logout();
      setUser(null);
      setHoldings([]);
      setOrders([]);
      setWatchlist([]);
      setAuthView("login");
    }

    async function handleToggleWatchlist(symbol) {
      const exists = watchlist.some((w) => w.symbol === symbol);
      try {
        const next = exists
          ? await window.TradeLensAPI.removeFromWatchlist(symbol)
          : await window.TradeLensAPI.addToWatchlist(symbol);
        setWatchlist(next);
        showToast(exists ? `Removed ${symbol} from watchlist` : `Added ${symbol} to watchlist`);
      } catch (err) {
        showToast(err.message);
      }
    }

    async function handleUpdateWatchlist(nextList, removedSymbol) {
      if (removedSymbol) {
        try {
          setWatchlist(await window.TradeLensAPI.removeFromWatchlist(removedSymbol));
        } catch (err) {
          showToast(err.message);
        }
      } else {
        setWatchlist(nextList);
      }
    }

    async function handlePlaceOrder(orderInput) {
      try {
        const res = await window.TradeLensAPI.placeOrder(orderInput);
        setCashBalance(res.cash);
        setHoldings(res.holdings || []);
        setOrders(res.orders || []);
        showToast(`${res.order.side} ${res.order.qty} ${res.order.symbol} (${res.order.status})`);
      } catch (err) {
        showToast(err.message);
      }
    }

    async function handleAddFunds(amount) {
      try {
        const nextCash = await window.TradeLensAPI.addFunds(amount);
        setCashBalance(nextCash);
        showToast(`Added ${window.TradeLensData.formatCurrency(amount, settings.currency)} to margin`);
      } catch (err) {
        showToast(err.message);
      }
    }

    async function handleWithdrawFunds(amount) {
      try {
        const nextCash = await window.TradeLensAPI.withdrawFunds(amount);
        setCashBalance(nextCash);
        showToast(`Withdrew ${window.TradeLensData.formatCurrency(amount, settings.currency)} from margin`);
      } catch (err) {
        showToast(err.message);
      }
    }

    function handleSaveSettings(nextSettings) {
      setSettings(window.TradeLensAPI.saveSettings(nextSettings));
    }

    function handleOpenChart(symbol) {
      setSelectedSymbol(symbol);
      setActivePage("dashboard");
    }

    // Unauthenticated view -> Login or Signup
    if (!user) {
      return authView === "signup"
        ? h(window.AuthPages.SignupPage, {
            onSuccess: handleAuthSuccess,
            onSwitchToLogin: () => setAuthView("login"),
          })
        : h(window.AuthPages.LoginPage, {
            onSuccess: handleAuthSuccess,
            onSwitchToSignup: () => setAuthView("signup"),
          });
    }

    const allSearchable = [
      ...(window.TradeLensData.STOCKS || []),
      ...(window.TradeLensData.US_STOCKS || []),
    ];
    const searchMatches = searchQuery.trim()
      ? allSearchable.filter(
          (s) =>
            s.symbol.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
            s.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
        )
      : [];

    const initials = (user.name || "TL")
      .split(" ")
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

    const nseCount = window.TradeLensData.STOCKS.filter((s) => s.exchange === "NSE").length;
    const bseCount = window.TradeLensData.STOCKS.filter((s) => s.exchange === "BSE").length;
    const usCount = window.TradeLensData.US_STOCKS.length;
    const commCount = (window.TradeLensData.COMMODITIES || []).length;

    const navItems = [
      { id: "dashboard", label: "Dashboard" },
      { id: "portfolio", label: "Portfolio" },
      { id: "holdings", label: "Holdings", count: holdings.length },
      { id: "watchlist", label: "Watchlist", count: watchlist.length },
      { id: "nse", label: "NSE Stocks", count: nseCount },
      { id: "bse", label: "BSE Stocks", count: bseCount },
      { id: "nasdaq", label: "US / NASDAQ", count: usCount },
      { id: "commodities", label: "Commodities", count: commCount },
      { id: "mutualfunds", label: "Mutual Funds", count: window.TradeLensData.MUTUAL_FUNDS.length },
      { id: "orders", label: "Orders", count: orders.length },
      { id: "settings", label: "Settings" },
      { id: "account", label: "Account" },
    ];

    return h(
      "div",
      { className: "app-shell" },
      // Top Navigation Bar
      h(
        "header",
        { className: "topbar" },
        h(
          "div",
          { className: "topbar-left" },
          h(
            "div",
            {
              className: "brand-mark",
              style: { cursor: "pointer" },
              onClick: () => setActivePage("dashboard"),
            },
            h(
              "div",
              { className: "brand-icon" },
              h(
                "svg",
                {
                  width: 16,
                  height: 16,
                  viewBox: "0 0 24 24",
                  fill: "none",
                  stroke: "currentColor",
                  strokeWidth: 2.2,
                },
                h("polyline", { points: "22 7 13.5 15.5 8.5 10.5 2 17" }),
                h("polyline", { points: "16 7 22 7 22 13" })
              )
            ),
            h("span", null, "TradeLens")
          ),
          h(
            "div",
            { className: "topbar-search" },
            h(
              "svg",
              {
                className: "topbar-search-icon",
                width: 15,
                height: 15,
                viewBox: "0 0 24 24",
                fill: "none",
                stroke: "currentColor",
                strokeWidth: 2,
              },
              h("circle", { cx: 11, cy: 11, r: 8 }),
              h("line", { x1: 21, y1: 21, x2: 16.65, y2: 16.65 })
            ),
            h("input", {
              className: "input",
              placeholder: "Search stocks (RELIANCE, TITAN.BO, AAPL...)",
              value: searchQuery,
              onChange: (e) => setSearchQuery(e.target.value),
            }),
            searchMatches.length > 0 &&
              h(
                "div",
                { className: "search-dropdown" },
                searchMatches.slice(0, 5).map((s) =>
                  h(
                    "button",
                    {
                      key: s.symbol,
                      type: "button",
                      className: "search-dropdown-item",
                      onClick: () => {
                        handleOpenChart(s.symbol);
                        setSearchQuery("");
                      },
                    },
                    h(
                      "span",
                      null,
                      h("strong", null, s.symbol),
                      " ",
                      h("span", { className: "text-muted", style: { fontSize: "12px" } }, s.name)
                    ),
                    h(
                      "span",
                      { className: "mono", style: { fontSize: "12.5px" } },
                      window.TradeLensData.formatStockPrice(s.price, s.exchange)
                    )
                  )
                )
              )
          )
        ),
        h(
          "div",
          { className: "topbar-right" },
          (() => {
            const isViewingUs =
              activePage === "nasdaq" ||
              (activePage === "dashboard" &&
                (window.TradeLensData.US_STOCKS || []).some((s) => s.symbol === selectedSymbol));
            const activeStatus = isViewingUs ? usMarketStatus : marketStatus;
            return h(
              "div",
              { className: "data-source-tag" },
              h("span", { className: `status-dot ${activeStatus.isOpen ? "live" : ""}` }),
              h("span", { className: "mono", style: { fontSize: "12px" } }, activeStatus.shortLabel)
            );
          })(),
          h(
            "button",
            {
              type: "button",
              className: "avatar-btn",
              onClick: () => setActivePage("account"),
            },
            h("span", { className: "avatar-circle" }, initials),
            h("span", { style: { fontSize: "13px", fontWeight: 500 } }, user.name)
          )
        )
      ),

      // Main Body: Sidebar + Active Page
      h(
        "div",
        { className: "app-body" },
        h(
          "aside",
          { className: "sidebar" },
          h(
            "nav",
            { className: "nav-list", "aria-label": "Main Navigation" },
            navItems.map((item) =>
              h(
                "button",
                {
                  key: item.id,
                  type: "button",
                  className: `nav-item ${activePage === item.id ? "active" : ""}`,
                  onClick: () => setActivePage(item.id),
                },
                h("span", { className: "nav-item-left" }, item.label),
                item.count !== undefined && h("span", { className: "nav-count" }, item.count)
              )
            )
          )
        ),

        h(
          "main",
          { className: "main-content" },
          activePage === "dashboard" &&
            h(window.DashboardPage, {
              selectedSymbol,
              onSelectSymbol: setSelectedSymbol,
              watchlist,
              onToggleWatchlist: handleToggleWatchlist,
              cashBalance,
              onPlaceOrder: handlePlaceOrder,
              onOpenMarkets: () => setActivePage("nse"),
              settings,
              onShowToast: showToast,
            }),
          (activePage === "nse" || activePage === "bse" || activePage === "nasdaq" || activePage === "markets") &&
            h(window.MarketsPage, {
              exchangeFilter: activePage === "bse" ? "BSE" : activePage === "nasdaq" ? "US" : activePage === "markets" ? "All" : "NSE",
              watchlist,
              onToggleWatchlist: handleToggleWatchlist,
              onOpenChart: handleOpenChart,
              settings,
              onShowToast: showToast,
            }),
          activePage === "commodities" &&
            h(window.CommoditiesPage, {
              onShowToast: showToast,
            }),
          activePage === "mutualfunds" &&
            h(window.MutualFundsPage, {
              cashBalance,
              onAddFunds: handleAddFunds,
              onWithdrawFunds: handleWithdrawFunds,
              onShowToast: showToast,
            }),
          activePage === "watchlist" &&
            h(window.WatchlistPage, {
              watchlist,
              onUpdateWatchlist: handleUpdateWatchlist,
              onOpenChart: handleOpenChart,
              settings,
              onShowToast: showToast,
            }),
          activePage === "portfolio" &&
            h(window.PortfolioPage, {
              holdings,
              cashBalance,
              onAddFunds: handleAddFunds,
              onWithdrawFunds: handleWithdrawFunds,
              onOpenHoldings: () => setActivePage("holdings"),
              onOpenChart: handleOpenChart,
              settings,
              onShowToast: showToast,
            }),
          activePage === "holdings" &&
            h(window.HoldingsPage, {
              holdings,
              settings,
              onOpenChart: handleOpenChart,
              onShowToast: showToast,
            }),
          activePage === "orders" &&
            h(window.OrdersPage, {
              orders,
              settings,
              onOpenChart: handleOpenChart,
            }),
          activePage === "settings" &&
            h(window.SettingsPage, {
              settings,
              onSaveSettings: handleSaveSettings,
              onShowToast: showToast,
            }),
          activePage === "account" &&
            h(window.AccountPage, {
              user,
              onUpdateUser: setUser,
              settings,
              onSaveSettings: handleSaveSettings,
              onLogout: handleLogout,
              onShowToast: showToast,
            })
        )
      ),

      toast && h("div", { className: "toast" }, toast)
    );
  }

  const root = ReactDOM.createRoot(document.getElementById("root"));
  root.render(h(App));
})();
