
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } = require('discord.js');
const db = require("../../../Handlers/database");

// -----------------------------------------------------------------------------------------------------

module.exports = {
    name: "loans",
    aliases: ["loan"],
    description: "Check the current loan requests",

    async execute(message, args) {

        // -----------------------------------------------------------------------------------------------------
        // DM Check
        if (message.channel.isDMBased()) {
            return message.reply({
                content: "This command cannot be used in DMs.",
                flags: 64
            });
        }

        // -----------------------------------------------------------------------------------------------------
        // Configuration Settings
        const { guild, author } = message;
        const middle = `· · - ┈┈━━━━━━ ˚ . 🌿 . ˚ ━━━━━━┈┈ - · ·`;

        const custom = await db.settings.get(`${guild.id}.currencyicon`)
        let ferns = await db.default.get("Default.ferns");

        const customname = await db.settings.get(`${guild.id}.currencyname`)
        const fernsname = await db.default.get("Default.name");

        // -----------------------------------------------------------------------------------------------------
        // Retrieve Loan Requests
        // console.log("[Loans] Retrieving loan requests...");

        const UserRequests = await db.loansrequest.keys();
        const UserAccepted = await db.loansaccepted.keys();

        // Dev Console Log
        // console.log("[Loans] Retrieved database keys:");
        // console.log(`Requested: ${UserRequests}`);
        // console.log(`Accepted: ${UserAccepted}`);

        const loans = [];
        const processedUsers = new Set();

        // Requested Key Loop
        for (const key of UserRequests) {

            // Extract the Discord UserId from the database key
            const userId = String(key).match(/\d{17,20}/)?.[0];

            if (!userId || processedUsers.has(userId)) continue;

            const request = await db.loansrequest.get(`${userId}`) || {};

            if (!request) continue;

            // Ensure one entry per UserId
            processedUsers.add(userId);

            loans.push([userId, request]);

        }

        // Accepted Key Loop
        for (const key of UserAccepted) {

            // Extract the Discord UserId from the database key
            const userId = String(key).match(/\d{17,20}/)?.[0];

            if (!userId || processedUsers.has(userId)) continue;

            const accepted = await db.loansaccepted.get(`${userId}`) || {};

            if (!accepted) continue;

            // Ensure one entry per UserId
            processedUsers.add(userId);

            loans.push([userId, null, accepted]);

        }

        // Dev Console Logs
        // console.log(`[Loans] Successfully loaded ${loans.length} loans.`);
        // console.log("[Loans] Final loan array:", loans);

        // -----------------------------------------------------------------------------------------------------
        // Pagination Variables
        const loansPerPage = 5;
        let currentPage = 0;

        let totalPages = Math.ceil(loans.length / loansPerPage);

        // -----------------------------------------------------------------------------------------------------
        // Build Embed
        function buildEmbed() {

            const start = currentPage * loansPerPage;
            const pageLoans = loans.slice(start, start + loansPerPage);
            const RequestedUserBlock = [];

            for (const [userId, request, accepted] of pageLoans) {

            if (request) {
                let amount = request.amount;
                let timestamp = request.timestamp;
                let loanstatus = request.status;
                let userblock = `\n<@${userId}>\n✦ **Status: \`${loanstatus}\`**\n✦ **Amount: ${custom || ferns}\`${amount.toLocaleString()}\` ${customname || fernsname}**\n✦ **Timestamp: ${timestamp ? `<t:${Math.floor(timestamp / 1000)}:R>` : "Unknown"}**\n`;

                RequestedUserBlock.push(userblock);

            }
            
            if (accepted) {
                let amount = accepted.amount;
                let timestamp = accepted.timestamp;
                let loanstatus = accepted.status;
                let Claimed = accepted.claimer;
                let userblock = `\n<@${userId}>\n✦ **Status: \`${loanstatus}\`**\n✦ **Amount: ${custom || ferns}\`${amount.toLocaleString()}\` ${customname || fernsname}**\n✦ **Timestamp: ${timestamp ? `<t:${Math.floor(timestamp / 1000)}:R>` : "Unknown"}**\n✦ **Claimer: <@${Claimed}>**\n`;

                RequestedUserBlock.push(userblock);
            }
        };

            if (!loans || loans.length == 0) {
                totalPages = `1`
                userblock = `\n\n**\`There are no Loan Requests Currently\`**\n\n`
                RequestedUserBlock.push(userblock);
            };

            const embed = new EmbedBuilder()
                .setDescription(
                    `**╭─── 🌿 \`The Current Loans\` 🌿 ───╮**\n` +
                    `${RequestedUserBlock}\n` +
                    `**╰────────[ \`Page ${currentPage + 1}/${totalPages}\` ]─────────╯**`
                )
                .setColor(0x207e37)
                .setTimestamp()
                .setThumbnail(message.guild.iconURL())

            embed.setFooter({
                text: `Page ${currentPage + 1}/${totalPages}`,
                iconURL: message.client.user.displayAvatarURL()
            });

            return embed;
        }

        // -----------------------------------------------------------------------------------------------------
        // Build Buttons
        function buildButtons(disabled = false) {

            return new ActionRowBuilder().addComponents(

                new ButtonBuilder()
                    .setCustomId("loans_previous")
                    .setLabel("Back")
                    .setStyle(ButtonStyle.Secondary)
                    .setDisabled(disabled || currentPage === 0),

                new ButtonBuilder()
                    .setCustomId("loans_stop")
                    .setLabel("Stop")
                    .setStyle(ButtonStyle.Secondary)
                    .setDisabled(disabled),

                
                new ButtonBuilder()
                    .setCustomId("loans_next")
                    .setLabel("Next")
                    .setStyle(ButtonStyle.Secondary)
                    .setDisabled(disabled || currentPage >= totalPages - 1)

            );
        }

        // -----------------------------------------------------------------------------------------------------
        // Send Message
        const reply = await message.reply({
            embeds: [buildEmbed()],
            components: [buildButtons()]
        });

        // -----------------------------------------------------------------------------------------------------
        // Button Collector
        const collector = reply.createMessageComponentCollector({
            componentType: ComponentType.Button,
            time: 120_000
        });

        collector.on("collect", async interaction => {

            // Only allow the command executor to use the buttons
            if (interaction.user.id !== message.author.id) {
                return interaction.reply({
                    content: "These buttons aren't for you!",
                    ephemeral: true
                });
            }

            // -----------------------------------------------------------------------------------------------------
            // Previous Page
            if (interaction.customId === "loans_previous") {
                currentPage--;
            }

            // -----------------------------------------------------------------------------------------------------
            // Next Page
            if (interaction.customId === "loans_next") {
                currentPage++;
            }
            // -----------------------------------------------------------------------------------------------------
            // Stop button
            if (interaction.customId === "loans_stop") {

                collector.stop('stopped');

                await interaction.update({
                embeds: [buildEmbed()],
                components: [buildButtons(true)]
            })

            } else {

            // -----------------------------------------------------------------------------------------------------
            // Update Embed
            await interaction.update({
                embeds: [buildEmbed()],
                components: [buildButtons()]
            })};
            
        });

        // -----------------------------------------------------------------------------------------------------
        // Disable Buttons When Collector Ends
        collector.on("end", async () => {

            await reply.edit({
                components: [buildButtons(true)]
            }).catch(() => {});

        });

        console.log(
            `[🌿] [LOANS] [${new Date().toLocaleDateString("en-NZ", {timeZone: 'Pacific/Auckland'})}] ` +
            `[${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}] ` +
            `${guild.name} ${guild.id} ${author.username} used the loans command.`
        );

    }
};
