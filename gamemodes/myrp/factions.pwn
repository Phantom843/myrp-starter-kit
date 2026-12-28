// ===========================================================================
// Factions: /setfaction for admins, /f for the members
// ===========================================================================
stock SetFaction(playerid, const params[])
{
    if (!IsAdmin(playerid)) return 1;
    new word[16], faction, rank;
    new idx = 0;
    new target = ParseTarget(playerid, params, idx, "/setfaction [id] [faction 0-3] [rank]");
    if (target == INVALID_PLAYER_ID) return 1;
    NextWord(params, idx, word);
    new bool:ok = ParseNumber(word, faction) && faction <= 3;
    NextWord(params, idx, word);
    if (!ok || !ParseNumber(word, rank)) return Notify(playerid, COLOR_ERROR, "Usage: /setfaction [id] [faction 0-3] [rank]");

    new adminName[MAX_PLAYER_NAME], targetName[MAX_PLAYER_NAME], details[48];
    GetPlayerName(playerid, adminName, sizeof(adminName));
    GetPlayerName(target, targetName, sizeof(targetName));
    format(details, sizeof(details), "%s, rank %d", gFactionNames[faction], rank);
    LogAdmin(adminName, "faction", targetName, details);

    gPlayerFaction[target] = faction;
    gPlayerRank[target] = rank;
    SavePlayer(target);
    UpdateHud(target);
    Notify(target, COLOR_OK, "Your faction has been changed!");
    return 1;
}

stock FactionChat(playerid, const params[])
{
    if (gPlayerFaction[playerid] == 0) return Notify(playerid, COLOR_ERROR, "You are not in a faction!");
    new idx = 0;
    while (params[idx] != EOS && params[idx] <= ' ') idx++;
    if (params[idx] == EOS) return Notify(playerid, COLOR_ERROR, "Usage: /f [text]");

    new msg[144], name[MAX_PLAYER_NAME];
    GetPlayerName(playerid, name, sizeof(name));
    format(msg, sizeof(msg), "[%s] %s (rank %d): %s", gFactionNames[gPlayerFaction[playerid]], name, gPlayerRank[playerid], params[idx]);
    for (new i = 0; i < MAX_PLAYERS; i++) {
        if (IsPlayerConnected(i) && gPlayerLogged[i] && gPlayerFaction[i] == gPlayerFaction[playerid]) SendClientMessage(i, COLOR_FACTION, msg);
    }
    return 1;
}
