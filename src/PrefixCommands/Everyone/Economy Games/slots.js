const { EmbedBuilder } = require('discord.js');
const db = require('../../../Handlers/database');

const { HalloweenkeepOriginalColor } = require('../../../Utilities/Themes/Halloween/halloween');
const { ChristmaskeepOriginalColor } = require(`../../../Utilities/Themes/Christmas/christmas`);

const KeepOrignalColor = HalloweenkeepOriginalColor || ChristmaskeepOriginalColor;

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

const COOLDOWN_TIME = 60 * 1000; // 1 minute

// simple async sleep helper
const sleep = (ms) => new Promise(res => setTimeout(res, ms));

module.exports = {
  name: 'slots',
  description: 'Spin the slot machine and bet your balance!',

  async execute(message, args) {

    // ❌ No DMs
    if (message.channel.isDMBased()) {
      return message.reply("This command cannot be used in DMs.");
    }

    const { guild, author } = message;


    const custom = await db.settings.get(`${guild.id}.currencyicon`)
    const ferns = await db.default.get("Default.ferns");

    const customname = await db.settings.get(`${guild.id}.currencyname`)
    const fernsname = await db.default.get("Default.name");


    const balanceKey = `${author.id}.balance`;
    const GLOBAL_COOLDOWN_KEY = `${guild.id}.slots`;

    function parseAmount(input) {
    if (!input) return NaN;

    const value = input.toLowerCase().replace(/,/g, '').trim();

    const match = value.match(/^(\d+(?:\.\d+)?)([kmb])?$/);

    if (!match) return NaN;

    const number = parseFloat(match[1]);
    const suffix = match[2];

    const multipliers = {
      k: 1_000,
      m: 1_000_000,
      b: 1_000_000_000
    };

    return Math.floor(number * (multipliers[suffix] || 1));
  }

    // 🎯 Bet parsing
    const bet = parseAmount(args[0]);

    if (isNaN(bet)) {
      return message.reply(
        "Please provide a valid bet amount. Examples: `100`, `1k`, `2.5k`, `1m`."
      );
    }

    if (bet <= 0) {
      return message.reply("Bet amount must be greater than zero.");
    }

    // ⏳ Global cooldown
    const lastUsed = await db.cooldowns.get(GLOBAL_COOLDOWN_KEY);
    const now = Date.now();

    if (lastUsed && now - lastUsed < COOLDOWN_TIME) {
      const remaining = Math.ceil((COOLDOWN_TIME - (now - lastUsed)) / 1000);
      return message.reply(
        `⏳ The slots command is on global cooldown. Please wait ${remaining} more seconds.`
      );
    }

    await db.cooldowns.set(GLOBAL_COOLDOWN_KEY, now);

    // 💰 Balance
    let balance = parseInt(await db.wallet.get(balanceKey), 10);

    if (isNaN(balance)) {
      return message.reply("You don't have a valid balance record.");
    }

    if (bet > balance) {
      return message.reply("You don't have enough balance to place this bet.");
    }

    // 💸 Deduct bet upfront
    balance -= bet;
    await db.wallet.set(balanceKey, balance);

    console.log(
      `[🌿] [SLOTS] [${new Date().toLocaleDateString("en-NZ", {timeZone: 'Pacific/Auckland'})}] ` +
      `[${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}] ` +
      `${guild.name} ${guild.id} ${author.username} bet ${bet.toLocaleString()} ${customname || fernsname}`
    );

    // 🎰 Slot setup
    const symbols = ['🍒', '🍋', '🍉', '💎', '7️⃣'];

    const spin = () => ([
      symbols[Math.floor(Math.random() * symbols.length)],
      symbols[Math.floor(Math.random() * symbols.length)],
      symbols[Math.floor(Math.random() * symbols.length)]
    ]);

    // 🖼 Initial embed
    const baseEmbed = KeepOrignalColor( 
      new EmbedBuilder() 
      .setTitle('***🎰 \`Spinning the Slots\`***')
      .setColor(0x207e37)
      .setThumbnail(author.displayAvatarURL())
      .setDescription(`***Placed Bet: ${custom || ferns}\`${bet.toLocaleString()}\` ${customname || fernsname}!***\n\n***\`Slots Spinning...\`***`)
      .addFields({ name: 'Slots', value: '⬛ | ⬛ | ⬛' })
    );
    
    const slotMessage = await message.reply({ embeds: [baseEmbed] });

    // 🔄 Spin animation (SAFE)
    const maxSpins = 3;

    for (let i = 0; i < maxSpins; i++) {
      const current = spin();

      const spinningEmbed = KeepOrignalColor(
      EmbedBuilder.from(baseEmbed)
        .spliceFields(0, 1, {
          name: 'Slots',
          value: current.join(' | ')
        })
      );

      await slotMessage.edit({ embeds: [spinningEmbed] });
      await sleep(700);
    }

    // 🎲 Win logic (50/50)
    const win = Math.random() < 0.5;
    let final;

    if (win) {
      const symbol = symbols[Math.floor(Math.random() * symbols.length)];
      final = [symbol, symbol, symbol];
    } else {
      do {
        final = spin();
      } while (final[0] === final[1] && final[1] === final[2]);
    }

    let resultText;
    let resultColor;

    if (win) {
      const winnings = bet * 2;
      balance += winnings;
      await db.wallet.set(balanceKey, balance);

      resultText = `***🎉 You Won ${custom || ferns}\`${winnings.toLocaleString()}\` ${customname || fernsname}!***`;
      resultColor = 0x00FF00;

      console.log(`[🌿] [SLOTS] [${new Date().toLocaleDateString("en-NZ", {timeZone: 'Pacific/Auckland'})}] [${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}] ${guild.name} ${guild.id} ${author.username} WON ${winnings.toLocaleString()} ${customname || fernsname}.`);
    } else {
      resultText = `***😢 You Lost your bet of ${custom || ferns}\`${bet.toLocaleString()}\` ${customname || fernsname}!***`;
      resultColor = 0xFF0000;

      console.log(`[🌿] [SLOTS] [${new Date().toLocaleDateString("en-NZ", {timeZone: 'Pacific/Auckland'})}] [${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}] ${guild.name} ${guild.id} ${author.username} LOST ${bet.toLocaleString()} ${customname || fernsname}.`);
    }

    const formattedbalance = formatAmount(balance);

    // 🏁 Final result embed
    const resultEmbed = KeepOrignalColor(
      new EmbedBuilder()
      .setTitle('***🎰 \`Slots Result\`***')
      .setColor(resultColor)
      .setThumbnail(author.displayAvatarURL())
      .setDescription(resultText)
      .addFields(
        { name: 'Final Slot Results', value: final.join(' | ') },
        { name: '💰 __New Balance__', value: `***${custom || ferns}・\`${formattedbalance}\`***` }
      )
    );

    await slotMessage.edit({ embeds: [resultEmbed] });
  }
};
