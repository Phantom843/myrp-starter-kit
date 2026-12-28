// ===========================================================================
// Courier job: /job at the office. Take an order, drive the van to the
// checkpoint, get paid. Everything is counted here, not on the page.
// ===========================================================================
#define MAX_PLACES          12

// Sorted by distance from the office: the first order comes from the first four, and so on.
// All of them are parking spots of the original game map.
new const gPlaceNames[MAX_PLACES][24] = {
    "The Camel's Toe", "Come-A-Lot", "LV Airport", "Pilgrim",
    "Rockshore West", "Linden Station", "Old Venturas Strip", "Redsands East",
    "Blackfield", "Whitewood Estates", "Creek", "Spinybed"
};
new const Float:gPlaces[MAX_PLACES][3] = {
    {2231.9128, 1277.3851, 10.5745}, {2171.9434, 1118.7880, 12.3942}, {1712.5610, 1461.2471, 10.5375}, {2488.5161, 1534.1761, 10.5240},
    {2168.8989, 695.7342, 11.4583}, {2764.5786, 1281.6991, 10.4819}, {2217.0320, 2048.4802, 10.9456}, {1908.1819, 2078.6570, 10.5695},
    {1042.7311, 1346.4717, 10.9230}, {1117.3785, 2112.5374, 10.8094}, {2833.4592, 2309.8750, 10.5247}, {2311.9609, 2763.3215, 10.8880}
};
new const Float:gVanSpots[3][4] = {
    {2039.7207, 1335.4227, 10.6, 178.9}, {2040.1990, 1344.9268, 10.6, 178.6}, {2075.6462, 1312.3136, 10.5, 359.4}
};
new const gOrderModels[MAX_ORDERS] = {1220, 1221, 1271};
new const Float:gOrderRot[5] = {-20.0, 0.0, 35.0, 1.0, 0.0};

new gOrders[MAX_PLAYERS][MAX_ORDERS];       // places offered now, -1 = make a new list
new gOrder[MAX_PLAYERS];                    // place of the order on the way, -1 = none
new gOrderTick[MAX_PLAYERS];                // when it was taken
new gVan[MAX_PLAYERS];
new gVanTimer[MAX_PLAYERS];

stock ResetJob(playerid)
{
    gJobDone[playerid] = 0;
    gJobEarned[playerid] = 0;
    gOrders[playerid][0] = -1;
    gOrder[playerid] = -1;
    gVan[playerid] = INVALID_VEHICLE_ID;
}

stock CreateJob()
{
    CreatePickup(1210, 1, JOB_OFFICE);
    Create3DTextLabel("Courier job\n{FFFFFF}/job", UI_ACCENT, JOB_OFFICE + 0.8, 30.0, 0);
}

stock OrderDistance(place)
{
    new Float:office[3] = {JOB_OFFICE};
    return floatround(floatsqroot(floatpower(gPlaces[place][0] - office[0], 2.0) + floatpower(gPlaces[place][1] - office[1], 2.0)));
}

stock JobRank(playerid)
{
    new rank = gJobDone[playerid] / JOB_RANK_STEP + 1;
    return rank > JOB_MAX_RANK ? JOB_MAX_RANK : rank;
}

stock OrderPay(playerid, place)
{
    new pay = JOB_PAY_BASE + OrderDistance(place) * JOB_PAY_METER;
    return pay + pay * JOB_RANK_BONUS * (JobRank(playerid) - 1) / 100;
}

// Seconds to deliver with a tip.
stock OrderTime(place) return 30 + OrderDistance(place) / 10;

stock OrderTimeLeft(playerid)
{
    new left = OrderTime(gOrder[playerid]) - (GetTickCount() - gOrderTick[playerid]) / 1000;
    return left > 0 ? left : 0;
}

stock bool:IsAtOffice(playerid)
{
    return gPlayerSpawned[playerid] && GetPlayerInterior(playerid) == 0 && GetPlayerVirtualWorld(playerid) == 0
        && IsPlayerInRangeOfPoint(playerid, 12.0, JOB_OFFICE);
}

stock OpenJob(playerid)
{
    if (gOrder[playerid] == -1) {
        if (!IsAtOffice(playerid)) return Notify(playerid, COLOR_INFO, "The courier office is marked on your map.");
        // The list stays the same until an order is taken: reopening the window does not reroll it.
        if (gOrders[playerid][0] == -1) {
            for (new i = 0; i < MAX_ORDERS; i++) gOrders[playerid][i] = i * 4 + random(4);
        }
    }
    return UiOpen(playerid, WIN_JOB);
}

stock TakeOrder(playerid, index)
{
    if (index < 0 || index >= MAX_ORDERS || gOrder[playerid] != -1 || gOrders[playerid][0] == -1) return 1;
    if (!IsAtOffice(playerid)) return Notify(playerid, COLOR_ERROR, "Come back to the courier office!");

    EndOrder(playerid, true);       // the van from the last order
    new spot = -1;
    for (new i = 0; i < sizeof(gVanSpots) && spot == -1; i++) {
        spot = i;
        for (new p = 0; p < MAX_PLAYERS; p++) {
            if (gVan[p] != INVALID_VEHICLE_ID && IsPlayerConnected(p)
                && GetVehicleDistanceFromPoint(gVan[p], gVanSpots[i][0], gVanSpots[i][1], gVanSpots[i][2]) < 6.0) spot = -1;
        }
    }
    if (spot == -1) return Notify(playerid, COLOR_ERROR, "All vans are blocked, try again in a moment.");

    new van = CreateVehicle(JOB_VAN_MODEL, gVanSpots[spot][0], gVanSpots[spot][1], gVanSpots[spot][2], gVanSpots[spot][3], 6, 1, -1);
    if (van == INVALID_VEHICLE_ID) return Notify(playerid, COLOR_ERROR, "All vans are blocked, try again in a moment.");

    new place = gOrders[playerid][index], msg[96];
    gVan[playerid] = van;
    gOrder[playerid] = place;
    gOrderTick[playerid] = GetTickCount();
    gOrders[playerid][0] = -1;
    gVanTimer[playerid] = SetTimerEx("JobTimeout", JOB_TIME, false, "dd", playerid, gSession[playerid]);
    UiClose(playerid);
    PutPlayerInVehicle(playerid, van, 0);
    SetPlayerCheckpoint(playerid, gPlaces[place][0], gPlaces[place][1], gPlaces[place][2], 6.0);
    UpdateOrder(playerid);
    format(msg, sizeof(msg), "Order taken: %s, $%d.", gPlaceNames[place], OrderPay(playerid, place));
    return Notify(playerid, COLOR_OK, msg);
}

// Ends the order without pay. The van is removed only if it is not needed for the way back.
stock EndOrder(playerid, bool:removeVan)
{
    if (gOrder[playerid] != -1) {
        gOrder[playerid] = -1;
        DisablePlayerCheckpoint(playerid);
        UpdateOrder(playerid);
    }
    if (removeVan && gVan[playerid] != INVALID_VEHICLE_ID) {
        KillTimer(gVanTimer[playerid]);
        DestroyVehicle(gVan[playerid]);
        gVan[playerid] = INVALID_VEHICLE_ID;
    }
}

stock CancelOrder(playerid, const text[])
{
    EndOrder(playerid, true);
    if (gWindow[playerid] == WIN_JOB) UiClose(playerid);
    return Notify(playerid, COLOR_ERROR, text);
}

stock CancelOrderButton(playerid)
{
    if (gOrder[playerid] == -1) return 1;
    return CancelOrder(playerid, "Order cancelled.");
}

public OnPlayerEnterCheckpoint(playerid)
{
    new place = gOrder[playerid];
    if (place == -1) return 1;
    // The client reports the checkpoint, so look at the player as well.
    if (!IsPlayerInRangeOfPoint(playerid, 15.0, gPlaces[place][0], gPlaces[place][1], gPlaces[place][2])) return 1;
    if (GetPlayerVehicleID(playerid) != gVan[playerid]) return Notify(playerid, COLOR_ERROR, "Bring the parcel in the work van!");

    if (GetTickCount() - gOrderTick[playerid] < 3000 + OrderDistance(place) * 1000 / JOB_MAX_SPEED) {
        new name[MAX_PLAYER_NAME];
        GetPlayerName(playerid, name, sizeof(name));
        printf("[job] %s delivered %d m in %d ms, not paid", name, OrderDistance(place), GetTickCount() - gOrderTick[playerid]);
        return CancelOrder(playerid, "Too fast: this delivery is not paid.");
    }

    new pay = OrderPay(playerid, place), tip = OrderTimeLeft(playerid) > 0 ? pay * JOB_TIP / 100 : 0;
    new rank = JobRank(playerid), msg[96];
    EndOrder(playerid, false);
    gJobDone[playerid]++;
    gJobEarned[playerid] += pay + tip;
    AddMoney(playerid, pay + tip);
    SavePlayer(playerid);
    if (gWindow[playerid] == WIN_JOB) UiClose(playerid);

    if (tip > 0) format(msg, sizeof(msg), "Delivered: +$%d and a $%d tip.", pay, tip);
    else format(msg, sizeof(msg), "Delivered: +$%d.", pay);
    Notify(playerid, COLOR_OK, msg);
    if (JobRank(playerid) > rank) {
        format(msg, sizeof(msg), "Courier rank %d: the pay is higher now.", JobRank(playerid));
        SendClientMessage(playerid, COLOR_OK, msg);
    }
    return 1;
}

// Nobody keeps a van forever.
public JobTimeout(playerid, session)
{
    if (!IsSamePlayer(playerid, session)) return 1;
    if (gOrder[playerid] != -1) return CancelOrder(playerid, "Out of time: the order is cancelled.");
    EndOrder(playerid, true);
    return Notify(playerid, COLOR_INFO, "The work van was taken back.");
}

public OnPlayerDeath(playerid, killerid, reason)
{
    if (gOrder[playerid] != -1) CancelOrder(playerid, "Order cancelled.");
    return 1;
}

public OnVehicleDeath(vehicleid, killerid)
{
    for (new i = 0; i < MAX_PLAYERS; i++) {
        if (!IsPlayerConnected(i) || gVan[i] != vehicleid) continue;
        if (gOrder[i] != -1) CancelOrder(i, "The van is destroyed, the order is cancelled.");
        else EndOrder(i, true);
        break;
    }
    return 1;
}

// A work van is locked for everybody except its courier.
public OnVehicleStreamIn(vehicleid, forplayerid)
{
    for (new i = 0; i < MAX_PLAYERS; i++) {
        if (IsPlayerConnected(i) && gVan[i] == vehicleid) SetVehicleParamsForPlayer(vehicleid, forplayerid, 0, i != forplayerid);
    }
    return 1;
}

// Line above the HUD: where to go and how long the tip lasts. Without CEF /job shows the same.
stock UpdateOrder(playerid)
{
    if (!gCef[playerid]) return;
    new place = gOrder[playerid];
    if (place == -1) CEF_EmitEvent(playerid, CEF_BROWSER, "ui:order", CEF_INT(-1), CEF_INT(0), CEF_INT(0));
    else CEF_EmitEvent(playerid, CEF_BROWSER, "ui:order", CEF_INT(place), CEF_INT(OrderPay(playerid, place)), CEF_INT(OrderTimeLeft(playerid)));
}

// For the page: "active,rank,done,earned" and then "place,meters,pay,seconds" for every order.
stock JobData(playerid, data[], size = sizeof(data))
{
    new bool:active = gOrder[playerid] != -1, part[48];
    format(data, size, "%d,%d,%d,%d", active, JobRank(playerid), gJobDone[playerid], gJobEarned[playerid]);
    for (new i = 0; i < (active ? 1 : MAX_ORDERS); i++) {
        new place = active ? gOrder[playerid] : gOrders[playerid][i];
        format(part, sizeof(part), ",%d,%d,%d,%d", place, OrderDistance(place), OrderPay(playerid, place), active ? OrderTimeLeft(playerid) : OrderTime(place));
        strcat(data, part, size);
    }
}

stock DrawJob(playerid)
{
    new str[48];
    format(str, sizeof(str), "rank %d   %d done", JobRank(playerid), gJobDone[playerid]);
    if (gOrder[playerid] != -1) {
        new place = gOrder[playerid];
        UiPanel(playerid, 210.0, 160.0, 220.0, 118.0, "Your order", "");
        UiText(playerid, 222.0, 196.0, gPlaceNames[place], 0.28, UI_TEXT);
        format(str, sizeof(str), "$%d   %d sec for a tip", OrderPay(playerid, place), OrderTimeLeft(playerid));
        UiText(playerid, 222.0, 216.0, str, 0.2, UI_ACCENT);
        UiButton(playerid, 222.0, 248.0, 196.0, 18.0, "CANCEL ORDER", ACT_JOB_CANCEL);
        return;
    }
    UiPanel(playerid, 160.0, 130.0, 320.0, 178.0, "Courier", str);
    for (new i = 0; i < MAX_ORDERS; i++) {
        new place = gOrders[playerid][i];
        format(str, sizeof(str), "$%d   %d m", OrderPay(playerid, place), OrderDistance(place));
        UiCard(playerid, 172.0 + i * 101.0, 168.0, 93.0, gOrderModels[i], gOrderRot, gPlaceNames[place], str, "TAKE", ACT_ORDER + i, true);
    }
}
