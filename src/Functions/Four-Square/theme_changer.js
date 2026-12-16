const path = require('path');
const cron = require('node-cron');

const db = require("../../Handlers/database");

// -----------------------------------------------------------------------------------------------------
// Testing Code Section:
// const GuildId = "1502175645801906216";
// const CronTime = "* * * * *"; // Every 1 minute
// -----------------------------------------------------------------------------------------------------

// -----------------------------------------------------------------------------------------------------
// Production Code:
const GuildId = "1495254374971084961";
const CronTime = "0 5 * * *"; // Runs everyday at 5am to check if its active or not.
let scheduledTask = null;
// -----------------------------------------------------------------------------------------------------

// -----------------------------------------------------------------------------------------------------
// CheekyCharlie Icons Fetch
const DefaultBotIcon = path.join(__dirname, `../../Utilities/CheekyCharlie/Icons/cheekycharlie.png`);
const HalloweenBotIcon = path.join (__dirname, `../../Utilities/CheekyCharlie/Icons/cheekycharlie_halloween.png`);
const ChristmasBotIcon = path.join(__dirname, `../../Utilities/CheekyCharlie/Icons/cheekycharlie_christmas.png`);
// -----------------------------------------------------------------------------------------------------

// -----------------------------------------------------------------------------------------------------
// CheekyCharlie Banner Fetch
const DefaultBotBanner = path.join(__dirname, `../../Utilities/CheekyCharlie/Banners/defaultbanner.png`);
const HalloweenBotBanner = path.join(__dirname, `../../Utilities/CheekyCharlie/Banners/halloweenbanner.png`);
const ChristmasBotBanner = path.join(__dirname, `../../Utilities/CheekyCharlie/Banners/christmasbanner.png`);
// -----------------------------------------------------------------------------------------------------

// -----------------------------------------------------------------------------------------------------
// Four-Square Server Icons Fetch
const DefaultIcon = path.join(__dirname, `../../Utilities/Four-Square/Icons/foursquare_icon.png`);
const HalloweenIcon = path.join(__dirname,`../../Utilities/Four-Square/Icons/foursquare_halloween_icon.png`);
const ChristmasIcon = path.join(__dirname, `../../Utilities/Four-Square/Icons/foursquare_christmas_icon.png`);
// -----------------------------------------------------------------------------------------------------

// -----------------------------------------------------------------------------------------------------
// Fetching existing Settings
const settings = db.settings.get(`${GuildId}`) || {};

// Initialise DefaultIconUpdated if it doesn't exist
settings.DefaultUpdated ??= false;

// Save settings
db.settings.set(`${GuildId}`, settings);

let DefaultUpdated = settings.DefaultUpdated || false;
let HalloweenUpdated = settings.HalloweenUpdated || false;
let ChristmasUpdated = settings.ChristmasUpdated || false;

// ---------------------------------------------------------------------------------------------------------

async function Theme_Changer(client) {

    const date = new Date().toLocaleDateString('en-NZ', {
        month: '2-digit',
    });

    // -----------------------------------------------------------------------------------------------------
    try {
        guild = await client.guilds.fetch(GuildId);
    if (!guild) {
        console.log('[❌] [THEME-CHANGER] Guild not found.');
        return;
    };
    } catch (error) {
        return;
    };
    // -----------------------------------------------------------------------------------------------------

    // -----------------------------------------------------------------------------------------------------
    // Declared Dates for the Events
    const halloween = await (date == `10`);
    const christmas = await (date == `12`);
    // -----------------------------------------------------------------------------------------------------

    // -----------------------------------------------------------------------------------------------------
    // Where events will be combined into one for the sake of boolean :3
    let events = (halloween, christmas);
    // -----------------------------------------------------------------------------------------------------

    // -----------------------------------------------------------------------------------------------------
    // // // // // // // // //  HALLOWEEN SECTION // // // // // // // // // // // // // // // // // // 

    // Checks if halloween has already Run.
    if (halloween && HalloweenUpdated == true) {
        console.log(`[✅] [THEME-CHANGER] [${new Date().toLocaleDateString("en-NZ", {timeZone: 'Pacific/Auckland'})}] [${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}] ${guild.name} ${guild.id} Has already Ran and changes have already been made.`)
        return;
    }

    // If its October and has not already run...
    if (halloween) try {
        await guild.setIcon(HalloweenIcon);
        await client.user.setAvatar(HalloweenBotIcon);
        await client.user.setBanner(HalloweenBotBanner);
        await db.settings.set(`${GuildId}.HalloweenUpdated`, true);
        await db.settings.delete(`${GuildId}.DefaultUpdated`)
        console.log(`[✅] [THEME-CHANGER] [${new Date().toLocaleDateString("en-NZ", {timeZone: 'Pacific/Auckland'})}] [${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}] ${guild.name} ${guild.id} Updated to the Halloween Theme.`);
        return;
     } catch (error) {
        if (error.code == 50035) { 
        console.log(`[THEME-CHANGER] HALLOWEEN - You are being Rate Limited!`.bold.red) 
        return;
        }
        console.error('[❌] [THEME-CHANGER] Failed to update:', error );
    }
    // ------------------------------------------------------------------------------------------------------
    // // // // // // // // // CHRISTMAS SECTION // // // // // // // // // // // // // // // // // // 

    // Checks if Christmas has already Run.
    if (christmas && ChristmasUpdated == true) {
        console.log(`[✅] [THEME-CHANGER] [${new Date().toLocaleDateString("en-NZ", {timeZone: 'Pacific/Auckland'})}] [${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}] ${guild.name} ${guild.id} Has already Ran and changes have already been made.`)
        return;
    }

    if (christmas) try {
        await guild.setIcon(ChristmasIcon);
        await client.user.setAvatar(ChristmasBotIcon);
        await client.user.setBanner(ChristmasBotBanner);
        await db.settings.set(`${GuildId}.ChristmasUpdated`, true);
        await db.settings.delete(`${GuildId}.DefaultUpdated`)
        console.log(`[✅] [THEME-CHANGER] [${new Date().toLocaleDateString("en-NZ", {timeZone: 'Pacific/Auckland'})}] [${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}] ${guild.name} ${guild.id} Updated to the Christmas Theme.`);
        return;
    } catch (error) {
        if (error.code == 50035) { 
        console.log(`[THEME-CHANGER] CHRISTMAS - You are being Rate Limited!`.bold.red) 
        return;
        }
        console.error('[❌] [THEME-CHANGER] Failed to update:', error );
    }
    // -----------------------------------------------------------------------------------------------------
    //
    // ELSE RESORTS TO SETTING THE ICON BACK TO NORMAL AGAIN!!!
    //
    // -----------------------------------------------------------------------------------------------------
    // Checks if DefaulIcon has already Ran.
    if (!events && DefaultUpdated == true) {
    console.log(`[✅] [THEME-CHANGER] [${new Date().toLocaleDateString("en-NZ", {timeZone: 'Pacific/Auckland'})}] [${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}] ${guild.name} ${guild.id} Has already Ran and changes have already been made.`)
    return;
    }

    // Else the Default Icon Gets Set.
    if (!events && DefaultUpdated == false ) try {
        await guild.setIcon(DefaultIcon);
        await client.user.setAvatar(DefaultBotIcon);
        await client.user.setBanner(DefaultBotBanner);
        await db.settings.delete(`${GuildId}.HalloweenUpdated`);
        await db.settings.delete(`${GuildId}.ChristmasUpdated`);
        await db.settings.set(`${GuildId}.DefaultUpdated`, true);
        console.log(`[✅] [THEME-CHANGER] [${new Date().toLocaleDateString("en-NZ", {timeZone: 'Pacific/Auckland'})}] [${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}] ${guild.name} ${guild.id} Updated to the Default Theme.`);
        return;
     } catch (error) {
        if (error.code == 50035) { 
        console.log(`[THEME-CHANGER] DEFAULT - You are being Rate Limited!`.bold.red) 
        return;
        }
        console.error('[❌] [THEME-CHANGER] Failed to update:', error );
    }
};
    // -----------------------------------------------------------------------------------------------------

    // Cron Timer & Exporting the Function.
    async function StartThemeChanger(client) {
        scheduledTask = cron.schedule(CronTime, async () => {
            Theme_Changer(client);
        }, {
            scheduled: true,
            timezone: 'Pacific/Auckland'
        });
    }    
    // -----------------------------------------------------------------------------------------------------

    // Function Exporting.
    module.exports = Theme_Changer;
    module.exports = StartThemeChanger