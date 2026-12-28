// ===========================================================================
// Admin log: who did what to whom. Table admin_log, window /alog
// ===========================================================================
stock LogAdmin(const admin[], const action[], const target[], const details[] = "")
{
    new query[384];
    mysql_format(gMySQL, query, sizeof(query), "INSERT INTO admin_log (admin, action, target, details, time) VALUES ('%e', '%e', '%e', '%e', %d)",
        admin, action, target, details, gettime());
    mysql_tquery(gMySQL, query);
}

stock OpenAdminLog(playerid)
{
    if (!IsAdmin(playerid)) return 1;
    // A plain string: mysql_format would read the % of the date as its own.
    new query[160];
    strcat(query, "SELECT FROM_UNIXTIME(time, '%d.%m %H:%i') AS date, admin, action, target, details FROM admin_log ORDER BY id DESC LIMIT ");
    valstr(query[strlen(query)], LOG_ROWS);
    mysql_tquery(gMySQL, query, "OnAdminLog", "dd", playerid, gSession[playerid]);
    return 1;
}

// DrawAdminLog and CefOpen read the rows while this callback runs.
public OnAdminLog(playerid, session)
{
    if (IsSamePlayer(playerid, session) && gPlayerLogged[playerid]) UiOpen(playerid, WIN_LOG);
    return 1;
}

// One column of a row. '|' and '~' are used by the page and by TextDraws, so they are replaced.
stock LogValue(row, const column[], value[], size = sizeof(value))
{
    value[0] = EOS;
    cache_get_value_name(row, column, value, size);
    for (new i = 0; value[i] != EOS; i++) if (value[i] == '|' || value[i] == '~') value[i] = '/';
}

stock DrawAdminLog(playerid)
{
    new value[64], rows = cache_num_rows();
    UiPanel(playerid, 110.0, 100.0, 420.0, 250.0, "Admin log", "last actions");
    for (new i = 0; i < rows; i++) {
        new Float:y = 138.0 + i * 18.0;
        UiRect(playerid, 122.0, y, 396.0, 16.0, UI_CARD);
        LogValue(i, "date", value);
        UiText(playerid, 128.0, y + 3.4, value, 0.18, UI_TEXT_DIM);
        LogValue(i, "admin", value);
        UiText(playerid, 184.0, y + 3.4, value, 0.18, UI_TEXT);
        LogValue(i, "action", value);
        UiText(playerid, 290.0, y + 3.4, value, 0.18, UI_ACCENT);
        LogValue(i, "target", value);
        UiText(playerid, 330.0, y + 3.4, value, 0.18, UI_TEXT);
        LogValue(i, "details", value);
        if (strlen(value) > 18) strmid(value, value, 0, 18);
        if (value[0] != EOS) UiText(playerid, 512.0, y + 3.4, value, 0.18, UI_TEXT_DIM, 3);
    }
    UiButton(playerid, 122.0, 324.0, 80.0, 16.0, "PLAYERS", ACT_BACK);
}
