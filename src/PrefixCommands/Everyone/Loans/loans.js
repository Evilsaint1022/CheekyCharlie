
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
        const { guild } = message;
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
        const loansPerPage = 15;
        let currentPage = 0;

        const totalPages = Math.ceil(loans.length / loansPerPage);

        // -----------------------------------------------------------------------------------------------------
        // Build Embed
        function buildEmbed() {

            const start = currentPage * loansPerPage;
            const pageLoans = loans.slice(start, start + loansPerPage);
            const UserBlock = []

            for (const [userId, request] of pageLoans) {

                const amount = request.requestamount;
                const timestamp = request.timestamp;

                let userblock = `\n**Loan Request:** <@${userId}> \n**Amount:** ${custom || ferns}\`${amount.toLocaleString()}\` ${customname || fernsname}\n**Requested:** ${timestamp ? `<t:${Math.floor(timestamp / 1000)}:R>` : "Unknown"}\n`

                UserBlock.push(userblock);
            }

            const embed = new EmbedBuilder()
                .setTitle(`🌿 \`Current Loan Requests\` 🌿`)
                .setDescription(
                    `There are currently **${loans.length}** pending loan requests.\n` + 
                    `${middle}` +
                    `${UserBlock}` +
                    `${middle}`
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
        function buildButtons() {

            return new ActionRowBuilder().addComponents(

                new ButtonBuilder()
                    .setCustomId("loans_previous")
                    .setLabel("Back")
                    .setStyle(ButtonStyle.Secondary)
                    .setDisabled(currentPage === 0),
                
                new ButtonBuilder()
                    .setCustomId("loans_next")
                    .setLabel("Next")
                    .setStyle(ButtonStyle.Secondary)
                    .setDisabled(currentPage >= totalPages - 1)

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
            // BLANK FOR NOW!!!!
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

            const disabledButtons = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId("loans_previous")
                    .setEmoji("◀️")
                    .setStyle(ButtonStyle.Secondary)
                    .setDisabled(true),

                new ButtonBuilder()
                    .setCustomId("loans_next")
                    .setEmoji("▶️")
                    .setStyle(ButtonStyle.Secondary)
                    .setDisabled(true)
            );

            await reply.edit({
                components: [disabledButtons]
            }).catch(() => {});

        });

        console.log("Loans Command Works!");

    }
};
