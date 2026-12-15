package com.tradelens.engine;

import com.tradelens.model.Stock;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.NoSuchElementException;

public class MarketDataStore {

    // Protects both the stock map and its version; waiters use this same monitor.
    private final Object lock = new Object();
    private final Map<String, Stock> stocks = new HashMap<>();
    private final Map<String, Stock> usStocks = new HashMap<>();
    private final Map<String, Map<String, Object>> indices = new LinkedHashMap<>();
    private final Map<String, Map<String, Object>> mutualFunds = new LinkedHashMap<>();
    private final Map<String, Map<String, Object>> commodities = new LinkedHashMap<>();
    private long priceVersion;

    public MarketDataStore() {
        seedDefaultIndices();
    }

    private void seedDefaultIndices() {
        putIndex("SENSEX", "BSE SENSEX", 81520.40, 81185.20);
        putIndex("NIFTY", "NIFTY 50", 24615.80, 24508.35);
        putIndex("BANKNIFTY", "BANK NIFTY", 52980.25, 52745.10);
    }

    private void putIndex(String symbol, String name, double price, double prevClose) {
        Map<String, Object> idx = new LinkedHashMap<>();
        double change = Math.round((price - prevClose) * 100.0) / 100.0;
        double changePct = prevClose > 0 ? Math.round((change / prevClose) * 10000.0) / 100.0 : 0.0;
        idx.put("symbol", symbol);
        idx.put("name", name);
        idx.put("price", Math.round(price * 100.0) / 100.0);
        idx.put("previousClose", Math.round(prevClose * 100.0) / 100.0);
        idx.put("change", change);
        idx.put("changePercent", changePct);
        indices.put(symbol, idx);
    }

    public void updateIndex(String symbol, String name, double price, double prevClose) {
        synchronized (lock) {
            putIndex(symbol, name, price, prevClose);
        }
    }

    public void loadIndices(List<Map<String, Object>> dbIndices) {
        if (dbIndices == null || dbIndices.isEmpty()) return;
        synchronized (lock) {
            for (Map<String, Object> row : dbIndices) {
                putIndex(
                        (String) row.get("symbol"),
                        (String) row.get("name"),
                        ((Number) row.get("price")).doubleValue(),
                        ((Number) row.get("previousClose")).doubleValue()
                );
            }
        }
    }

    public List<Map<String, Object>> getIndices() {
        synchronized (lock) {
            List<Map<String, Object>> list = new ArrayList<>();
            for (Map<String, Object> idx : indices.values()) {
                list.add(new LinkedHashMap<>(idx));
            }
            return list;
        }
    }

    public void loadMutualFunds(List<Map<String, Object>> dbFunds) {
        if (dbFunds == null) return;
        synchronized (lock) {
            mutualFunds.clear();
            for (Map<String, Object> row : dbFunds) {
                mutualFunds.put((String) row.get("schemeCode"), new LinkedHashMap<>(row));
            }
        }
    }

    public List<Map<String, Object>> getMutualFunds() {
        synchronized (lock) {
            List<Map<String, Object>> list = new ArrayList<>();
            for (Map<String, Object> mf : mutualFunds.values()) {
                list.add(new LinkedHashMap<>(mf));
            }
            return list;
        }
    }

    public void updateMutualFund(String schemeCode, double nav, double prevNav, String navDate) {
        synchronized (lock) {
            Map<String, Object> mf = mutualFunds.get(schemeCode);
            if (mf == null) return;
            double change = Math.round((nav - prevNav) * 10000.0) / 10000.0;
            double pct = prevNav > 0 ? Math.round(((nav - prevNav) / prevNav) * 10000.0) / 100.0 : 0.0;
            mf.put("nav", nav);
            mf.put("prevNav", prevNav);
            mf.put("change", change);
            mf.put("changePercent", pct);
            mf.put("navDate", navDate);
        }
    }

    public void loadCommodities(List<Map<String, Object>> dbCommodities) {
        if (dbCommodities == null) return;
        synchronized (lock) {
            commodities.clear();
            for (Map<String, Object> row : dbCommodities) {
                commodities.put((String) row.get("symbol"), new LinkedHashMap<>(row));
            }
        }
    }

    public List<Map<String, Object>> getCommodities() {
        synchronized (lock) {
            List<Map<String, Object>> list = new ArrayList<>();
            for (Map<String, Object> c : commodities.values()) {
                list.add(new LinkedHashMap<>(c));
            }
            return list;
        }
    }

    public void updateCommodity(String symbol, double priceUsd, double prevCloseUsd, double fxRateInr) {
        synchronized (lock) {
            Map<String, Object> c = commodities.get(symbol);
            if (c == null) return;
            double inr = Math.round(priceUsd * fxRateInr * 100.0) / 100.0;
            double prevInr = Math.round(prevCloseUsd * fxRateInr * 100.0) / 100.0;
            double chgUsd = Math.round((priceUsd - prevCloseUsd) * 10000.0) / 10000.0;
            double chgInr = Math.round((inr - prevInr) * 100.0) / 100.0;
            double pct = prevCloseUsd > 0 ? Math.round(((priceUsd - prevCloseUsd) / prevCloseUsd) * 10000.0) / 100.0 : 0.0;
            c.put("priceUsd", priceUsd);
            c.put("prevCloseUsd", prevCloseUsd);
            c.put("fxRateInr", fxRateInr);
            c.put("priceInr", inr);
            c.put("prevCloseInr", prevInr);
            c.put("changeUsd", chgUsd);
            c.put("changeInr", chgInr);
            c.put("changePercent", pct);
        }
    }

    public void addStock(Stock stock) {
        if (stock == null) {
            throw new IllegalArgumentException("Stock cannot be null.");
        }

        String symbol = normalizeSymbol(stock.getSymbol());
        Stock stockCopy = copyStock(stock, symbol);
        synchronized (lock) {
            stocks.put(symbol, stockCopy);
            notifyPriceChange();
        }
    }

    public void loadStocks(Collection<Stock> initialStocks) {
        if (initialStocks == null) {
            throw new IllegalArgumentException("Stock collection cannot be null.");
        }

        Map<String, Stock> loadedStocks = new HashMap<>();
        for (Stock stock : initialStocks) {
            if (stock == null) {
                throw new IllegalArgumentException("Stock collection cannot contain null.");
            }
            String symbol = normalizeSymbol(stock.getSymbol());
            loadedStocks.put(symbol, copyStock(stock, symbol));
        }

        synchronized (lock) {
            stocks.clear();
            stocks.putAll(loadedStocks);
            notifyPriceChange();
        }
    }

    public Stock getStock(String symbol) {
        String normalizedSymbol = normalizeSymbol(symbol);
        synchronized (lock) {
            Stock stock = stocks.get(normalizedSymbol);
            if (stock == null) {
                throw new NoSuchElementException("No stock found for symbol: " + normalizedSymbol);
            }
            return copyStock(stock, normalizedSymbol);
        }
    }

    public Map<String, Stock> getAllStocks() {
        synchronized (lock) {
            Map<String, Stock> snapshot = new HashMap<>();
            for (Map.Entry<String, Stock> entry : stocks.entrySet()) {
                snapshot.put(entry.getKey(), copyStock(entry.getValue(), entry.getKey()));
            }
            return Collections.unmodifiableMap(snapshot);
        }
    }

    public void loadUsStocks(Collection<Stock> initialUsStocks) {
        if (initialUsStocks == null) return;
        synchronized (lock) {
            usStocks.clear();
            for (Stock s : initialUsStocks) {
                String sym = normalizeSymbol(s.getSymbol());
                usStocks.put(sym, copyStock(s, sym));
            }
        }
    }

    public Map<String, Stock> getAllUsStocks() {
        synchronized (lock) {
            Map<String, Stock> snapshot = new HashMap<>();
            for (Map.Entry<String, Stock> entry : usStocks.entrySet()) {
                snapshot.put(entry.getKey(), copyStock(entry.getValue(), entry.getKey()));
            }
            return Collections.unmodifiableMap(snapshot);
        }
    }

    public Stock getUsStock(String symbol) {
        String normalizedSymbol = normalizeSymbol(symbol);
        synchronized (lock) {
            Stock stock = usStocks.get(normalizedSymbol);
            if (stock == null) {
                throw new NoSuchElementException("No US stock found for symbol: " + normalizedSymbol);
            }
            return copyStock(stock, normalizedSymbol);
        }
    }

    public void updateUsQuote(String symbol, BigDecimal newPrice, BigDecimal prevClose,
                              BigDecimal openPrice, BigDecimal dayHigh, BigDecimal dayLow, long volume) {
        String normalizedSymbol = normalizeSymbol(symbol);
        if (newPrice == null || newPrice.compareTo(BigDecimal.ZERO) <= 0) return;
        synchronized (lock) {
            Stock stock = usStocks.get(normalizedSymbol);
            if (stock == null) return;
            stock.setCurrentPrice(newPrice);
            if (prevClose != null && prevClose.compareTo(BigDecimal.ZERO) > 0) stock.setPreviousClose(prevClose);
            if (openPrice != null && openPrice.compareTo(BigDecimal.ZERO) > 0) stock.setOpenPrice(openPrice);
            if (dayHigh != null && dayHigh.compareTo(BigDecimal.ZERO) > 0) stock.setDayHigh(dayHigh);
            if (dayLow != null && dayLow.compareTo(BigDecimal.ZERO) > 0) stock.setDayLow(dayLow);
            if (volume > 0) stock.setVolume(volume);
        }
    }

    public void updatePrice(String symbol, BigDecimal newPrice) {
        String normalizedSymbol = normalizeSymbol(symbol);
        if (newPrice == null || newPrice.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Price must be greater than zero.");
        }

        BigDecimal roundedPrice = newPrice.setScale(2, RoundingMode.HALF_UP);
        if (roundedPrice.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Price must remain greater than zero after rounding.");
        }

        synchronized (lock) {
            Stock stock = stocks.get(normalizedSymbol);
            if (stock == null) {
                throw new NoSuchElementException("No stock found for symbol: " + normalizedSymbol);
            }

            stock.setCurrentPrice(roundedPrice);
            if (stock.getDayHigh() == null || roundedPrice.compareTo(stock.getDayHigh()) > 0) {
                stock.setDayHigh(roundedPrice);
            }
            if (stock.getDayLow() == null || roundedPrice.compareTo(stock.getDayLow()) < 0) {
                stock.setDayLow(roundedPrice);
            }
            notifyPriceChange();
        }
    }

    public void updateQuote(String symbol, BigDecimal newPrice, BigDecimal prevClose,
                            BigDecimal openPrice, BigDecimal dayHigh, BigDecimal dayLow, long volume) {
        String normalizedSymbol = normalizeSymbol(symbol);
        if (newPrice == null || newPrice.compareTo(BigDecimal.ZERO) <= 0) {
            return;
        }
        synchronized (lock) {
            Stock stock = stocks.get(normalizedSymbol);
            if (stock == null) return;

            stock.setCurrentPrice(newPrice);
            if (prevClose != null && prevClose.compareTo(BigDecimal.ZERO) > 0) {
                stock.setPreviousClose(prevClose);
            }
            if (openPrice != null && openPrice.compareTo(BigDecimal.ZERO) > 0) {
                stock.setOpenPrice(openPrice);
            }
            if (dayHigh != null && dayHigh.compareTo(BigDecimal.ZERO) > 0) {
                stock.setDayHigh(dayHigh);
            }
            if (dayLow != null && dayLow.compareTo(BigDecimal.ZERO) > 0) {
                stock.setDayLow(dayLow);
            }
            if (volume > 0) {
                stock.setVolume(volume);
            }
            notifyPriceChange();
        }
    }

    public boolean containsStock(String symbol) {
        String normalizedSymbol = normalizeSymbol(symbol);
        synchronized (lock) {
            return stocks.containsKey(normalizedSymbol);
        }
    }

    public long getPriceVersion() {
        synchronized (lock) {
            return priceVersion;
        }
    }

    /**
     * Waits for a version change. Capture the version before checking prices so
     * an update between that check and this call cannot be missed.
     */
    public long awaitPriceChange(long observedVersion) throws InterruptedException {
        synchronized (lock) {
            // Recheck the condition after every wake-up, including spurious ones.
            while (priceVersion == observedVersion) {
                lock.wait();
            }
            return priceVersion;
        }
    }

    private void notifyPriceChange() {
        // Called while holding lock so the version change and notification are atomic to waiters.
        priceVersion++;
        lock.notifyAll();
    }

    private Stock copyStock(Stock stock, String symbol) {
        Stock copy = new Stock(
                symbol,
                stock.getCompanyName(),
                stock.getSector(),
                stock.getCurrentPrice(),
                stock.getPreviousClose(),
                stock.getDayHigh(),
                stock.getDayLow());
        copy.setOpenPrice(stock.getOpenPrice());
        copy.setVolume(stock.getVolume());
        copy.setExchange(stock.getExchange());
        return copy;
    }

    private String normalizeSymbol(String symbol) {
        if (symbol == null) {
            throw new IllegalArgumentException("Stock symbol cannot be null or empty.");
        }
        String normalizedSymbol = symbol.trim().toUpperCase(Locale.ROOT);
        if (normalizedSymbol.isEmpty()) {
            throw new IllegalArgumentException("Stock symbol cannot be null or empty.");
        }
        return normalizedSymbol;
    }
}
