// ===========================================================================
// Dialogs
// ===========================================================================
public OnDialogResponse(playerid, dialogid, response, listitem, inputtext[])
{
    switch (dialogid) {
        case DIALOG_REGISTER, DIALOG_LOGIN: {
            if (gPlayerLogged[playerid]) return 1;
            UiRefresh(playerid, WIN_LOGIN);
            if (response) SubmitPassword(playerid, inputtext);
            return 1;
        }
        case DIALOG_ADMIN_INPUT: {
            new action = gAdmAction[playerid];
            gAdmAction[playerid] = -1;
            UiRefresh(playerid, WIN_ADMIN);     // the dialog takes the cursor, bring it back
            if (!response || action < 0 || !IsAdmin(playerid)) return 1;
            if (!HasAdminTarget(playerid)) return Notify(playerid, COLOR_ERROR, "This player has left!");
            return RunOnTarget(playerid, action, inputtext);
        }
    }
    return 0;
}
