// ===========================================================================
// Helpers
// ===========================================================================

// Copies the next word of string into result and moves index past it.
stock NextWord(const string[], &index, result[], maxlen = sizeof(result))
{
    new length = strlen(string), pos = 0;
    while (index < length && string[index] <= ' ') index++;
    while (index < length && string[index] > ' ') {
        if (pos < maxlen - 1) result[pos++] = string[index];
        index++;
    }
    result[pos] = EOS;
}

// Whole non-negative number only, so "abc" is rejected instead of becoming 0.
stock bool:ParseNumber(const string[], &value)
{
    new length = strlen(string);
    if (length == 0 || length > 9) return false;
    for (new i = 0; i < length; i++) {
        if (string[i] < '0' || string[i] > '9') return false;
    }
    value = strval(string);
    return true;
}

stock bool:IsSamePlayer(playerid, session)
{
    return IsPlayerConnected(playerid) && gSession[playerid] == session;
}

// Kick() drops the player before the last message arrives, so wait a little.
stock KickWithDelay(playerid)
{
    SetTimerEx("DelayedKick", 300, false, "dd", playerid, gSession[playerid]);
    return 1;
}

public DelayedKick(playerid, session)
{
    if (IsSamePlayer(playerid, session)) Kick(playerid);
    return 1;
}

// Reads the target id from a command. Returns INVALID_PLAYER_ID and tells the admin why.
stock ParseTarget(playerid, const text[], &index, const usage[])
{
    new word[16], target, msg[96];
    NextWord(text, index, word);
    if (!ParseNumber(word, target)) {
        format(msg, sizeof(msg), "Usage: %s", usage);
        Notify(playerid, COLOR_ERROR, msg);
        return INVALID_PLAYER_ID;
    }
    if (target >= MAX_PLAYERS || !IsPlayerConnected(target) || !gPlayerLogged[target]) {
        Notify(playerid, COLOR_ERROR, "Player is not online or not logged in!");
        return INVALID_PLAYER_ID;
    }
    return target;
}

stock bool:IsAdmin(playerid)
{
    if (gPlayerLogged[playerid] && gPlayerAdmin[playerid] >= 1) return true;
    Notify(playerid, COLOR_ERROR, "No access!");
    return false;
}
