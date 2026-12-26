const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const db = require('../../../Handlers/database');

const { HalloweenkeepOriginalColor } = require('../../../Utilities/Themes/Halloween/halloween');
const { ChristmaskeepOriginalColor } = require(`../../../Utilities/Themes/Christmas/christmas`);

const KeepOrignalColor = HalloweenkeepOriginalColor || ChristmaskeepOriginalColor;

const COOLDOWN_TIME = 60 * 1000; // 1 minute

module.exports = {
  name: 'blackjack-singleplayer',
  aliases: ['bj', 'blackjack'],

  async execute(message, args) {
    // ❌ No DMs
    if (!message.guild) {
      return message.reply('This command cannot be used in DMs.');
    }

    const { guild, author, channel } = message;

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

    const GLOBAL_COOLDOWN_KEY = `${guild.id}.blackjack-singleplayer`;

    const custom = await db.settings.get(`${guild.id}.currencyicon`)
    const ferns = await db.default.get("Default.ferns");

    const customname = await db.settings.get(`${guild.id}.currencyname`)
    const fernsname = await db.default.get("Default.name");

    // 🌐 GLOBAL COOLDOWN
    const lastUsed = await db.cooldowns.get(GLOBAL_COOLDOWN_KEY);
    const now = Date.now();

    if (lastUsed && now - lastUsed < COOLDOWN_TIME) {
      const remaining = Math.ceil((COOLDOWN_TIME - (now - lastUsed)) / 1000);
      return message.reply(`⏳ The blackjack command is on cooldown. Please wait ${remaining} seconds.`);
    }

    await db.cooldowns.set(GLOBAL_COOLDOWN_KEY, now);

    // ------------------------------------------------------
    // 🔄 MIGRATION — username_userid → userid
    // ------------------------------------------------------
    const safeUsername = author.username.replace(/\./g, '_');
    const oldKey = `${safeUsername}_${author.id}`;
    const newKey = `${author.id}`;

    let walletObj = await db.wallet.get(newKey);

    if (walletObj === undefined) {
      const oldWalletObj = await db.wallet.get(oldKey);

      if (oldWalletObj !== undefined) {
        await db.wallet.set(newKey, oldWalletObj);
        await db.wallet.delete(oldKey);
        walletObj = oldWalletObj;
      }
    }

    if (!walletObj || typeof walletObj !== 'object') {
      return message.reply(`❌ You don't have a wallet record yet.`);
    }

    let balance = parseInt(walletObj.balance);
    if (isNaN(balance)) {
      return message.reply(`❌ Your wallet balance is invalid. Please contact an admin.`);
    }

    // ------------------------------------------------------

    if (bet <= 0) {
      return message.reply('❌ Bet amount must be greater than zero.');
    }

    if (bet > balance) {
      return message.reply('❌ You don’t have enough balance to place this bet.');
    }

    console.log(
      `[🌿] [BLACKJACK-SINGLEPLAYER] [${new Date().toLocaleDateString("en-NZ", {timeZone: 'Pacific/Auckland'})}] ` +
      `[${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}] ` +
      `${guild.name} ${guild.id} ${author.username} used the blackjack-singleplayer command placing a bet of ${bet.toLocaleString()} ${customname || fernsname}.`
    );

    // 🎴 Blackjack Logic
    const drawCard = () => Math.floor(Math.random() * 10) + 1;

    let playerCards = [drawCard(), drawCard()];
    let dealerCards = [drawCard(), drawCard()];

    let playerTotal = playerCards.reduce((a, b) => a + b, 0);
    let dealerTotal = dealerCards.reduce((a, b) => a + b, 0);

    const checkPlayerBust = () => {
      if (playerTotal > 21) return 'lose';
      return null;
    };

    const checkFinalResult = () => {
      if (dealerTotal > 21) return 'win';
      if (playerTotal > dealerTotal) return 'win';
      if (playerTotal < dealerTotal) return 'lose';
      return 'tie';
    };

    const buttons = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('hit').setLabel('Hit').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId('stand').setLabel('Stand').setStyle(ButtonStyle.Secondary)
    );

    const gameEmbed = KeepOrignalColor(
      new EmbedBuilder()
      .setTitle('***♦️ \`BlackJack-SinglePlayer\` ♦️***')
      .setDescription(`***Placed Bet: ${custom || ferns}${bet.toLocaleString()} ${customname || fernsname}!***\n\n**\`Your move: Hit or Stand?\`**`)
      .setThumbnail(author.displayAvatarURL())
      .setColor(0x207e37)
      .addFields(
        { name: 'Your Cards', value: playerCards.join(', '), inline: true },
        { name: 'Your Total', value: playerTotal.toString(), inline: true },
        { name: `Dealer's Cards`, value: `${dealerCards[0]}, ?`, inline: false }
      )
    );

    const gameMsg = await channel.send({ embeds: [gameEmbed], components: [buttons] });

    const filter = i => i.user.id === author.id;
    const collector = gameMsg.createMessageComponentCollector({ filter, time: 60000 });

    collector.on('collect', async (btn) => {
      await btn.deferUpdate();

      if (btn.customId === 'hit') {
        playerCards.push(drawCard());
        playerTotal = playerCards.reduce((a, b) => a + b, 0);

        const bust = checkPlayerBust();
        if (bust) {
          collector.stop('bust');
          return;
        }
      }

      if (btn.customId === 'stand') {
        while (dealerTotal < 17) {
          dealerCards.push(drawCard());
          dealerTotal = dealerCards.reduce((a, b) => a + b, 0);
        }
        collector.stop('stand');
        return;
      }

      const updatedEmbed = KeepOrignalColor(
        new EmbedBuilder()
        .setTitle('***♣️ \`BlackJack-SinglePlayer\` ♣️***')
        .setDescription(`***Placed Bet: ${custom || ferns}${bet.toLocaleString()} ${customname || fernsname}!***\n\n**\`Your move: Hit or Stand?\`**`)
        .setThumbnail(author.displayAvatarURL())
        .setColor(0x207e37)
        .addFields(
          { name: 'Your Cards', value: playerCards.join(', '), inline: true },
          { name: 'Your Total', value: playerTotal.toString(), inline: true },
          { name: `Dealer's Cards`, value: `${dealerCards[0]}, ?`, inline: false }
        
        )
      );

      await gameMsg.edit({ embeds: [updatedEmbed], components: [buttons] });
    });

    collector.on('end', async (_, reason) => {
      let finalResult;

      if (reason === 'bust') {
        finalResult = 'lose';
      } else {
        finalResult = checkFinalResult();
      }

      if (finalResult === 'win') {
        balance += bet;
        console.log(
          `[🌿] [BLACKJACK-SINGLEPLAYER] [${new Date().toLocaleDateString("en-NZ", {timeZone: 'Pacific/Auckland'})}] ` +
          `[${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}] ` +
          `${guild.name} ${guild.id} ${author.username} won the bet of ${bet.toLocaleString()} ${customname || fernsname}`
        );
      }

      if (finalResult === 'lose') {
        balance -= bet;
        console.log(
          `[🌿] [BLACKJACK-SINGLEPLAYER] [${new Date().toLocaleDateString("en-NZ", {timeZone: 'Pacific/Auckland'})}] ` +
          `[${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}] ` +
          `${guild.name} ${guild.id} ${author.username} lost the bet of ${bet.toLocaleString()} ${customname || fernsname}`
        );
      }

      if (finalResult === 'tie') {
        console.log(
          `[🌿] [BLACKJACK-SINGLEPLAYER] [${new Date().toLocaleDateString("en-NZ", {timeZone: 'Pacific/Auckland'})}] ` +
          `[${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}] ` +
          `${guild.name} ${guild.id} ${author.username} tied and got the bet of ${bet.toLocaleString()} ${customname || fernsname} back!`
        );
      }

      walletObj.balance = balance;
      await db.wallet.set(newKey, walletObj);

      const resultEmbed = KeepOrignalColor(
        new EmbedBuilder()
        .setColor(finalResult === 'win' ? 0x00FF00 : finalResult === 'lose' ? 0xFF0000 : 0xFFFF00)
        .setTitle('***♠️ \`BlackJack Result\` ♠️***')
        .setDescription(`**You ${finalResult.toUpperCase()} ${custom || ferns}\`${bet.toLocaleString()}\` ${customname || fernsname}!**`)
        .setThumbnail(author.displayAvatarURL())
        .addFields(
          { name: 'Your Cards', value: playerCards.join(', '), inline: true },
          { name: 'Your Total', value: playerTotal.toString(), inline: true },
          { name: `Dealer's Cards`, value: dealerCards.join(', '), inline: false },
          { name: `Dealer's Total`, value: dealerTotal.toString(), inline: true },
          { name: '💰 __New Balance__', value: `${custom || ferns}・\`${balance.toLocaleString()}\``, inline: false }
        )
      );

      if (gameMsg.editable) {
        await gameMsg.edit({ embeds: [resultEmbed], components: [] });
      }
    });
  }
};
