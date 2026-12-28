// ===========================================================================
// Login screen, ban check, register, login
// ===========================================================================
stock DrawLogin(playerid)
{
    new name[MAX_PLAYER_NAME];
    GetPlayerName(playerid, name, sizeof(name));

    UiRect(playerid, 40.0, 110.0, 170.0, 228.0, UI_PANEL);
    UiRect(playerid, 40.0, 110.0, 3.0, 228.0, UI_ACCENT);
    UiText(playerid, 58.0, 124.0, "MyRP", 0.62, UI_TEXT);
    UiText(playerid, 59.0, 156.0, "STARTER KIT", 0.2, UI_ACCENT);

    UiText(playerid, 59.0, 190.0, gHasAccount[playerid] ? ("Welcome back,") : ("Create an account for"), 0.2, UI_TEXT_DIM);
    UiText(playerid, 58.0, 202.0, name, 0.32, UI_TEXT);

    UiButton(playerid, 58.0, 244.0, 134.0, 24.0, gHasAccount[playerid] ? ("LOG IN") : ("REGISTER"), ACT_LOGIN);
    UiRect(playerid, 58.0, 276.0, 134.0, 24.0, UI_CARD, ACT_QUIT);
    UiText(playerid, 125.0, 283.4, "QUIT", 0.2, UI_TEXT, 2);
    UiText(playerid, 59.0, 315.0, "Inventory   Shop   Factions", 0.17, UI_TEXT_DIM);
}

stock ShowPasswordDialog(playerid)
{
    if (gPlayerLogged[playerid]) return 1;
    if (gHasAccount[playerid]) {
        ShowPlayerDialog(playerid, DIALOG_LOGIN, DIALOG_STYLE_PASSWORD, UI_ACCENT_HEX "MyRP {FFFFFF}| Log in",
            "{FFFFFF}Enter your password:", "Log in", "Back");
    } else {
        ShowPlayerDialog(playerid, DIALOG_REGISTER, DIALOG_STYLE_PASSWORD, UI_ACCENT_HEX "MyRP {FFFFFF}| Registration",
            "{FFFFFF}Choose a password\n{8C96A5}At least 4 characters", "Register", "Back");
    }
    return 1;
}

public LoginCamera(playerid, session)
{
    if (!IsSamePlayer(playerid, session) || gPlayerLogged[playerid]) return 1;
    SetPlayerTime(playerid, 22, 0);
    InterpolateCameraPos(playerid, 2075.0, 1290.0, 22.0, 2075.0, 1400.0, 26.0, 60000, CAMERA_MOVE);
    InterpolateCameraLookAt(playerid, 2015.0, 1545.0, 24.0, 2015.0, 1545.0, 24.0, 60000, CAMERA_MOVE);
    return 1;
}

// Login and registration both finish here: straight into the game, no class selection.
stock EnterGame(playerid)
{
    gPlayerLogged[playerid] = true;
    UiClose(playerid);
    SetPlayerTime(playerid, 12, 0);
    SetSpawnInfo(playerid, NO_TEAM, gPlayerSkin[playerid], SPAWN_POS, 0, 0, 0, 0, 0, 0);
    TogglePlayerSpectating(playerid, 0);
    RefreshAdminPanels();
}

public OnPlayerRequestClass(playerid, classid)
{
    // Spectating hides the class selection buttons under the login screen.
    if (!gPlayerLogged[playerid]) {
        TogglePlayerSpectating(playerid, 1);
        SetTimerEx("LoginCamera", 400, false, "dd", playerid, gSession[playerid]);
    }
    return 1;
}

public OnPlayerConnect(playerid)
{
    gSession[playerid]++;
    gPlayerLogged[playerid] = false;
    gPlayerSpawned[playerid] = false;
    gPlayerMoney[playerid] = 0;
    gPlayerSkin[playerid] = 0;
    gPlayerDonate[playerid] = 0;
    gPlayerAdmin[playerid] = 0;
    gPlayerFaction[playerid] = 0;
    gPlayerRank[playerid] = 0;
    gAdmAction[playerid] = -1;
    gAdmTarget[playerid] = INVALID_PLAYER_ID;
    gAdmPage[playerid] = 0;
    gLoginTries[playerid] = 0;
    gSalt[playerid][0] = EOS;
    gMoneyTick[playerid] = 0;
    ResetJob(playerid);
    gHasAccount[playerid] = false;
    gAccountChecked[playerid] = false;
    gAuthBusy[playerid] = false;
    gCefWaited[playerid] = false;
    gCef[playerid] = false;
    gWindow[playerid] = WIN_NONE;
    gUiCount[playerid] = 0;
    gToastOn[playerid] = false;
    gHudOn[playerid] = false;
    for (new i = 0; i < MAX_ITEMS; i++) gPlayerItems[playerid][i] = 0;

    new query[160], name[MAX_PLAYER_NAME];
    GetPlayerName(playerid, name, sizeof(name));
    mysql_format(gMySQL, query, sizeof(query), "SELECT reason, admin FROM bans WHERE username = '%e' ORDER BY id DESC LIMIT 1", name);
    mysql_tquery(gMySQL, query, "OnBanCheck", "dd", playerid, gSession[playerid]);
    return 1;
}

public OnBanCheck(playerid, session)
{
    if (!IsSamePlayer(playerid, session)) return 1;

    if (cache_num_rows() > 0) {
        new reason[128], admin[MAX_PLAYER_NAME], msg[144];
        cache_get_value_name(0, "reason", reason);
        cache_get_value_name(0, "admin", admin);
        format(msg, sizeof(msg), "You are banned by %s. Reason: %s", admin, reason);
        SendClientMessage(playerid, COLOR_ERROR, msg);
        return KickWithDelay(playerid);
    }

    new query[128], name[MAX_PLAYER_NAME];
    GetPlayerName(playerid, name, sizeof(name));
    mysql_format(gMySQL, query, sizeof(query), "SELECT salt FROM users WHERE username = '%e'", name);
    mysql_tquery(gMySQL, query, "OnCheckPlayer", "dd", playerid, session);
    return 1;
}

public OnCheckPlayer(playerid, session)
{
    if (!IsSamePlayer(playerid, session)) return 1;

    gHasAccount[playerid] = cache_num_rows() > 0;
    if (gHasAccount[playerid]) cache_get_value_name(0, "salt", gSalt[playerid], SALT_LENGTH + 1);
    gAccountChecked[playerid] = true;
    if (gCef[playerid]) return UiOpen(playerid, WIN_LOGIN);
    SetTimerEx("LoginFallback", CEF_WAIT, false, "dd", playerid, session);  // see OnCefPageReady
    return 1;
}

// No HTML page yet. Without the CEF client show the TextDraw login, otherwise wait once more.
public LoginFallback(playerid, session)
{
    if (!IsSamePlayer(playerid, session) || gPlayerLogged[playerid] || gWindow[playerid] != WIN_NONE) return 1;
    if (CEF_PlayerHasPlugin(playerid) && !gCefWaited[playerid]) {
        gCefWaited[playerid] = true;
        SetTimerEx("LoginFallback", CEF_WAIT_PAGE, false, "dd", playerid, session);
        return 1;
    }
    return UiOpen(playerid, WIN_LOGIN);
}

// Passwords are stored as SHA-256 of the password and a salt, which is different for every account,
// so equal passwords look different in the database and ready-made hash tables are useless.
stock HashPassword(const password[], const salt[], hash[], size = sizeof(hash))
{
    new pass[MAX_PASSWORD + 1], key[SALT_LENGTH + 1];   // a_samp.inc wants non-const strings
    strcat(pass, password);
    strcat(key, salt);
    SHA256_PassHash(pass, key, hash, size);
}

stock MakeSalt(salt[], size = sizeof(salt))
{
    new const chars[] = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
    for (new i = 0; i < size - 1; i++) salt[i] = chars[random(sizeof(chars) - 1)];
    salt[size - 1] = EOS;
}

// The dialogs and the HTML login page both end up here.
stock SubmitPassword(playerid, const password[])
{
    if (gPlayerLogged[playerid] || gAuthBusy[playerid] || !gAccountChecked[playerid]) return 1;
    if (strlen(password) < MIN_PASSWORD && !gHasAccount[playerid]) return Notify(playerid, COLOR_ERROR, "Password too short, 4 characters minimum");
    if (strlen(password) > MAX_PASSWORD) return Notify(playerid, COLOR_ERROR, "Password too long, 64 characters maximum");

    new query[768], name[MAX_PLAYER_NAME], salt[SALT_LENGTH + 1], hash[HASH_LENGTH + 1];
    GetPlayerName(playerid, name, sizeof(name));

    if (!gHasAccount[playerid]) {
        MakeSalt(salt);
        HashPassword(password, salt, hash);
        mysql_format(gMySQL, query, sizeof(query), "INSERT INTO users (username, password, salt, money, skin) VALUES ('%e', '%s', '%s', %d, 0)", name, hash, salt, START_MONEY);
        mysql_tquery(gMySQL, query, "OnRegisterDone", "dd", playerid, gSession[playerid]);
        return 1;
    }

    gAuthBusy[playerid] = true;
    if (gSalt[playerid][0] == EOS) {
        // Account from the time of MD5: if the old password fits, it is replaced right here.
        // The queries of one player run in order, so the login below already sees the new hash.
        MakeSalt(gSalt[playerid], SALT_LENGTH + 1);
        HashPassword(password, gSalt[playerid], hash);
        mysql_format(gMySQL, query, sizeof(query), "UPDATE users SET password = '%s', salt = '%s' WHERE username = '%e' AND salt = '' AND password = MD5('%e')",
            hash, gSalt[playerid], name, password);
        mysql_tquery(gMySQL, query, "OnPasswordUpgrade", "dd", playerid, gSession[playerid]);
    }
    HashPassword(password, gSalt[playerid], hash);
    mysql_format(gMySQL, query, sizeof(query), "SELECT money, skin, donate, admin, faction_id, faction_rank, job_done, job_earned FROM users WHERE username = '%e' AND password = '%s'", name, hash);
    mysql_tquery(gMySQL, query, "OnLoginCheck", "dd", playerid, gSession[playerid]);
    return 1;
}

// Wrong password for an MD5 account: nothing was changed, so the next try starts from MD5 again.
public OnPasswordUpgrade(playerid, session)
{
    if (IsSamePlayer(playerid, session) && cache_affected_rows() == 0) gSalt[playerid][0] = EOS;
    return 1;
}

// Runs only if the INSERT succeeded, so a taken name can never get in this way.
public OnRegisterDone(playerid, session)
{
    if (!IsSamePlayer(playerid, session)) return 1;

    gPlayerMoney[playerid] = START_MONEY;
    EnterGame(playerid);
    Notify(playerid, COLOR_OK, "You are registered!");
    return 1;
}

public OnLoginCheck(playerid, session)
{
    if (!IsSamePlayer(playerid, session) || gPlayerLogged[playerid]) return 1;

    gAuthBusy[playerid] = false;
    if (cache_num_rows() == 0) {
        gLoginTries[playerid]++;
        if (gLoginTries[playerid] >= MAX_LOGIN_TRIES) {
            SendClientMessage(playerid, COLOR_ERROR, "Wrong password. You have been kicked.");
            gAuthBusy[playerid] = true;     // no more guesses while the kick is on its way
            if (gCef[playerid]) CefGoodbye(playerid, "Wrong password. You have been kicked.");
            return KickWithDelay(playerid);
        }
        new msg[48];
        format(msg, sizeof(msg), "Wrong password, attempts left: %d", MAX_LOGIN_TRIES - gLoginTries[playerid]);
        return Notify(playerid, COLOR_ERROR, msg);
    }

    cache_get_value_name_int(0, "money", gPlayerMoney[playerid]);
    cache_get_value_name_int(0, "skin", gPlayerSkin[playerid]);
    cache_get_value_name_int(0, "donate", gPlayerDonate[playerid]);
    cache_get_value_name_int(0, "admin", gPlayerAdmin[playerid]);
    cache_get_value_name_int(0, "faction_id", gPlayerFaction[playerid]);
    cache_get_value_name_int(0, "faction_rank", gPlayerRank[playerid]);
    cache_get_value_name_int(0, "job_done", gJobDone[playerid]);
    cache_get_value_name_int(0, "job_earned", gJobEarned[playerid]);

    if (gPlayerFaction[playerid] < 0 || gPlayerFaction[playerid] > 3) gPlayerFaction[playerid] = 0;
    EnterGame(playerid);
    Notify(playerid, COLOR_OK, "You are logged in!");

    new query[128], name[MAX_PLAYER_NAME];
    GetPlayerName(playerid, name, sizeof(name));
    mysql_format(gMySQL, query, sizeof(query), "SELECT item_id, amount FROM player_items WHERE username = '%e'", name);
    mysql_tquery(gMySQL, query, "OnInvLoad", "dd", playerid, session);
    return 1;
}

public OnInvLoad(playerid, session)
{
    if (!IsSamePlayer(playerid, session)) return 1;

    new rows = cache_num_rows();
    for (new i = 0; i < rows; i++) {
        new item_id, amount;
        cache_get_value_name_int(i, "item_id", item_id);
        cache_get_value_name_int(i, "amount", amount);
        if (item_id >= 0 && item_id < MAX_ITEMS) gPlayerItems[playerid][item_id] = amount;
    }
    return 1;
}
