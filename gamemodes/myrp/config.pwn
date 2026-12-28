// ===========================================================================
// Settings
// ===========================================================================
#define MYSQL_HOST          "localhost"
#define MYSQL_USER          "root"
#define MYSQL_PASS          ""
#define MYSQL_DB            "samp_db"

#define SERVER_TITLE        "MyRP Starter Kit"
#define START_MONEY         5000

#define SHOP_MONEY_PRICE    50
#define SHOP_MONEY_AMOUNT   50000
#define SHOP_DEAGLE_PRICE   30
#define SHOP_DEAGLE_AMMO    100
#define SHOP_SKIN_PRICE     40
#define SHOP_SKIN_ID        294

#define DIALOG_REGISTER     1
#define DIALOG_LOGIN        2
#define DIALOG_ADMIN_INPUT  3

// Courier job. The pay is JOB_PAY_BASE + JOB_PAY_METER for every meter in a straight line.
#define JOB_OFFICE          2040.0, 1340.2, 10.8
#define JOB_VAN_MODEL       482
#define JOB_PAY_BASE        200
#define JOB_PAY_METER       1
#define JOB_TIP             25      // percent on top for a fast delivery
#define JOB_RANK_BONUS      10      // percent on top for every rank after the first
#define JOB_RANK_STEP       10      // deliveries to the next rank
#define JOB_MAX_RANK        5
#define JOB_MAX_SPEED       70      // meters per second, faster than any van: a teleport
#define JOB_TIME            900000  // ms, then the van and the order are taken back

#define SPAWN_POS           1958.3783, 1343.1572, 15.3746, 269.1425
#define MAX_LOGIN_TRIES     3
#define MIN_PASSWORD        4
#define MAX_PASSWORD        64

// HTML interface. The colors of the pages are in scriptfiles/cef/myrp/style.css
#define CEF_RESOURCE        "myrp"
#define CEF_PAGE            "http://cef/myrp/index.html"
#define CEF_BROWSER         1
#define CEF_WAIT            2500    // ms to wait for the CEF client before TextDraws are used
#define CEF_WAIT_PAGE       15000   // ms to wait for the page if the client is there

// Interface colors, RRGGBBAA. Change UI_ACCENT to recolor the whole server.
#define UI_ACCENT           0xD8FF3EFF
#define UI_ACCENT_HEX       "{D8FF3E}"
#define UI_ON_ACCENT        0x14121CFF
#define UI_PANEL            0x14121CF0
#define UI_CARD             0x262138FF
#define UI_DANGER           0xE0304CFF
#define UI_NEUTRAL          0x6B3DF0FF
#define UI_MUTED_BG         0x302A45FF
#define UI_TEXT             0xFFFFFFFF
#define UI_TEXT_DIM         0xB4AECBFF
#define UI_HOVER            0xA6C72AFF

#define COLOR_OK            0xD8FF3EFF
#define COLOR_ERROR         0xF2555AFF
#define COLOR_INFO          0xF5B83DFF
#define COLOR_FACTION       0x33AA33FF
#define COLOR_ADMIN         0xFF6347FF

#define MAX_ITEMS           5
#define MAX_ORDERS          3       // to choose from in /job
#define LOG_ROWS            10      // last actions in /alog
#define SALT_LENGTH         16
#define HASH_LENGTH         64

// Same order as the /adm buttons
#define ADM_KICK            0
#define ADM_BAN             1
#define ADM_GOTO            2
#define ADM_GET             3
#define ADM_SETHEALTH       4
#define ADM_SETMONEY        5
#define MAX_ADM_ACTIONS     6

// Windows
#define WIN_NONE            0
#define WIN_LOGIN           1
#define WIN_SHOP            2
#define WIN_INV             3
#define WIN_ADMIN           4
#define WIN_JOB             5
#define WIN_LOG             6

// Button actions
#define ACT_NONE            0
#define ACT_CLOSE           1
#define ACT_LOGIN           2
#define ACT_QUIT            3
#define ACT_PAGE_PREV       4
#define ACT_PAGE_NEXT       5
#define ACT_LOG             6
#define ACT_BACK            7       // from the log to the players
#define ACT_JOB_CANCEL      8
#define ACT_BUY             100     // + shop item
#define ACT_USE             200     // + inventory item
#define ACT_ADMIN           300     // + ADM_*
#define ACT_ORDER           400     // + order
#define ACT_PLAYER          1000    // + player id

#define MAX_UI              80      // TextDraws in one window
#define ADM_ROWS            10      // players on one page of /adm

new const gFactionNames[4][16] = {"Civilian", "LSPD", "Mafia", "EMS"};

new const gItemNames[MAX_ITEMS][32] = {
    "Medkit",
    "Armour",
    "Materials",
    "Pizza",
    "Lockpick"
};

// Model preview: model id, then rotation x, y, z, zoom and shift to the side
new const gItemModels[MAX_ITEMS] = {11738, 1242, 2912, 1582, 18644};
new const Float:gItemRot[MAX_ITEMS][5] = {
    {-20.0, 0.0, 30.0, 1.0, 0.0},
    {0.0, 0.0, 0.0, 1.0, 0.0},
    {-20.0, 0.0, 35.0, 1.0, 0.0},
    {-50.0, 0.0, 20.0, 1.0, 0.0},
    {0.0, 45.0, 90.0, 1.0, 0.0}
};

new const gShopModels[3] = {1212, 348, SHOP_SKIN_ID};
new const Float:gShopRot[3][5] = {
    {-45.0, 0.0, 25.0, 1.0, 0.0},
    {0.0, -20.0, 140.0, 1.1, -21.0},
    {-5.0, 0.0, 15.0, 1.0, 0.0}
};

new const gAdmNames[MAX_ADM_ACTIONS][16] = {"Kick", "Ban", "Go to", "Bring", "Set health", "Set money"};

new const gAdmUsage[MAX_ADM_ACTIONS][40] = {
    "/kick [id]",
    "/ban [id] [reason]",
    "/goto [id]",
    "/get [id]",
    "/sethealth [id] [0-100]",
    "/setmoney [id] [money]"
};
