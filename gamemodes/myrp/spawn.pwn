// ===========================================================================
// Spawn and saving
// ===========================================================================
public OnPlayerRequestSpawn(playerid)
{
    if (gPlayerLogged[playerid]) return 1;
    Notify(playerid, COLOR_ERROR, "Log in first!");
    return 0;
}

public OnPlayerSpawn(playerid)
{
    if (!gPlayerLogged[playerid]) return Kick(playerid);

    // Only the first spawn: later ones must not undo money earned in game.
    if (!gPlayerSpawned[playerid]) {
        gPlayerSpawned[playerid] = true;
        SetMoney(playerid, gPlayerMoney[playerid]);
        SetPlayerMapIcon(playerid, 0, JOB_OFFICE, 51, 0, MAPICON_GLOBAL);
    }
    SetPlayerSkin(playerid, gPlayerSkin[playerid]);
    UpdateHud(playerid);
    return 1;
}

public OnPlayerDisconnect(playerid, reason)
{
    SavePlayer(playerid);
    gCef[playerid] = false;
    EndOrder(playerid, true);
    gPlayerLogged[playerid] = false;
    gPlayerSpawned[playerid] = false;
    gSession[playerid]++;
    gWindow[playerid] = WIN_NONE;
    RefreshAdminPanels();
    return 1;
}

// The server decides how much money a player has. The client may only spend it (Ammu-Nation, food),
// so money added by a cheat is never saved.
stock SyncMoney(playerid)
{
    if (!gPlayerSpawned[playerid]) return;                          // the client still shows $0
    if (GetTickCount() - gMoneyTick[playerid] < 3000) return;       // it has not reported the new sum yet
    new shown = GetPlayerMoney(playerid);
    if (shown < gPlayerMoney[playerid]) gPlayerMoney[playerid] = shown;
    else if (shown > gPlayerMoney[playerid]) SetMoney(playerid, gPlayerMoney[playerid]);
}

stock SetMoney(playerid, amount)
{
    gPlayerMoney[playerid] = amount;
    gMoneyTick[playerid] = GetTickCount();
    if (gPlayerSpawned[playerid]) {
        ResetPlayerMoney(playerid);
        GivePlayerMoney(playerid, amount);
    }
}

stock AddMoney(playerid, amount)
{
    SyncMoney(playerid);
    SetMoney(playerid, gPlayerMoney[playerid] + amount);
}

stock SavePlayer(playerid)
{
    if (!gPlayerLogged[playerid]) return 0;
    SyncMoney(playerid);

    new query[320], name[MAX_PLAYER_NAME];
    GetPlayerName(playerid, name, sizeof(name));
    mysql_format(gMySQL, query, sizeof(query),
        "UPDATE users SET money=%d, skin=%d, donate=%d, faction_id=%d, faction_rank=%d, job_done=%d, job_earned=%d WHERE username='%e'",
        gPlayerMoney[playerid], gPlayerSkin[playerid], gPlayerDonate[playerid],
        gPlayerFaction[playerid], gPlayerRank[playerid], gJobDone[playerid], gJobEarned[playerid], name);
    mysql_tquery(gMySQL, query);
    return 1;
}
