package com.stockpilot.common.event;

public final class Topics {

    public static final String USERS = "stockpilot.users";
    public static final String PRODUCTS = "stockpilot.products";
    public static final String STOCK_ALERTS = "stockpilot.stock-alerts";
    public static final String PURCHASE_ORDERS = "stockpilot.purchase-orders";
    public static final String GOODS_RECEIVED = "stockpilot.goods-received";

    public static final String[] ALL = {USERS, PRODUCTS, STOCK_ALERTS, PURCHASE_ORDERS, GOODS_RECEIVED};

    private Topics() {
    }
}
