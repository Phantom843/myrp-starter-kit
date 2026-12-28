// ===========================================================================
// Commands
// ===========================================================================
public OnPlayerCommandText(playerid, cmdtext[])
{
    new cmd[24], idx = 0;
    NextWord(cmdtext, idx, cmd);
    if (!gPlayerLogged[playerid]) return Notify(playerid, COLOR_ERROR, "Log in first!");

    if (!strcmp(cmd, "/inv", true)) return UiOpen(playerid, WIN_INV);
    if (!strcmp(cmd, "/shop", true)) return UiOpen(playerid, WIN_SHOP);
    if (!strcmp(cmd, "/job", true)) return OpenJob(playerid);

    // Admin panel
    if (!strcmp(cmd, "/adm", true)) {
        if (!IsAdmin(playerid)) return 1;
        return UiOpen(playerid, WIN_ADMIN);
    }
    if (!strcmp(cmd, "/alog", true)) return OpenAdminLog(playerid);
    if (!strcmp(cmd, "/kick", true)) return AdminAction(playerid, ADM_KICK, cmdtext[idx]);
    if (!strcmp(cmd, "/ban", true)) return AdminAction(playerid, ADM_BAN, cmdtext[idx]);
    if (!strcmp(cmd, "/goto", true)) return AdminAction(playerid, ADM_GOTO, cmdtext[idx]);
    if (!strcmp(cmd, "/get", true)) return AdminAction(playerid, ADM_GET, cmdtext[idx]);
    if (!strcmp(cmd, "/sethealth", true)) return AdminAction(playerid, ADM_SETHEALTH, cmdtext[idx]);
    if (!strcmp(cmd, "/setmoney", true)) return AdminAction(playerid, ADM_SETMONEY, cmdtext[idx]);

    if (!strcmp(cmd, "/givedonate", true)) return GiveDonate(playerid, cmdtext[idx]);
    if (!strcmp(cmd, "/giveitem", true)) return GiveItem(playerid, cmdtext[idx]);
    if (!strcmp(cmd, "/setfaction", true)) return SetFaction(playerid, cmdtext[idx]);
    if (!strcmp(cmd, "/f", true)) return FactionChat(playerid, cmdtext[idx]);
    return 0;
}
