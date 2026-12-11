
const { Events } = require('discord.js');
const db = require('../../Handlers/database');

module.exports = {
    name: Events.MessageCreate,
    async execute(message) {

        if (!message.guild) return;
        if (message.author.bot) return;

        const Author = message.author.id;
        const AuthorName = message.author.tag;

        const guildId = message.guild.id;
        const guildName = message.guild.name;

        // CHECK IF AUTHOR IS AFK
        const AFKSTATUS = await db.afk_status.get(`${Author}.afkstatus`);

        if (AFKSTATUS) {

            // REMOVE AFK STATUS
            await db.afk_status.delete(`${Author}`);

            console.log(`[🌿] [AFK_STATUS] [${new Date().toLocaleDateString("en-NZ", {timeZone: 'Pacific/Auckland'})}] [${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}] ${guildName} ${guildId} ${AuthorName}'s AFK Status Has Been Removed!`);

            // NOTIFY AUTHOR
            await message.reply('Welcome back! Your AFK status has been removed.');
        }

        // Get mentioned users
        const mentionedUsers = message.mentions.users;

        if (mentionedUsers.size === 0) return;

        // Check each mentioned user
        for (const [id, user] of mentionedUsers) {

            // Fetch AFK status
            const AFKSTATUS = await db.afk_status.get(`${id}.afkstatus`);

            // Check if user has an AFK status
            if (!AFKSTATUS) continue;

            // Reply with AFK status
            await message.reply(
                `**${user.tag}** is currently AFK: ${AFKSTATUS}`
            );
        }
    }
};
