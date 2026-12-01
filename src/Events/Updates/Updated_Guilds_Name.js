const { Events } = require('discord.js');
const db = require('../../Handlers/database');

module.exports = {
    name: Events.GuildUpdate,
    async execute(oldGuild, newGuild, client) {
        if (oldGuild.name !== newGuild.name) {
            await console.log(`[⚙️] [GUILD-UPDATE] [${new Date().toLocaleDateString("en-NZ", {timeZone: 'Pacific/Auckland'})}] [${new Date().toLocaleTimeString('en-NZ', { timeZone: 'Pacific/Auckland' })}] [${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}] Updated Guild Name: (OLD: ${oldGuild.name}) -> (NEW: ${newGuild.name}).`);
        }
    }
};