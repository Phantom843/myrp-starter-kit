// ===========================================================================
// Player data
// ===========================================================================
new MySQL:gMySQL;

new gSession[MAX_PLAYERS];          // changes on every connect, guards late SQL results
new bool:gPlayerLogged[MAX_PLAYERS];
new bool:gPlayerSpawned[MAX_PLAYERS];
new gPlayerMoney[MAX_PLAYERS];
new gMoneyTick[MAX_PLAYERS];        // when the server last changed the money
new gPlayerSkin[MAX_PLAYERS];
new gPlayerDonate[MAX_PLAYERS];
new gPlayerAdmin[MAX_PLAYERS];
new gPlayerFaction[MAX_PLAYERS];
new gPlayerRank[MAX_PLAYERS];
new gPlayerItems[MAX_PLAYERS][MAX_ITEMS];
new gLoginTries[MAX_PLAYERS];
new gSalt[MAX_PLAYERS][SALT_LENGTH + 1];        // empty: the account still has an old MD5 password
new bool:gHasAccount[MAX_PLAYERS];
new bool:gAccountChecked[MAX_PLAYERS];
new bool:gCefWaited[MAX_PLAYERS];
new bool:gAuthBusy[MAX_PLAYERS];    // one password check at a time
new bool:gCef[MAX_PLAYERS];         // this player sees the HTML interface

new gJobDone[MAX_PLAYERS];          // deliveries
new gJobEarned[MAX_PLAYERS];

new gAdmAction[MAX_PLAYERS];        // button pressed in /adm, waits for a value
new gAdmTarget[MAX_PLAYERS];        // player picked in /adm
new gAdmTargetSession[MAX_PLAYERS]; // so a new player with the same id is not hit
new gAdmPage[MAX_PLAYERS];

new gWindow[MAX_PLAYERS];
new PlayerText:gUi[MAX_PLAYERS][MAX_UI];
new gUiAction[MAX_PLAYERS][MAX_UI];
new gUiCount[MAX_PLAYERS];
new PlayerText:gToast[MAX_PLAYERS][3];
new bool:gToastOn[MAX_PLAYERS];
new gToastTimer[MAX_PLAYERS];
new PlayerText:gHud[MAX_PLAYERS][2];
new bool:gHudOn[MAX_PLAYERS];

forward OnBanCheck(playerid, session);
forward OnCheckPlayer(playerid, session);
forward OnRegisterDone(playerid, session);
forward OnPasswordUpgrade(playerid, session);
forward OnLoginCheck(playerid, session);
forward OnInvLoad(playerid, session);
forward OnAdminLog(playerid, session);
forward JobTimeout(playerid, session);
forward DelayedKick(playerid, session);
forward ToastEnd(playerid, session);
forward LoginCamera(playerid, session);
forward LoginFallback(playerid, session);
forward CefReleaseEsc(playerid, session);
forward OnCefPageReady(playerid, browserid);
forward OnCefAuth(playerid, browserid, const password[]);
forward OnCefClick(playerid, browserid, action);
forward OnCefAdminValue(playerid, browserid, action, const value[]);

main()
{
    print("\n----------------------------------");
    print(" MyRP Starter Kit (Inv + Shop + Factions + Admin)");
    print("----------------------------------\n");
}
