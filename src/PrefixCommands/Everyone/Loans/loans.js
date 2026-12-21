
const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ComponentType
} = require('discord.js');
const db = require("../../../Handlers/database");
// -----------------------------------------------------------------------------------------------------
// Format large numbers
function formatAmount(amount) {
  if (amount >= 1_000_000_000) {
    return (Math.floor(amount / 100_000_000) / 10)
      .toString().replace(/\.0$/, '') + 'b';
  }

  if (amount >= 1_000_000) {
    return (Math.floor(amount / 100_000) / 10)
      .toString().replace(/\.0$/, '') + 'm';
  }

  if (amount >= 1_000) {
    return (Math.floor(amount / 100) / 10)
      .toString().replace(/\.0$/, '') + 'k';
  }

  return amount.toString();
}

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
        // Retrieve Loan Requests
        const userIds = await db.loansrequest.keys();

        const loans = [];

        for (const userId of userIds) {

            const request = await db.loansrequest.get(userId) || {};

            if (!request) continue;

            loans.push([userId, request]);

        }

        // Dev Testing Console Logs
        // console.log(`[Loans] Loan Database contents ${loans}`);
        // console.log(`[Loans] Retrieved ${loans.length} loan requests.`);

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

            const embed = new EmbedBuilder()
                .setTitle("Current Loan Requests")
                .setDescription(
                    `There are currently **${loans.length}** pending loan requests.\n` +
                    `Page **${currentPage + 1}/${totalPages}**`
                )
                .setColor(0x207e37);

            for (const [userId, request] of pageLoans) {

                const amount = request.requestamount;
                const timestamp = request.timestamp;

                embed.addFields({
                    name: `Loan Request - <@${userId}>`,
                    value:
                        `**Amount:** ${formatAmount(amount)} FernCoins\n` +
                        `**Requested:** ${timestamp
                            ? `<t:${Math.floor(timestamp / 1000)}:R>`
                            : "Unknown"}`
                });

            }

            embed.setFooter({
                text: `Showing ${currentPage * loansPerPage + 1}-${Math.min((currentPage + 1) * loansPerPage, loans.length)} of ${loans.length} requests`
            });

            return embed;
        }

        // -----------------------------------------------------------------------------------------------------
        // Build Buttons
        function buildButtons() {

            return new ActionRowBuilder().addComponents(

                new ButtonBuilder()
                    .setCustomId("loans_previous")
                    .setEmoji("◀️")
                    .setStyle(ButtonStyle.Secondary)
                    .setDisabled(currentPage === 0),

                new ButtonBuilder()
                    .setCustomId("loans_next")
                    .setEmoji("▶️")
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
