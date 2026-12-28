// ===========================================================================
// Admin panel: /adm and the matching commands
// ===========================================================================
stock bool:HasAdminTarget(playerid)
{
    new target = gAdmTarget[playerid];
    return target != INVALID_PLAYER_ID && IsSamePlayer(target, gAdmTargetSession[playerid]) && gPlayerLogged[target];
}

stock DrawAdminPanel(playerid)
{
    new online = 0, str[40], name[MAX_PLAYER_NAME];
    for (new i = 0; i < MAX_PLAYERS; i++) if (IsPlayerConnected(i) && gPlayerLogged[i]) online++;

    new lastPage = (online - 1) / ADM_ROWS;
    if (gAdmPage[playerid] > lastPage) gAdmPage[playerid] = lastPage;

    format(str, sizeof(str), "%d online", online);
    UiPanel(playerid, 150.0, 100.0, 340.0, 250.0, "Admin panel", str);

    // Left: players
    new bool:picked = HasAdminTarget(playerid), index = 0, first = gAdmPage[playerid] * ADM_ROWS;
    for (new i = 0; i < MAX_PLAYERS; i++) {
        if (!IsPlayerConnected(i) || !gPlayerLogged[i]) continue;
        if (index >= first && index < first + ADM_ROWS) {
            new Float:y = 138.0 + (index - first) * 18.0;
            new bool:selected = picked && gAdmTarget[playerid] == i;
            GetPlayerName(i, name, sizeof(name));
            UiRect(playerid, 162.0, y, 186.0, 16.0, selected ? UI_ACCENT : UI_CARD, ACT_PLAYER + i);
            format(str, sizeof(str), "%d", i);
            UiText(playerid, 168.0, y + 3.4, str, 0.19, selected ? UI_ON_ACCENT : UI_TEXT_DIM);
            UiText(playerid, 190.0, y + 3.4, name, 0.19, selected ? UI_ON_ACCENT : UI_TEXT);
        }
        index++;
    }
    if (lastPage > 0) {
        format(str, sizeof(str), "%d / %d", gAdmPage[playerid] + 1, lastPage + 1);
        UiButton(playerid, 162.0, 324.0, 40.0, 16.0, "PREV", ACT_PAGE_PREV, gAdmPage[playerid] > 0);
        UiText(playerid, 255.0, 327.0, str, 0.19, UI_TEXT_DIM, 2);
        UiButton(playerid, 308.0, 324.0, 40.0, 16.0, "NEXT", ACT_PAGE_NEXT, gAdmPage[playerid] < lastPage);
    }

    // Right: actions for the picked player
    if (picked) GetPlayerName(gAdmTarget[playerid], name, sizeof(name));
    else name = "Pick a player";
    UiText(playerid, 360.0, 141.0, name, 0.22, picked ? UI_TEXT : UI_TEXT_DIM);
    for (new i = 0; i < MAX_ADM_ACTIONS; i++) {
        new Float:y = 162.0 + i * 27.0;
        new color = (i == ADM_KICK || i == ADM_BAN) ? UI_DANGER : UI_NEUTRAL;
        if (!picked) color = UI_CARD;
        UiRect(playerid, 360.0, y, 118.0, 22.0, color, picked ? ACT_ADMIN + i : ACT_NONE);
        UiText(playerid, 419.0, y + 6.4, gAdmNames[i], 0.2, picked ? UI_TEXT : UI_TEXT_DIM, 2);
    }
    UiButton(playerid, 360.0, 324.0, 118.0, 16.0, "LOG", ACT_LOG);
}

stock PickAdminTarget(playerid, target)
{
    if (!IsAdmin(playerid) || target < 0 || target >= MAX_PLAYERS || !IsPlayerConnected(target)) return 1;
    gAdmTarget[playerid] = target;
    gAdmTargetSession[playerid] = gSession[target];
    return UiOpen(playerid, WIN_ADMIN);
}

stock RunAdminButton(playerid, action)
{
    if (!IsAdmin(playerid) || action < 0 || action >= MAX_ADM_ACTIONS) return 1;
    if (!HasAdminTarget(playerid)) return Notify(playerid, COLOR_ERROR, "Pick a player first!");

    if (action == ADM_BAN || action == ADM_SETHEALTH || action == ADM_SETMONEY) {
        if (gCef[playerid]) return 1;   // the page asks for the value itself, see OnCefAdminValue
        new title[64], text[96], name[MAX_PLAYER_NAME];
        GetPlayerName(gAdmTarget[playerid], name, sizeof(name));
        gAdmAction[playerid] = action;
        format(title, sizeof(title), UI_ACCENT_HEX "%s {FFFFFF}| %s", gAdmNames[action], name);
        switch (action) {
            case ADM_BAN: text = "{FFFFFF}Reason for the ban:";
            case ADM_SETHEALTH: text = "{FFFFFF}Health, from 0 to 100:";
            default: text = "{FFFFFF}New amount of money:";
        }
        ShowPlayerDialog(playerid, DIALOG_ADMIN_INPUT, DIALOG_STYLE_INPUT, title, text, "Apply", "Back");
        return 1;
    }
    return RunOnTarget(playerid, action, "");
}

stock RunOnTarget(playerid, action, const value[])
{
    new params[144];
    format(params, sizeof(params), "%d %s", gAdmTarget[playerid], value);
    return AdminAction(playerid, action, params);
}

stock TeleportToPlayer(playerid, target)
{
    new Float:x, Float:y, Float:z;
    GetPlayerPos(target, x, y, z);
    SetPlayerInterior(playerid, GetPlayerInterior(target));
    SetPlayerVirtualWorld(playerid, GetPlayerVirtualWorld(target));
    SetPlayerPos(playerid, x + 1.0, y, z);
}

// Both the commands and the /adm buttons end up here. params is "id" or "id value".
stock AdminAction(playerid, action, const params[])
{
    if (!IsAdmin(playerid)) return 1;

    new idx = 0, word[16], value, msg[144], usage[56];
    new target = ParseTarget(playerid, params, idx, gAdmUsage[action]);
    if (target == INVALID_PLAYER_ID) return 1;

    new adminName[MAX_PLAYER_NAME], targetName[MAX_PLAYER_NAME];
    GetPlayerName(playerid, adminName, sizeof(adminName));
    GetPlayerName(target, targetName, sizeof(targetName));
    format(usage, sizeof(usage), "Usage: %s", gAdmUsage[action]);

    if (target == playerid && action <= ADM_GET) return Notify(playerid, COLOR_ERROR, "You cannot do that to yourself!");
    if ((action == ADM_GOTO || action == ADM_GET) && (!gPlayerSpawned[playerid] || !gPlayerSpawned[target])) {
        return Notify(playerid, COLOR_ERROR, "Both players must be spawned!");
    }

    switch (action) {
        case ADM_KICK: {
            format(msg, sizeof(msg), "Admin %s kicked %s.", adminName, targetName);
            SendClientMessageToAll(COLOR_ADMIN, msg);
            LogAdmin(adminName, "kick", targetName);
            KickWithDelay(target);
        }
        case ADM_BAN: {
            while (params[idx] != EOS && params[idx] <= ' ') idx++;
            if (params[idx] == EOS) return Notify(playerid, COLOR_ERROR, usage);

            new reason[64], query[384];
            strmid(reason, params, idx, strlen(params), sizeof(reason));
            mysql_format(gMySQL, query, sizeof(query), "INSERT INTO bans (username, reason, admin, time) VALUES ('%e', '%e', '%e', %d)", targetName, reason, adminName, gettime());
            mysql_tquery(gMySQL, query);
            format(msg, sizeof(msg), "Admin %s banned %s. Reason: %s", adminName, targetName, reason);
            SendClientMessageToAll(COLOR_ADMIN, msg);
            LogAdmin(adminName, "ban", targetName, reason);
            KickWithDelay(target);
        }
        case ADM_GOTO: {
            TeleportToPlayer(playerid, target);
            LogAdmin(adminName, "goto", targetName);
            format(msg, sizeof(msg), "You teleported to %s.", targetName);
            Notify(playerid, COLOR_OK, msg);
        }
        case ADM_GET: {
            TeleportToPlayer(target, playerid);
            LogAdmin(adminName, "get", targetName);
            format(msg, sizeof(msg), "Admin %s teleported you.", adminName);
            SendClientMessage(target, COLOR_ADMIN, msg);
        }
        case ADM_SETHEALTH: {
            NextWord(params, idx, word);
            if (!ParseNumber(word, value) || value > 100) return Notify(playerid, COLOR_ERROR, usage);
            SetPlayerHealth(target, float(value));
            format(msg, sizeof(msg), "%d", value);
            LogAdmin(adminName, "health", targetName, msg);
            format(msg, sizeof(msg), "Health of %s set to %d.", targetName, value);
            Notify(playerid, COLOR_OK, msg);
        }
        case ADM_SETMONEY: {
            NextWord(params, idx, word);
            if (!ParseNumber(word, value)) return Notify(playerid, COLOR_ERROR, usage);
            SyncMoney(target);
            format(msg, sizeof(msg), "$%d -> $%d", gPlayerMoney[target], value);
            LogAdmin(adminName, "money", targetName, msg);
            SetMoney(target, value);
            SavePlayer(target);
            format(msg, sizeof(msg), "Money of %s set to $%d.", targetName, value);
            Notify(playerid, COLOR_OK, msg);
        }
    }
    return 1;
}

stock GiveDonate(playerid, const params[])
{
    if (!IsAdmin(playerid)) return 1;
    new word[16], amount;
    new idx = 0;
    new target = ParseTarget(playerid, params, idx, "/givedonate [id] [amount]");
    if (target == INVALID_PLAYER_ID) return 1;
    NextWord(params, idx, word);
    if (!ParseNumber(word, amount) || amount == 0) return Notify(playerid, COLOR_ERROR, "Usage: /givedonate [id] [amount]");

    gPlayerDonate[target] += amount;
    new adminName[MAX_PLAYER_NAME], targetName[MAX_PLAYER_NAME], details[48];
    GetPlayerName(playerid, adminName, sizeof(adminName));
    GetPlayerName(target, targetName, sizeof(targetName));
    format(details, sizeof(details), "+%d", amount);
    LogAdmin(adminName, "donate", targetName, details);
    SavePlayer(target);
    UpdateHud(target);
    UiRefresh(target, WIN_SHOP);
    Notify(playerid, COLOR_OK, "Donate coins given!");
    Notify(target, COLOR_OK, "You received donate coins! Type /shop");
    return 1;
}

stock GiveItem(playerid, const params[])
{
    if (!IsAdmin(playerid)) return 1;
    new word[16], item, amount;
    new idx = 0;
    new target = ParseTarget(playerid, params, idx, "/giveitem [id] [0-4] [amount]");
    if (target == INVALID_PLAYER_ID) return 1;
    NextWord(params, idx, word);
    new bool:ok = ParseNumber(word, item) && item < MAX_ITEMS;
    NextWord(params, idx, word);
    if (!ok || !ParseNumber(word, amount) || amount == 0) return Notify(playerid, COLOR_ERROR, "Usage: /giveitem [id] [0-4] [amount]");

    gPlayerItems[target][item] += amount;
    UiRefresh(target, WIN_INV);
    new query[256];
    new adminName[MAX_PLAYER_NAME], targetName[MAX_PLAYER_NAME], details[48];
    GetPlayerName(playerid, adminName, sizeof(adminName));
    GetPlayerName(target, targetName, sizeof(targetName));
    mysql_format(gMySQL, query, sizeof(query), "INSERT INTO player_items (username, item_id, amount) VALUES ('%e', %d, %d) ON DUPLICATE KEY UPDATE amount = amount + %d", targetName, item, amount, amount);
    mysql_tquery(gMySQL, query);
    format(details, sizeof(details), "%s x%d", gItemNames[item], amount);
    LogAdmin(adminName, "item", targetName, details);
    Notify(playerid, COLOR_OK, "Item given!");
    return 1;
}
