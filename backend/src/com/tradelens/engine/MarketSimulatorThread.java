package com.tradelens.engine;

import com.tradelens.dao.DBConnectionManager;
import com.tradelens.dao.StockDAO;
import com.tradelens.model.Stock;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.sql.SQLException;
import java.time.DayOfWeek;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Producer daemon thread:
 * - Respects NSE trading hours (Mon-Fri, 09:15 to 15:30 IST).
 * - Fetches real NSE quotes (price, open, previous close, high, low, volume) on startup
 *   and during market hours, persisting updates to Aiven MySQL.
 * - When the market is closed, keeps prices steady at the real last closing price.
 */
public class MarketSimulatorThread extends Thread {

    private static final long UPDATE_INTERVAL_MILLIS = 1500L;
    private static final int FETCH_EVERY_TICKS = 10; // ~15 seconds
    private static final BigDecimal MINIMUM_PRICE = new BigDecimal("0.01");

    private static final ZoneId IST_ZONE = ZoneId.of("Asia/Kolkata");
    private static final LocalTime MARKET_OPEN = LocalTime.of(9, 15);
    private static final LocalTime MARKET_CLOSE = LocalTime.of(15, 30);

    private static final ZoneId ET_ZONE = ZoneId.of("America/New_York");
    private static final LocalTime US_OPEN = LocalTime.of(9, 30);
    private static final LocalTime US_CLOSE = LocalTime.of(16, 0);

    private static final Pattern TAPETIDE_PRICE =
            Pattern.compile("\"(?:price|current_price|currentPrice|ltp|last_price|close)\"\\s*:\\s*([0-9]+(?:\\.[0-9]+)?)");
    private static final Pattern YAHOO_PRICE =
            Pattern.compile("\"regularMarketPrice\"\\s*:\\s*([0-9]+(?:\\.[0-9]+)?)");
    private static final Pattern YAHOO_PREV_CLOSE =
            Pattern.compile("\"(?:chartPreviousClose|previousClose)\"\\s*:\\s*([0-9]+(?:\\.[0-9]+)?)");
    private static final Pattern YAHOO_HIGH =
            Pattern.compile("\"regularMarketDayHigh\"\\s*:\\s*([0-9]+(?:\\.[0-9]+)?)");
    private static final Pattern YAHOO_LOW =
            Pattern.compile("\"regularMarketDayLow\"\\s*:\\s*([0-9]+(?:\\.[0-9]+)?)");
    private static final Pattern YAHOO_VOLUME =
            Pattern.compile("\"regularMarketVolume\"\\s*:\\s*([0-9]+)");
    private static final Pattern YAHOO_OPEN_ARRAY =
            Pattern.compile("\"open\"\\s*:\\s*\\[([^\\]]+)\\]");

    private final MarketDataStore marketDataStore;
    private final StockDAO stockDAO = new StockDAO();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();
    private final ExecutorService fetchPool = Executors.newFixedThreadPool(8);

    private final String apiProvider;
    private final String apiBaseUrl;
    private final String apiToken;
    private final String usBaseUrl;
    private final String usKeyId;
    private final String usSecretKey;
    private volatile boolean running = true;
    private volatile boolean tapeTideEnabled;
    private volatile boolean alpacaEnabled;
    private LocalDate lastMfSyncDate = null;
    private int tickCount = 0;

    public MarketSimulatorThread(MarketDataStore marketDataStore) {
        super("TradeLens-MarketSimulator");
        if (marketDataStore == null) {
            throw new IllegalArgumentException("MarketDataStore cannot be null.");
        }
        this.marketDataStore = marketDataStore;
        this.apiProvider = DBConnectionManager.getProperty("api.provider", "tapetide");
        this.apiBaseUrl = DBConnectionManager.getProperty("api.baseUrl", "https://api.tapetide.com/v1");
        this.apiToken = DBConnectionManager.getProperty("api.token", "");
        this.usBaseUrl = DBConnectionManager.getProperty("api.us.baseUrl", "https://data.alpaca.markets/v2");
        this.usKeyId = DBConnectionManager.getProperty("api.us.keyId", "");
        this.usSecretKey = DBConnectionManager.getProperty("api.us.secretKey", "");
        this.tapeTideEnabled = !this.apiToken.isEmpty() && "tapetide".equalsIgnoreCase(this.apiProvider);
        this.alpacaEnabled = !this.usKeyId.isEmpty() && !this.usSecretKey.isEmpty();
        setDaemon(true);
    }

    public static boolean isUsMarketOpen() {
        ZonedDateTime nowEt = ZonedDateTime.now(ET_ZONE);
        DayOfWeek day = nowEt.getDayOfWeek();
        if (day == DayOfWeek.SATURDAY || day == DayOfWeek.SUNDAY) {
            return false;
        }
        LocalTime time = nowEt.toLocalTime();
        return !time.isBefore(US_OPEN) && !time.isAfter(US_CLOSE);
    }

    public static boolean isNseMarketOpen() {
        ZonedDateTime nowIst = ZonedDateTime.now(IST_ZONE);
        DayOfWeek day = nowIst.getDayOfWeek();
        if (day == DayOfWeek.SATURDAY || day == DayOfWeek.SUNDAY) {
            return false;
        }
        LocalTime time = nowIst.toLocalTime();
        return !time.isBefore(MARKET_OPEN) && !time.isAfter(MARKET_CLOSE);
    }

    @Override
    public void run() {
        while (running) {
            try {
                tickCount++;
                boolean marketOpen = isNseMarketOpen();

                // Always fetch real NSE prices/open/close/volume on startup (tick 1),
                // and every ~15s while NSE market is open.
                if (tickCount == 1 || (marketOpen && tickCount % FETCH_EVERY_TICKS == 0)) {
                    CompletableFuture<Void> nseFuture = CompletableFuture.runAsync(() -> {
                        boolean fetchedReal = false;
                        if (tapeTideEnabled) {
                            fetchedReal = fetchTapeTideQuotes();
                        }
                        if (!fetchedReal) {
                            fetchedReal = fetchYahooNseQuotes();
                        }
                        if (fetchedReal) {
                            persistPricesToDatabase();
                        } else if (marketOpen) {
                            simulateTick();
                        }
                    }, fetchPool);

                    CompletableFuture<Void> commFuture = CompletableFuture.runAsync(this::fetchYahooCommodities, fetchPool);

                    CompletableFuture<Void> usFuture = CompletableFuture.runAsync(() -> {
                        if (alpacaEnabled && fetchAlpacaUsSnapshots()) {
                            persistUsPricesToDatabase();
                        }
                    }, fetchPool);

                    CompletableFuture.allOf(nseFuture, commFuture, usFuture).join();
                } else {
                    if (marketOpen) {
                        // Subtle intraday ticks only during actual NSE market hours (09:15 - 15:30 IST)
                        simulateTick();
                    }
                    // Separate US Stocks feed via Alpaca (1 batch call for all 20 US stocks)
                    boolean usOpen = isUsMarketOpen();
                    if (alpacaEnabled && usOpen && tickCount % 2 == 0) {
                        fetchAlpacaUsSnapshots();
                    }
                }

                // Mutual Funds: refresh ONLY once per day at midnight (00:00 IST) or initial startup (async so it never blocks stocks)
                LocalDate todayIst = ZonedDateTime.now(IST_ZONE).toLocalDate();
                if (lastMfSyncDate == null || !todayIst.equals(lastMfSyncDate)) {
                    lastMfSyncDate = todayIst;
                    CompletableFuture.runAsync(this::syncMutualFundsFromMfApi, fetchPool);
                }
            } catch (RuntimeException e) {
                reportError("Market loop error", e);
            }

            try {
                Thread.sleep(UPDATE_INTERVAL_MILLIS);
            } catch (InterruptedException e) {
                running = false;
                Thread.currentThread().interrupt();
            }
        }
    }

    public void stopSimulation() {
        running = false;
        interrupt();
    }

    private boolean fetchTapeTideQuotes() {
        Map<String, Stock> stocks = marketDataStore.getAllStocks();
        int updated = 0;

        for (String symbol : stocks.keySet()) {
            if (!running || Thread.currentThread().isInterrupted()) return false;
            try {
                HttpRequest req = HttpRequest.newBuilder()
                        .uri(URI.create(apiBaseUrl + "/stocks/" + symbol + "/quote"))
                        .timeout(Duration.ofSeconds(4))
                        .header("Authorization", "Bearer " + apiToken)
                        .header("Accept", "application/json")
                        .GET()
                        .build();

                HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
                if (resp.statusCode() == 200) {
                    BigDecimal livePrice = matchBigDecimal(TAPETIDE_PRICE, resp.body());
                    if (livePrice != null && livePrice.compareTo(MINIMUM_PRICE) >= 0) {
                        marketDataStore.updatePrice(symbol, livePrice);
                        updated++;
                    }
                } else if (resp.statusCode() == 401 || resp.statusCode() == 403 || resp.statusCode() == 404) {
                    System.out.println("[MarketSimulator] TapeTide REST returned HTTP " + resp.statusCode()
                            + "; using Yahoo Finance NSE feed for real prices, open, close & volume.");
                    tapeTideEnabled = false;
                    return false;
                }
            } catch (Exception ignored) {
                // Fall back to Yahoo Finance NSE feed
            }
        }
        return updated > 0;
    }

    private boolean fetchYahooNseQuotes() {
        Map<String, Stock> stocks = marketDataStore.getAllStocks();
        AtomicInteger updated = new AtomicInteger(0);
        AtomicInteger lastErrorStatus = new AtomicInteger(0);

        CompletableFuture<Boolean> sFut = CompletableFuture.supplyAsync(() -> fetchYahooIndex("SENSEX", "BSE SENSEX", "%5EBSESN"), fetchPool);
        CompletableFuture<Boolean> nFut = CompletableFuture.supplyAsync(() -> fetchYahooIndex("NIFTY", "NIFTY 50", "%5ENSEI"), fetchPool);
        CompletableFuture<Boolean> bFut = CompletableFuture.supplyAsync(() -> fetchYahooIndex("BANKNIFTY", "BANK NIFTY", "%5ENSEBANK"), fetchPool);

        var stockFutures = stocks.keySet().stream()
                .map(symbol -> CompletableFuture.runAsync(() -> {
                    if (!running || Thread.currentThread().isInterrupted()) return;
                    try {
                        String yahooSymbol = symbol.endsWith(".BO") ? symbol : symbol + ".NS";
                        String encodedSymbol = URLEncoder.encode(yahooSymbol, StandardCharsets.UTF_8);
                        HttpResponse<String> resp = sendYahooChartRequest(encodedSymbol);
                        if (resp.statusCode() == 200) {
                            String json = resp.body();
                            BigDecimal price = matchBigDecimal(YAHOO_PRICE, json);
                            BigDecimal prevClose = matchBigDecimal(YAHOO_PREV_CLOSE, json);
                            BigDecimal high = matchBigDecimal(YAHOO_HIGH, json);
                            BigDecimal low = matchBigDecimal(YAHOO_LOW, json);
                            BigDecimal open = extractLastOpen(json);
                            long volume = matchLong(YAHOO_VOLUME, json);

                            if (price != null && price.compareTo(MINIMUM_PRICE) > 0) {
                                marketDataStore.updateQuote(symbol, price, prevClose, open, high, low, volume);
                                updated.incrementAndGet();
                            }
                        } else {
                            lastErrorStatus.set(resp.statusCode());
                        }
                    } catch (Exception e) {
                        System.err.println("[MarketSimulator] Error fetching " + symbol + ": " + e.getMessage());
                    }
                }, fetchPool))
                .toArray(CompletableFuture[]::new);

        CompletableFuture.allOf(stockFutures).join();
        boolean sOk = sFut.join();
        boolean nOk = nFut.join();
        boolean bOk = bFut.join();

        int count = updated.get();
        if (count > 0) {
            System.out.println("[MarketSimulator] Synced real quotes for " + count + "/" + stocks.size()
                    + " stocks (Indices: SENSEX=" + sOk + ", NIFTY=" + nOk + ", BANKNIFTY=" + bOk + ")");
        } else {
            System.err.println("[MarketSimulator] Could not fetch Yahoo Finance quotes (last HTTP status: "
                    + lastErrorStatus.get() + "). Showing database/seed prices.");
        }
        return count > 0;
    }

    private HttpResponse<String> sendYahooChartRequest(String symbolOrEncoded) throws Exception {
        String path = "/v8/finance/chart/" + symbolOrEncoded + "?interval=1d&range=1d";
        HttpRequest req1 = HttpRequest.newBuilder()
                .uri(URI.create("https://query1.finance.yahoo.com" + path))
                .timeout(Duration.ofSeconds(6))
                .header("User-Agent", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36")
                .header("Accept", "application/json")
                .GET()
                .build();
        HttpResponse<String> resp = httpClient.send(req1, HttpResponse.BodyHandlers.ofString());
        if (resp.statusCode() == 429 || resp.statusCode() == 401 || resp.statusCode() == 403) {
            HttpRequest req2 = HttpRequest.newBuilder()
                    .uri(URI.create("https://query2.finance.yahoo.com" + path))
                    .timeout(Duration.ofSeconds(6))
                    .header("User-Agent", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36")
                    .header("Accept", "application/json")
                    .GET()
                    .build();
            resp = httpClient.send(req2, HttpResponse.BodyHandlers.ofString());
        }
        return resp;
    }

    private boolean fetchYahooIndex(String key, String displayName, String encodedYahooSymbol) {
        try {
            HttpResponse<String> resp = sendYahooChartRequest(encodedYahooSymbol);
            if (resp.statusCode() == 200) {
                String json = resp.body();
                BigDecimal price = matchBigDecimal(YAHOO_PRICE, json);
                BigDecimal prevClose = matchBigDecimal(YAHOO_PREV_CLOSE, json);
                if (price != null && price.compareTo(BigDecimal.ZERO) > 0) {
                    double p = price.doubleValue();
                    double prev = (prevClose != null && prevClose.compareTo(BigDecimal.ZERO) > 0)
                            ? prevClose.doubleValue()
                            : p;
                    marketDataStore.updateIndex(key, displayName, p, prev);
                    return true;
                }
            } else {
                System.err.println("[MarketSimulator] Index " + key + " HTTP " + resp.statusCode());
            }
        } catch (Exception e) {
            System.err.println("[MarketSimulator] Index " + key + " error: " + e.getMessage());
        }
        return false;
    }

    private BigDecimal matchBigDecimal(Pattern pattern, String text) {
        if (text == null) return null;
        Matcher m = pattern.matcher(text);
        if (m.find()) {
            return new BigDecimal(m.group(1)).setScale(2, RoundingMode.HALF_UP);
        }
        return null;
    }

    private long matchLong(Pattern pattern, String text) {
        if (text == null) return 0L;
        Matcher m = pattern.matcher(text);
        if (m.find()) {
            try {
                return Long.parseLong(m.group(1));
            } catch (NumberFormatException ignored) {
                return 0L;
            }
        }
        return 0L;
    }

    private BigDecimal extractLastOpen(String json) {
        if (json == null) return null;
        Matcher m = YAHOO_OPEN_ARRAY.matcher(json);
        if (m.find()) {
            String[] parts = m.group(1).split(",");
            for (int i = parts.length - 1; i >= 0; i--) {
                String p = parts[i].trim();
                if (!p.isEmpty() && !"null".equals(p)) {
                    try {
                        return new BigDecimal(p).setScale(2, RoundingMode.HALF_UP);
                    } catch (NumberFormatException ignored) {
                        // Try previous element
                    }
                }
            }
        }
        return null;
    }

    private void persistPricesToDatabase() {
        try {
            stockDAO.updateStockPricesBatch(marketDataStore.getAllStocks().values());
            stockDAO.updateIndicesBatch(marketDataStore.getIndices());
        } catch (SQLException e) {
            System.err.println("[MarketSimulator] Could not sync prices to Aiven MySQL: " + e.getMessage());
        }
    }

    private void persistUsPricesToDatabase() {
        try {
            stockDAO.updateUsStockPricesBatch(marketDataStore.getAllUsStocks().values());
        } catch (SQLException e) {
            System.err.println("[MarketSimulator] Could not sync US prices to Aiven MySQL: " + e.getMessage());
        }
    }

    private boolean fetchAlpacaUsSnapshots() {
        Map<String, Stock> usMap = marketDataStore.getAllUsStocks();
        if (usMap.isEmpty()) return false;
        try {
            String symbolsParam = String.join(",", usMap.keySet());
            String url = usBaseUrl + "/stocks/snapshots?symbols="
                    + URLEncoder.encode(symbolsParam, StandardCharsets.UTF_8) + "&feed=iex";
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(6))
                    .header("APCA-API-KEY-ID", usKeyId)
                    .header("APCA-API-SECRET-KEY", usSecretKey)
                    .header("Accept", "application/json")
                    .GET()
                    .build();

            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() != 200) {
                System.err.println("[MarketSimulator] Alpaca US API returned HTTP " + resp.statusCode());
                return false;
            }

            String json = resp.body();
            int updated = 0;
            for (String sym : usMap.keySet()) {
                int symIdx = json.indexOf("\"" + sym + "\":");
                if (symIdx == -1) continue;
                int nextEnd = Math.min(json.length(), symIdx + 1200);
                String chunk = json.substring(symIdx, nextEnd);

                BigDecimal latestTrade = extractNestedNumber(chunk, "\"latestTrade\"", "\"p\"");
                BigDecimal dailyOpen = extractNestedNumber(chunk, "\"dailyBar\"", "\"o\"");
                BigDecimal dailyHigh = extractNestedNumber(chunk, "\"dailyBar\"", "\"h\"");
                BigDecimal dailyLow = extractNestedNumber(chunk, "\"dailyBar\"", "\"l\"");
                BigDecimal dailyClose = extractNestedNumber(chunk, "\"dailyBar\"", "\"c\"");
                BigDecimal dailyVol = extractNestedNumber(chunk, "\"dailyBar\"", "\"v\"");
                BigDecimal prevClose = extractNestedNumber(chunk, "\"prevDailyBar\"", "\"c\"");

                BigDecimal price = (latestTrade != null && latestTrade.compareTo(BigDecimal.ZERO) > 0)
                        ? latestTrade : dailyClose;
                if (price != null && price.compareTo(MINIMUM_PRICE) > 0) {
                    long vol = dailyVol != null ? dailyVol.longValue() : 0L;
                    marketDataStore.updateUsQuote(sym, price, prevClose, dailyOpen, dailyHigh, dailyLow, vol);
                    updated++;
                }
            }

            if (updated > 0) {
                System.out.println("[MarketSimulator] Synced " + updated + "/" + usMap.size() + " US stocks via Alpaca.");
            }
            return updated > 0;
        } catch (Exception e) {
            System.err.println("[MarketSimulator] Alpaca fetch error: " + e.getMessage());
            return false;
        }
    }

    private BigDecimal extractNestedNumber(String chunk, String sectionKey, String fieldKey) {
        int secIdx = chunk.indexOf(sectionKey);
        if (secIdx == -1) return null;
        int braceEnd = chunk.indexOf("}", secIdx);
        if (braceEnd == -1) braceEnd = Math.min(chunk.length(), secIdx + 250);
        String sub = chunk.substring(secIdx, braceEnd);
        Matcher m = Pattern.compile(Pattern.quote(fieldKey) + "\\s*:\\s*([0-9]+(?:\\.[0-9]+)?)").matcher(sub);
        if (m.find()) {
            return new BigDecimal(m.group(1)).setScale(2, RoundingMode.HALF_UP);
        }
        return null;
    }

    private void simulateTick() {
        Map<String, Stock> stocks = marketDataStore.getAllStocks();
        for (Map.Entry<String, Stock> entry : stocks.entrySet()) {
            if (!running || Thread.currentThread().isInterrupted()) {
                return;
            }
            String symbol = entry.getKey();
            try {
                BigDecimal currentPrice = entry.getValue().getCurrentPrice();
                if (currentPrice == null || currentPrice.compareTo(BigDecimal.ZERO) <= 0) {
                    currentPrice = MINIMUM_PRICE;
                }
                int basisPoints = ThreadLocalRandom.current().nextInt(-30, 31);
                BigDecimal changeRate = BigDecimal.valueOf(basisPoints, 4);
                BigDecimal newPrice = currentPrice
                        .multiply(BigDecimal.ONE.add(changeRate))
                        .setScale(2, RoundingMode.HALF_UP);
                if (newPrice.compareTo(MINIMUM_PRICE) < 0) {
                    newPrice = MINIMUM_PRICE;
                }
                marketDataStore.updatePrice(symbol, newPrice);
            } catch (RuntimeException e) {
                reportError("Failed to update price for " + symbol, e);
            }
        }
    }

    private void syncMutualFundsFromMfApi() {
        var funds = marketDataStore.getMutualFunds();
        if (funds.isEmpty()) return;
        int updated = 0;
        Pattern navEntryPat = Pattern.compile("\\{\\s*\"date\"\\s*:\\s*\"([^\"]+)\"\\s*,\\s*\"nav\"\\s*:\\s*\"([0-9.]+)\"\\s*\\}");

        for (var mf : funds) {
            if (!running || Thread.currentThread().isInterrupted()) return;
            String code = (String) mf.get("schemeCode");
            try {
                HttpRequest req = HttpRequest.newBuilder()
                        .uri(URI.create("https://api.mfapi.in/mf/" + code))
                        .timeout(Duration.ofSeconds(6))
                        .header("Accept", "application/json")
                        .GET().build();
                HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
                if (resp.statusCode() == 200) {
                    Matcher m = navEntryPat.matcher(resp.body());
                    if (m.find()) {
                        String navDate = m.group(1);
                        double latestNav = Double.parseDouble(m.group(2));
                        double prevNav = m.find() ? Double.parseDouble(m.group(2)) : latestNav;
                        marketDataStore.updateMutualFund(code, latestNav, prevNav, navDate);
                        updated++;
                    }
                }
                Thread.sleep(60);
            } catch (InterruptedException ie) {
                Thread.currentThread().interrupt();
                return;
            } catch (Exception ignored) {
                // Keep existing NAV in Aiven if one scheme fails
            }
        }
        if (updated > 0) {
            try {
                stockDAO.updateMutualFundsBatch(marketDataStore.getMutualFunds());
                System.out.println("[MarketSimulator] Daily Mutual Fund NAV sync complete (" + updated + "/20 schemes).");
            } catch (SQLException e) {
                System.err.println("[MarketSimulator] Could not sync Mutual Funds to Aiven: " + e.getMessage());
            }
        }
    }

    private void fetchYahooCommodities() {
        var list = marketDataStore.getCommodities();
        if (list.isEmpty()) return;

        double fxRate = 91.99;
        try {
            HttpResponse<String> fxResp = sendYahooChartRequest(URLEncoder.encode("USDINR=X", StandardCharsets.UTF_8));
            if (fxResp.statusCode() == 200) {
                BigDecimal fx = matchBigDecimal(YAHOO_PRICE, fxResp.body());
                if (fx != null && fx.doubleValue() > 50.0) {
                    fxRate = fx.doubleValue();
                }
            }
        } catch (Exception ignored) {
            // Keep default FX rate if Yahoo FX call fails
        }

        int updated = 0;
        for (var c : list) {
            if (!running || Thread.currentThread().isInterrupted()) return;
            String symbol = (String) c.get("symbol");
            try {
                String encoded = URLEncoder.encode(symbol, StandardCharsets.UTF_8);
                HttpResponse<String> resp = sendYahooChartRequest(encoded);
                if (resp.statusCode() == 200) {
                    String json = resp.body();
                    BigDecimal price = matchBigDecimal(YAHOO_PRICE, json);
                    BigDecimal prevClose = matchBigDecimal(YAHOO_PREV_CLOSE, json);
                    if (price != null && price.compareTo(BigDecimal.ZERO) > 0) {
                        double p = price.doubleValue();
                        double prev = (prevClose != null && prevClose.compareTo(BigDecimal.ZERO) > 0)
                                ? prevClose.doubleValue() : p;
                        marketDataStore.updateCommodity(symbol, p, prev, fxRate);
                        updated++;
                    }
                }
                Thread.sleep(80);
            } catch (InterruptedException ie) {
                Thread.currentThread().interrupt();
                return;
            } catch (Exception ignored) {
                // Keep existing DB value
            }
        }
        if (updated > 0) {
            try {
                stockDAO.updateCommoditiesBatch(marketDataStore.getCommodities());
            } catch (SQLException e) {
                System.err.println("[MarketSimulator] Could not sync commodities to Aiven: " + e.getMessage());
            }
        }
    }

    private void reportError(String message, RuntimeException error) {
        System.err.println("[MarketSimulator] " + message + ": " + error.getMessage());
    }
}
