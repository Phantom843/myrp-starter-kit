// ===========================================================================
// HTML interface (omp-cef). Pages: scriptfiles/cef/myrp
// ===========================================================================
// The page only draws. Every click comes back here and is checked again,
// because a player can change the page on their own computer.
// Players without the CEF client get the TextDraw windows from ui.pwn.

public OnCefInitialize(playerid, bool:success, E_CEF_INIT_REASON:reason, const message[])
{
    if (!success || !IsPlayerConnected(playerid)) return 1;
    CEF_DestroyBrowser(playerid, CEF_BROWSER);      // left over after a server restart
    CEF_CreateBrowser(playerid, CEF_BROWSER, CEF_PAGE, false);
    return 1;
}

// The page has loaded: switch this player from TextDraws to HTML.
public OnCefPageReady(playerid, browserid)
{
    if (browserid != CEF_BROWSER || !IsPlayerConnected(playerid)) return 1;

    new window = gWindow[playerid];
    if (!gCef[playerid]) {
        UiClose(playerid);
        HideToast(playerid);
        if (gHudOn[playerid]) {
            gHudOn[playerid] = false;
            PlayerTextDrawDestroy(playerid, gHud[playerid][0]);
            PlayerTextDrawDestroy(playerid, gHud[playerid][1]);
        }
    }
    gCef[playerid] = true;
    if (!gPlayerLogged[playerid] && gAccountChecked[playerid]) window = WIN_LOGIN;
    if (window == WIN_LOG) OpenAdminLog(playerid);      // its rows come from the database
    else if (window != WIN_NONE) UiOpen(playerid, window);
    UpdateHud(playerid);
    UpdateOrder(playerid);
    return 1;
}

// Sends the data of a window to the page, which draws or updates it.
stock CefOpen(playerid, window)
{
    switch (window) {
        case WIN_LOGIN: {
            new name[MAX_PLAYER_NAME];
            GetPlayerName(playerid, name, sizeof(name));
            CEF_EmitEvent(playerid, CEF_BROWSER, "ui:login", CEF_STR(name), CEF_BOOL(gHasAccount[playerid]));
        }
        case WIN_SHOP: {
            CEF_EmitEvent(playerid, CEF_BROWSER, "ui:shop", CEF_INT(gPlayerDonate[playerid]), CEF_INT(SHOP_MONEY_AMOUNT),
                CEF_INT(SHOP_DEAGLE_AMMO), CEF_INT(ShopPrice(0)), CEF_INT(ShopPrice(1)), CEF_INT(ShopPrice(2)));
        }
        case WIN_INV: {
            CEF_EmitEvent(playerid, CEF_BROWSER, "ui:inventory", CEF_INT(gPlayerItems[playerid][0]), CEF_INT(gPlayerItems[playerid][1]),
                CEF_INT(gPlayerItems[playerid][2]), CEF_INT(gPlayerItems[playerid][3]), CEF_INT(gPlayerItems[playerid][4]));
        }
        case WIN_ADMIN: {
            // "0:Phantom,1:Alex_Stone": SA-MP names cannot contain ':' or ','
            new list[2048], row[MAX_PLAYER_NAME + 8], name[MAX_PLAYER_NAME];
            for (new i = 0; i < MAX_PLAYERS; i++) {
                if (!IsPlayerConnected(i) || !gPlayerLogged[i]) continue;
                GetPlayerName(i, name, sizeof(name));
                format(row, sizeof(row), "%s%d:%s", list[0] ? (",") : (""), i, name);
                if (strlen(list) + strlen(row) >= sizeof(list)) break;
                strcat(list, row);
            }
            CEF_EmitEvent(playerid, CEF_BROWSER, "ui:admin", CEF_STR(list), CEF_INT(HasAdminTarget(playerid) ? gAdmTarget[playerid] : -1));
        }
        case WIN_JOB: {
            new data[192];
            JobData(playerid, data);
            CEF_EmitEvent(playerid, CEF_BROWSER, "ui:job", CEF_STR(data));
        }
        case WIN_LOG: {
            // "date|admin|action|target|details~date|..."
            new list[2048], value[80], rows = cache_num_rows();
            new const columns[][] = {"date", "admin", "action", "target", "details"};
            for (new i = 0; i < rows; i++) {
                for (new c = 0; c < sizeof(columns); c++) {
                    if (c > 0) strcat(list, "|");
                    else if (i > 0) strcat(list, "~");
                    LogValue(i, columns[c], value);
                    strcat(list, value);
                }
            }
            CEF_EmitEvent(playerid, CEF_BROWSER, "ui:log", CEF_STR(list));
        }
    }
    CEF_SetEscapeMenuMode(playerid, CEF_ESCAPE_MENU_CUSTOM);    // ESC closes our window, not opens the GTA menu
    CEF_FocusBrowser(playerid, CEF_BROWSER, true);
}

stock CefClose(playerid)
{
    CEF_EmitEvent(playerid, CEF_BROWSER, "ui:close");
    CEF_FocusBrowser(playerid, CEF_BROWSER, false);
    SetTimerEx("CefReleaseEsc", 400, false, "dd", playerid, gSession[playerid]);
}

// Before a kick from the login page: say why and give the mouse and ESC back,
// because the page stays on the screen after the connection is closed.
stock CefGoodbye(playerid, const text[])
{
    new msg[96];
    strcat(msg, text);
    CEF_EmitEvent(playerid, CEF_BROWSER, "ui:goodbye", CEF_STR(msg));
    CEF_FocusBrowser(playerid, CEF_BROWSER, false);
    CEF_SetEscapeMenuMode(playerid, CEF_ESCAPE_MENU_GTA);
}

// A little later, or the ESC press that closed the window would open the GTA menu.
public CefReleaseEsc(playerid, session)
{
    if (IsSamePlayer(playerid, session) && gCef[playerid] && gWindow[playerid] == WIN_NONE) {
        CEF_SetEscapeMenuMode(playerid, CEF_ESCAPE_MENU_GTA);
    }
    return 1;
}

public OnCefAuth(playerid, browserid, const password[])
{
    if (!gCef[playerid] || gWindow[playerid] != WIN_LOGIN) return 1;
    return SubmitPassword(playerid, password);
}

public OnCefClick(playerid, browserid, action)
{
    // Only the buttons of the window that is open now.
    new bool:allowed = false;
    switch (gWindow[playerid]) {
        case WIN_LOGIN: allowed = action == ACT_QUIT;
        case WIN_SHOP: allowed = action == ACT_CLOSE || (action >= ACT_BUY && action < ACT_USE);
        case WIN_INV: allowed = action == ACT_CLOSE || (action >= ACT_USE && action < ACT_ADMIN);
        case WIN_ADMIN: allowed = action == ACT_CLOSE || action == ACT_LOG || (action >= ACT_ADMIN && action < ACT_ORDER) || action >= ACT_PLAYER;
        case WIN_JOB: allowed = action == ACT_CLOSE || action == ACT_JOB_CANCEL || (action >= ACT_ORDER && action < ACT_PLAYER);
        case WIN_LOG: allowed = action == ACT_CLOSE || action == ACT_BACK;
    }
    if (gCef[playerid] && allowed) UiClick(playerid, action);
    return 1;
}

// Ban reason, health or money typed into the form of the admin panel.
public OnCefAdminValue(playerid, browserid, action, const value[])
{
    if (!gCef[playerid] || gWindow[playerid] != WIN_ADMIN || !IsAdmin(playerid)) return 1;
    if (action != ADM_BAN && action != ADM_SETHEALTH && action != ADM_SETMONEY) return 1;
    if (!HasAdminTarget(playerid)) return Notify(playerid, COLOR_ERROR, "This player has left!");
    return RunOnTarget(playerid, action, value);
}
