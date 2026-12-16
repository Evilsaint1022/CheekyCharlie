const db = require('../../../Handlers/database');

module.exports = {
  name: 'afk',

  async execute(message, args) {

    if (message.channel.isDMBased()) {
            return message.reply({
                content: "This command cannot be used in DMs.",
                flags: 64
            });
        }

       if (!message.guild) return;
       if (message.author.bot) return;

        const guildId = message.guild.id;
        const guildName = message.guild.name;

        const Author = message.author.id;
        const AuthorName = message.author.tag;

        // Get message content after the command
        let messageContent = args.join(' ');

        let DefaultStatus = `${AuthorName} is AFK!`;
        
        // Fetch Afk status Database
        const AFKSTATUS = await db.afk_status.get(Author) || {};

        if (!messageContent) {
            messageContent = DefaultStatus;
            AFKSTATUS.afkstatus = messageContent
            await db.afk_status.set(Author, AFKSTATUS)
        } else {
            if (messageContent) {
                AFKSTATUS.afkstatus = messageContent
                await db.afk_status.set(Author, AFKSTATUS)
            }
        };

        const reply = await message.reply(`_You have set your afk status to ${messageContent}_`)

        console.log(`[🌿] [AFK] [${new Date().toLocaleDateString("en-NZ", {timeZone: 'Pacific/Auckland'})}] [${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}] ${guildName} ${guildId} ${message.author.tag} used the afk command. AFK STATUS: ${messageContent}`);


            setTimeout(async () => {
                try {
                    if (reply.deletable) await reply.delete();
                    if (message.deletable) await message.delete();
                } catch (err) {
                    if (err.code === 10008) return;
                    console.error('Error deleting pick message:', err);
                }
            }, 5000);
                return;
            }
};