// ===========================================================================
// Donate shop: /shop
// ===========================================================================
stock ShopPrice(item)
{
    switch (item) {
        case 0: return SHOP_MONEY_PRICE;
        case 1: return SHOP_DEAGLE_PRICE;
        case 2: return SHOP_SKIN_PRICE;
    }
    return -1;
}

stock DrawShop(playerid)
{
    new str[32], title[32];
    format(str, sizeof(str), "%d coins", gPlayerDonate[playerid]);
    UiPanel(playerid, 170.0, 130.0, 300.0, 178.0, "Donate shop", str);

    for (new i = 0; i < 3; i++) {
        switch (i) {
            case 0: format(title, sizeof(title), "$%d,%03d", SHOP_MONEY_AMOUNT / 1000, SHOP_MONEY_AMOUNT % 1000);
            case 1: title = "Desert Eagle";
            case 2: title = "VIP skin";
        }
        format(str, sizeof(str), "%d coins", ShopPrice(i));
        UiCard(playerid, 182.0 + i * 95.0, 168.0, 86.0, gShopModels[i], gShopRot[i], title, str,
            "BUY", ACT_BUY + i, gPlayerDonate[playerid] >= ShopPrice(i));
    }
}

stock BuyItem(playerid, item)
{
    new price = ShopPrice(item);
    if (price < 0) return 1;
    if (!gPlayerSpawned[playerid]) return Notify(playerid, COLOR_ERROR, "Spawn first!");
    if (gPlayerDonate[playerid] < price) return Notify(playerid, COLOR_ERROR, "Not enough donate coins!");

    gPlayerDonate[playerid] -= price;
    switch (item) {
        case 0: {
            AddMoney(playerid, SHOP_MONEY_AMOUNT);
            Notify(playerid, COLOR_OK, "Money bought!");
        }
        case 1: {
            GivePlayerWeapon(playerid, 24, SHOP_DEAGLE_AMMO);
            Notify(playerid, COLOR_OK, "Bought Desert Eagle!");
        }
        case 2: {
            gPlayerSkin[playerid] = SHOP_SKIN_ID;
            SetPlayerSkin(playerid, SHOP_SKIN_ID);
            Notify(playerid, COLOR_OK, "Bought VIP skin!");
        }
    }
    SavePlayer(playerid);
    UpdateHud(playerid);
    UiRefresh(playerid, WIN_SHOP);
    return 1;
}
