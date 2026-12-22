
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ComponentType } = require('discord.js');
const db = require("../../../Handlers/database");

// -----------------------------------------------------------------------------------------------------

module.exports = {
    name: "loans",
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

        const userIds = await db.loansrequest.keys();

        // console.log("[Loans] Retrieved database keys:", userIds);

        const loans = [];
        const processedUsers = new Set();

        for (const key of userIds) {

            // Extract the Discord UserId from the database key
            const userId = String(key).match(/\d{17,20}/)?.[0];

            if (!userId || processedUsers.has(userId)) continue;

            const request = await db.loansrequest.get(`${userId}`);

            if (!request) continue;

            // Ensure one entry per UserId
            processedUsers.add(userId);

            loans.push([userId, request]);

        }

        // Dev Console Logs
        // console.log(`[Loans] Successfully loaded ${loans.length} loan requests.`);
        // console.log("[Loans] Final loan array:", loans);

        // -----------------------------------------------------------------------------------------------------
        // Pagination Variables
        const loansPerPage = 5;
        let currentPage = 0;

        const totalPages = Math.ceil(loans.length / loansPerPage);

        // -----------------------------------------------------------------------------------------------------
        // Build Embed
        function buildEmbed() {

            const start = currentPage * loansPerPage;
            const pageLoans = loans.slice(start, start + loansPerPage);
            const RequestedUserBlock = []

            for (const [userId, request] of pageLoans) {

                const amount = request.requestamount;
                const timestamp = request.timestamp;
                const status = request.status;
                const type = request.type;

                let ruserblock = `\n<@${userId}> \n✦ **Type: \`${type}\`**\n✦ **Status: \`${status}\`**\n✦ **Amount: ${custom || ferns}\`${amount.toLocaleString()}\` ${customname || fernsname}**\n✦ **Timestamp: ${timestamp ? `<t:${Math.floor(timestamp / 1000)}:R>` : "Unknown"}**\n`

                RequestedUserBlock.push(ruserblock);
            }

            const embed = new EmbedBuilder()
                .setDescription(
                    `**╭─── 🌿 \`The Current Loans\` 🌿 ───╮**\n` +
                    `${RequestedUserBlock || `There are no Loan Requests`}\n` +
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
        if (totalPages == 1) {

        collector.on('stopped')

        reply = await message.reply({
            embeds: [buildEmbed()],
            components: [buildButtons(true)]
        });
        return;

        }  else {
            
        reply = await message.reply({
            embeds: [buildEmbed()],
            components: [buildButtons(true)]
            });
        }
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
            // Stop button
            if (interaction.customId === "loans_stop") {

                collector.stop('stopped');

                await interaction.update({
                embeds: [buildEmbed()],
                components: [buildButtons(true)]
            })
            }
            // -----------------------------------------------------------------------------------------------------
            // Next Page
            if (interaction.customId === "loans_next") {
                currentPage++;
            }

            // -----------------------------------------------------------------------------------------------------
            // Update Embed
            await interaction.update({
                embeds: [buildEmbed()],
                components: [buildButtons()]
            });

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
