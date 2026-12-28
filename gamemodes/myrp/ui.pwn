// ===========================================================================
// UI kit: every window is drawn with these few functions
//     Players with the CEF client see the HTML pages from cef.pwn instead
// ===========================================================================
// Coordinates are the 640x448 TextDraw grid, whatever the screen resolution is.

stock PlayerText:UiReserve(playerid, PlayerText:td, action)
{
    new i = gUiCount[playerid];
    gUi[playerid][i] = td;
    gUiAction[playerid][i] = action;
    gUiCount[playerid]++;
    PlayerTextDrawShow(playerid, td);
    return td;
}

// Filled rectangle. With an action it becomes a button handled in UiClick().
stock UiRect(playerid, Float:x, Float:y, Float:w, Float:h, color, action = ACT_NONE)
{
    if (gUiCount[playerid] >= MAX_UI) return 0;
    new PlayerText:td = CreatePlayerTextDraw(playerid, x, y, "LD_SPAC:white");
    PlayerTextDrawFont(playerid, td, 4);
    PlayerTextDrawTextSize(playerid, td, w, h);
    PlayerTextDrawColor(playerid, td, color);
    if (action != ACT_NONE) PlayerTextDrawSetSelectable(playerid, td, 1);
    UiReserve(playerid, td, action);
    return 1;
}

// align: 1 left, 2 center, 3 right. The text must not be empty (client crash).
stock UiText(playerid, Float:x, Float:y, const text[], Float:size, color, align = 1, font = 1)
{
    if (gUiCount[playerid] >= MAX_UI) return 0;
    new str[64];     // a_samp.inc wants a non-const string
    strcat(str, text);
    new PlayerText:td = CreatePlayerTextDraw(playerid, x, y, str);
    StyleText(playerid, td, size, color, align, font);
    UiReserve(playerid, td, ACT_NONE);
    return 1;
}

stock StyleText(playerid, PlayerText:td, Float:size, color, align, font)
{
    PlayerTextDrawFont(playerid, td, font);
    PlayerTextDrawLetterSize(playerid, td, size, size * 4.6);
    PlayerTextDrawColor(playerid, td, color);
    PlayerTextDrawAlignment(playerid, td, align);
    PlayerTextDrawSetShadow(playerid, td, 0);
    PlayerTextDrawSetOutline(playerid, td, 0);
    PlayerTextDrawSetProportional(playerid, td, 1);
}

stock UiModel(playerid, Float:x, Float:y, Float:w, Float:h, model, Float:rx, Float:ry, Float:rz, Float:zoom)
{
    if (gUiCount[playerid] >= MAX_UI) return 0;
    new PlayerText:td = CreatePlayerTextDraw(playerid, x, y, "_");
    PlayerTextDrawFont(playerid, td, 5);
    PlayerTextDrawTextSize(playerid, td, w, h);
    PlayerTextDrawColor(playerid, td, 0xFFFFFFFF);
    PlayerTextDrawBackgroundColor(playerid, td, 0x00000000);
    PlayerTextDrawSetPreviewModel(playerid, td, model);
    PlayerTextDrawSetPreviewRot(playerid, td, rx, ry, rz, zoom);
    UiReserve(playerid, td, ACT_NONE);
    return 1;
}

stock UiButton(playerid, Float:x, Float:y, Float:w, Float:h, const label[], action, bool:active = true)
{
    UiRect(playerid, x, y, w, h, active ? UI_ACCENT : UI_MUTED_BG, active ? action : ACT_NONE);
    UiText(playerid, x + w / 2.0, y + h / 2.0 - 4.6, label, 0.2, active ? UI_ON_ACCENT : UI_TEXT_DIM, 2);
}

// Item card with a 3D model, used by the shop and the inventory.
stock UiCard(playerid, Float:x, Float:y, Float:w, model, const Float:rot[5], const title[], const info[], const label[], action, bool:active)
{
    UiRect(playerid, x, y, w, 128.0, UI_CARD);
    UiModel(playerid, x + 4.0 + rot[4], y + 4.0, w - 8.0, 68.0, model, rot[0], rot[1], rot[2], rot[3]);
    UiText(playerid, x + w / 2.0, y + 76.0, title, 0.21, UI_TEXT, 2);
    UiText(playerid, x + w / 2.0, y + 89.0, info, 0.18, active ? UI_ACCENT : UI_TEXT_DIM, 2);
    UiButton(playerid, x + 6.0, y + 106.0, w - 12.0, 16.0, label, action, active);
}

// Panel with a title, a note on the right and a close button.
stock UiPanel(playerid, Float:x, Float:y, Float:w, Float:h, const title[], const note[])
{
    UiRect(playerid, x, y, w, h, UI_PANEL);
    UiRect(playerid, x, y, w, 2.0, UI_ACCENT);
    UiText(playerid, x + 12.0, y + 11.0, title, 0.28, UI_TEXT);
    if (note[0] != EOS) UiText(playerid, x + w - 34.0, y + 13.0, note, 0.21, UI_ACCENT, 3);
    UiRect(playerid, x + w - 26.0, y + 11.0, 14.0, 16.0, UI_CARD, ACT_CLOSE);
    UiText(playerid, x + w - 19.0, y + 14.0, "X", 0.2, UI_TEXT, 2);
}

stock UiClear(playerid)
{
    for (new i = 0; i < gUiCount[playerid]; i++) PlayerTextDrawDestroy(playerid, gUi[playerid][i]);
    gUiCount[playerid] = 0;
}

stock UiClose(playerid)
{
    if (gWindow[playerid] == WIN_NONE) return 1;
    gWindow[playerid] = WIN_NONE;   // first, because CancelSelectTextDraw calls OnPlayerClickTextDraw
    if (gCef[playerid]) {
        CefClose(playerid);
        return 1;
    }
    UiClear(playerid);
    CancelSelectTextDraw(playerid);
    return 1;
}

// Opens a window, or redraws it if it is already open.
stock UiOpen(playerid, window)
{
    UiClear(playerid);
    gWindow[playerid] = window;
    if (gCef[playerid]) {
        CefOpen(playerid, window);
        return 1;
    }
    switch (window) {
        case WIN_LOGIN: DrawLogin(playerid);
        case WIN_SHOP: DrawShop(playerid);
        case WIN_INV: DrawInventory(playerid);
        case WIN_ADMIN: DrawAdminPanel(playerid);
        case WIN_JOB: DrawJob(playerid);
        case WIN_LOG: DrawAdminLog(playerid);
    }
    SelectTextDraw(playerid, UI_HOVER);
    return 1;
}

stock UiRefresh(playerid, window)
{
    if (gWindow[playerid] == window) UiOpen(playerid, window);
}

stock RefreshAdminPanels()
{
    for (new i = 0; i < MAX_PLAYERS; i++) {
        if (IsPlayerConnected(i)) UiRefresh(i, WIN_ADMIN);
    }
}

// Every button of every window ends up here.
stock UiClick(playerid, action)
{
    switch (action) {
        case ACT_CLOSE: return UiClose(playerid);
        case ACT_LOGIN: return ShowPasswordDialog(playerid);
        case ACT_QUIT: return gCef[playerid] ? CEF_ExitGame(playerid) : Kick(playerid);
        case ACT_PAGE_PREV: {
            if (gAdmPage[playerid] > 0) gAdmPage[playerid]--;
            return UiOpen(playerid, WIN_ADMIN);
        }
        case ACT_PAGE_NEXT: {
            gAdmPage[playerid]++;
            return UiOpen(playerid, WIN_ADMIN);
        }
        case ACT_LOG: return OpenAdminLog(playerid);
        case ACT_BACK: return IsAdmin(playerid) ? UiOpen(playerid, WIN_ADMIN) : 1;
        case ACT_JOB_CANCEL: return CancelOrderButton(playerid);
    }
    if (action >= ACT_PLAYER) return PickAdminTarget(playerid, action - ACT_PLAYER);
    if (action >= ACT_ORDER) return TakeOrder(playerid, action - ACT_ORDER);
    if (action >= ACT_ADMIN) return RunAdminButton(playerid, action - ACT_ADMIN);
    if (action >= ACT_USE) return UseItem(playerid, action - ACT_USE);
    if (action >= ACT_BUY) return BuyItem(playerid, action - ACT_BUY);
    return 1;
}

public OnPlayerClickPlayerTextDraw(playerid, PlayerText:playertextid)
{
    if (gWindow[playerid] == WIN_NONE) return 0;
    for (new i = 0; i < gUiCount[playerid]; i++) {
        if (gUi[playerid][i] == playertextid && gUiAction[playerid][i] != ACT_NONE) {
            UiClick(playerid, gUiAction[playerid][i]);
            return 1;
        }
    }
    return 0;
}

// ESC while the cursor is on: close the window, but keep the login screen.
public OnPlayerClickTextDraw(playerid, Text:clickedid)
{
    if (clickedid != Text:INVALID_TEXT_DRAW || gWindow[playerid] == WIN_NONE) return 0;
    if (gWindow[playerid] == WIN_LOGIN) SelectTextDraw(playerid, UI_HOVER);
    else UiClose(playerid);
    return 1;
}

// Short message at the bottom of the screen, gone after 3.5 seconds.
stock Notify(playerid, color, const text[])
{
    if (gCef[playerid]) {
        new msg[96], type = color == COLOR_OK ? 0 : (color == COLOR_ERROR ? 1 : 2);
        strcat(msg, text);
        CEF_EmitEvent(playerid, CEF_BROWSER, "ui:toast", CEF_INT(type), CEF_STR(msg));
        return 1;
    }
    HideToast(playerid);
    gToast[playerid][0] = CreatePlayerTextDraw(playerid, 215.0, 372.0, "LD_SPAC:white");
    PlayerTextDrawFont(playerid, gToast[playerid][0], 4);
    PlayerTextDrawTextSize(playerid, gToast[playerid][0], 210.0, 22.0);
    PlayerTextDrawColor(playerid, gToast[playerid][0], UI_PANEL);

    gToast[playerid][1] = CreatePlayerTextDraw(playerid, 215.0, 372.0, "LD_SPAC:white");
    PlayerTextDrawFont(playerid, gToast[playerid][1], 4);
    PlayerTextDrawTextSize(playerid, gToast[playerid][1], 3.0, 22.0);
    PlayerTextDrawColor(playerid, gToast[playerid][1], color);

    new str[96];
    strcat(str, text);
    gToast[playerid][2] = CreatePlayerTextDraw(playerid, 321.0, 378.0, str);
    StyleText(playerid, gToast[playerid][2], 0.2, UI_TEXT, 2, 1);

    for (new i = 0; i < 3; i++) PlayerTextDrawShow(playerid, gToast[playerid][i]);
    gToastOn[playerid] = true;
    gToastTimer[playerid] = SetTimerEx("ToastEnd", 3500, false, "dd", playerid, gSession[playerid]);
    return 1;
}

stock HideToast(playerid)
{
    if (!gToastOn[playerid]) return;
    gToastOn[playerid] = false;
    KillTimer(gToastTimer[playerid]);
    for (new i = 0; i < 3; i++) PlayerTextDrawDestroy(playerid, gToast[playerid][i]);
}

public ToastEnd(playerid, session)
{
    if (IsSamePlayer(playerid, session)) HideToast(playerid);
    return 1;
}

// Small bar in the bottom right corner: faction and donate coins.
stock UpdateHud(playerid)
{
    if (!gPlayerSpawned[playerid]) return;
    if (gCef[playerid]) {
        CEF_EmitEvent(playerid, CEF_BROWSER, "ui:hud", CEF_INT(gPlayerFaction[playerid]), CEF_INT(gPlayerDonate[playerid]));
        return;
    }
    new str[64];
    format(str, sizeof(str), "%s   ~w~%d coins", gFactionNames[gPlayerFaction[playerid]], gPlayerDonate[playerid]);
    if (!gHudOn[playerid]) {
        gHudOn[playerid] = true;
        gHud[playerid][0] = CreatePlayerTextDraw(playerid, 520.0, 424.0, "LD_SPAC:white");
        PlayerTextDrawFont(playerid, gHud[playerid][0], 4);
        PlayerTextDrawTextSize(playerid, gHud[playerid][0], 108.0, 16.0);
        PlayerTextDrawColor(playerid, gHud[playerid][0], UI_PANEL);
        gHud[playerid][1] = CreatePlayerTextDraw(playerid, 574.0, 427.0, str);
        StyleText(playerid, gHud[playerid][1], 0.2, UI_ACCENT, 2, 1);
        PlayerTextDrawShow(playerid, gHud[playerid][0]);
        PlayerTextDrawShow(playerid, gHud[playerid][1]);
        return;
    }
    PlayerTextDrawSetString(playerid, gHud[playerid][1], str);
}
