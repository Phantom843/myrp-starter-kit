/*
    MyRP Starter Kit - SA-MP 0.3.7 gamemode (Pawn + MySQL R41-4)

    The code is in the folder "myrp":
      config.pwn     MySQL, prices, pay, colors, ids
      player.pwn     data of a player, forwards
      helpers.pwn    small functions used everywhere
      ui.pwn         windows on TextDraws for players without CEF, messages, HUD
      login.pwn      login screen, ban check, registration, passwords
      spawn.pwn      spawn, money, saving
      inventory.pwn  /inv
      shop.pwn       /shop
      job.pwn        /job, courier
      factions.pwn   /setfaction, /f
      admin.pwn      /adm and the admin commands
      adminlog.pwn   /alog, who did what
      dialogs.pwn    text input
      commands.pwn   list of all commands
      cef.pwn        HTML interface, pages are in scriptfiles/cef/myrp
*/

#include <a_samp>
#include <a_mysql>
#include <cef>

#include "myrp/config.pwn"
#include "myrp/player.pwn"
#include "myrp/helpers.pwn"
// ===========================================================================
// Server start / stop
// ===========================================================================
public OnGameModeInit()
{
    SetGameModeText(SERVER_TITLE);
    AddPlayerClass(0, SPAWN_POS, 0, 0, 0, 0, 0, 0);
    EnableStuntBonusForAll(0);      // money comes only from the server
    CreateJob();

    CEF_AddResource(CEF_RESOURCE);
    CEF_RegisterEvent("ui:ready", "OnCefPageReady");
    CEF_RegisterEvent("ui:auth", "OnCefAuth", Argument_String);
    CEF_RegisterEvent("ui:click", "OnCefClick", Argument_Integer);
    CEF_RegisterEvent("ui:value", "OnCefAdminValue", Argument_Integer, Argument_String);

    gMySQL = mysql_connect(MYSQL_HOST, MYSQL_USER, MYSQL_PASS, MYSQL_DB);
    if (mysql_errno(gMySQL) != 0) print("MySQL connection failed!");
    else print("MySQL connected!");
    return 1;
}

public OnGameModeExit()
{
    for (new i = 0; i < MAX_PLAYERS; i++) {
        if (IsPlayerConnected(i)) SavePlayer(i);
    }
    mysql_close(gMySQL);
    return 1;
}

public OnQueryError(errorid, const error[], const callback[], const query[], MySQL:handle)
{
    printf("[MySQL] error %d: %s (callback: %s)", errorid, error, callback);
    return 1;
}

#include "myrp/ui.pwn"
#include "myrp/login.pwn"
#include "myrp/spawn.pwn"
#include "myrp/inventory.pwn"
#include "myrp/shop.pwn"
#include "myrp/job.pwn"
#include "myrp/factions.pwn"
#include "myrp/admin.pwn"
#include "myrp/adminlog.pwn"
#include "myrp/dialogs.pwn"
#include "myrp/commands.pwn"
#include "myrp/cef.pwn"
