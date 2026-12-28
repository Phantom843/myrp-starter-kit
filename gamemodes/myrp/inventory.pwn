// ===========================================================================
// Inventory: /inv
// ===========================================================================
stock DrawInventory(playerid)
{
    new info[24], total = 0;
    for (new i = 0; i < MAX_ITEMS; i++) total += gPlayerItems[playerid][i];
    format(info, sizeof(info), "%d items", total);
    UiPanel(playerid, 125.0, 130.0, 390.0, 178.0, "Inventory", info);

    for (new i = 0; i < MAX_ITEMS; i++) {
        new amount = gPlayerItems[playerid][i];
        new bool:usable = i == 0 || i == 1 || i == 3;
        format(info, sizeof(info), "x%d", amount);
        UiCard(playerid, 137.0 + i * 74.0, 168.0, 70.0, gItemModels[i], gItemRot[i], gItemNames[i], info,
            amount == 0 ? ("EMPTY") : (usable ? ("USE") : ("NO USE")), ACT_USE + i, usable && amount > 0);
    }
}

stock UseItem(playerid, item)
{
    if (item < 0 || item >= MAX_ITEMS) return 1;
    if (gPlayerItems[playerid][item] <= 0) return Notify(playerid, COLOR_ERROR, "You don't have this item!");

    switch (item) {
        case 0: {
            SetPlayerHealth(playerid, 100.0);
            Notify(playerid, COLOR_OK, "You used a Medkit (100 HP).");
        }
        case 1: {
            SetPlayerArmour(playerid, 100.0);
            Notify(playerid, COLOR_OK, "You put on Armour (100).");
        }
        case 3: {
            new Float:hp;
            GetPlayerHealth(playerid, hp);
            hp += 25.0;
            if (hp > 100.0) hp = 100.0;
            SetPlayerHealth(playerid, hp);
            Notify(playerid, COLOR_OK, "You ate Pizza (+25 HP).");
        }
        default: return Notify(playerid, COLOR_INFO, "This item cannot be used directly.");
    }

    gPlayerItems[playerid][item]--;
    new query[160], name[MAX_PLAYER_NAME];
    GetPlayerName(playerid, name, sizeof(name));
    mysql_format(gMySQL, query, sizeof(query), "UPDATE player_items SET amount = %d WHERE username = '%e' AND item_id = %d", gPlayerItems[playerid][item], name, item);
    mysql_tquery(gMySQL, query);
    UiRefresh(playerid, WIN_INV);
    return 1;
}
