// beg.js (PREFIX COMMAND)
const { EmbedBuilder } = require('discord.js');
const db = require("../../../Handlers/database");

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

const begCooldown = 60 * 1000; // 60 seconds Cooldown
const MIN_REWARD = 500;
const MAX_REWARD = 750;

const begPhrases = [
    "A kind stranger tosses you",
    "Someone takes pity on you and gives",
    "A traveler drops a few Ferns at your feet",
    "A generous soul hands you",
    "A passerby feels bad and gives you",
    "You hold out your hands and receive",
    "A hooded figure quietly gives you",
    "Someone flips you",
    "A stranger quietly gives you",
    "A kind passerby hands you",
    "A traveler spares you",
    "A wandering merchant gives you",
    "A friendly soul drops",
    "A mysterious stranger leaves you",
    "A generous traveler offers you",
    "A quiet benefactor gives you",
    "A passerby tosses you",
    "A hooded traveler hands you",
    "A stranger slips you",
    "A friendly face gives you",
    "A wandering soul spares you",
    "A traveler kindly gives you",
    "A generous stranger drops",
    "A quiet stranger leaves you",
    "A passing traveler hands you",
    "A kind soul tosses you",
    "A helpful stranger gives you",
    "A wandering stranger offers you",
    "A passerby quietly leaves you",
    "A traveler takes pity and gives you",
    "A stranger nods and gives you",
    "A friendly passerby drops",
    "A quiet traveler spares you",
    "Someone walking by tosses you",
    "A traveler shares",
    "A quiet benefactor drops",
    "A mysterious traveler hands you",
    "A kind wanderer gives you"
];

module.exports = {
    name: "beg",
    aliases: ['bg'],
    description: "Beg for a few Ferns... if you're lucky.",

    async execute(message, args) {

        // Block DMs
        if (message.channel.isDMBased()) {
            return message.reply({
                content: "This command cannot be used in DMs.",
                flags: 64
            });
        }

        const { author, guild } = message;
        const userId = author.id;
        const username = author.username;

        const custom = await db.settings.get(`${guild.id}.currencyicon`)
        let ferns = await db.default.get("Default.ferns");

        // For Testing Use Only
        // ferns = `🌿`

        const customname = await db.settings.get(`${guild.id}.currencyname`)
        const fernsname = await db.default.get("Default.name");

        const space = 'ㅤ';
        const top = `***🌿 \`${username} Begs!\` 🌿***`;
        const middle = `· · - ┈┈━━━━━━ ˚ . 🌿 . ˚ ━━━━━━┈┈ - · ·`;
        const bar = `**─────────────────────────────────**`;
        const bottom = `🌿 Come Back for More Soon! 🌿`;

        // Cooldown check
        const lastBeg = await db.lastclaim.get(`${userId}.beg`) || 0;
        const now = Date.now();

        if (now - lastBeg < begCooldown) {
            const timeLeft = Math.ceil((begCooldown - (now - lastBeg)) / 1000);

            return message.reply(
                `⏳ Begging too fast! You can beg again in **${timeLeft}s**.`
            );
        }

        // Random Reward Amount
        const reward = Math.floor(Math.random() * MAX_REWARD) + MIN_REWARD;

        // Random phrase
        const phrase = begPhrases[Math.floor(Math.random() * begPhrases.length)];

        // Get balances
        let balance = await db.wallet.get(`${userId}.balance`) || 0;
        let bank = await db.bank.get(`${userId}.bank`) || 0;

        // Add reward
        balance += reward;

        // Save
        await db.wallet.set(`${userId}.balance`, balance);
        await db.lastclaim.set(`${userId}.beg`, now);

        // Format amounts 
        const formattedBalance = formatAmount(balance); 
        const formattedBank = formatAmount(bank);

        // Spacing Formatting for the embed message! -------------
        let spacing = ``;

        // Debug Console Log
        // console.log(formattedBalance.length);

        if (formattedBalance.length === 6) {
            spacing = "  "
        } else if (formattedBalance.length === 5) {
            spacing = "   "
        } else if (formattedBalance.length === 4) {
            spacing = "    "
        } else if (formattedBalance.length === 3) {
            spacing = "    " 
        } else if (formattedBalance.length === 2) {
            spacing = "     "
        } else if (formattedBalance.length === 1) {
            spacing = "     "
        } else if (formattedBalance.length === 0) {
            spacing = "      "
        };
        // --------------------------------------------------------

        // Embed
        const embed = new EmbedBuilder()
            .setTitle(top)
            .setDescription(
                `_${phrase} **${custom || ferns}${reward.toLocaleString()} ${customname || fernsname}**!_\n` +
                `${middle}\n` +
                `ㅤ **💰__Wallet__    🏦__Bank__**\n` +
                `ㅤ ***${custom || ferns}・\`${formattedBalance}\`${spacing}${custom || ferns}・\`${formattedBank}\`***\n` +
                `${middle}`
            )
            .setFooter({ text: bottom })
            .setThumbnail(author.displayAvatarURL({ dynamic: true }))
            .setColor(0x207e37);

        await message.reply({ embeds: [embed] });

        console.log(
            `[🌿] [BEG] [${new Date().toLocaleDateString("en-NZ", {timeZone: 'Pacific/Auckland'})}] ` +
            `[${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}] ` +
            `${guild.name} ${guild.id} ${username} used the beg command and got ${reward.toLocaleString()} ${customname || fernsname}!`
        );
    }
};
