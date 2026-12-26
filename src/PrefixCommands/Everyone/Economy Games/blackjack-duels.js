const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const db = require('../../../Handlers/database');

const { HalloweenkeepOriginalColor } = require('../../../Utilities/Themes/Halloween/halloween');
const { ChristmaskeepOriginalColor } = require(`../../../Utilities/Themes/Christmas/christmas`);

const KeepOrignalColor = HalloweenkeepOriginalColor || ChristmaskeepOriginalColor;

const COOLDOWN_TIME = 60 * 1000; // 1 minute

module.exports = {
  name: 'blackjack-duels',
  aliases: ['bjd', 'blackjackduel'],

  async execute(message, args) {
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

    const opponent = message.mentions.users.first();

    // 🎯 Bet parsing
    const bet = parseAmount(args[0]);

    const custom = await db.settings.get(`${guild.id}.currencyicon`)
    const ferns = await db.default.get("Default.ferns");

    const customname = await db.settings.get(`${guild.id}.currencyname`)
    const fernsname = await db.default.get("Default.name");

    if (!opponent) return message.reply('❌ You must mention a user to challenge.');

    if (opponent.bot || opponent.id === author.id)
      return message.reply('❌ You can’t challenge bots or yourself.');

    if (isNaN(bet)) {
      return message.reply(
        "Please provide a valid bet amount. Examples: `100`, `1k`, `2.5k`, `1m`."
      );
    }

    const GLOBAL_COOLDOWN_KEY = `${guild.id}.blackjack-duels`;
    const lastUsed = await db.cooldowns.get(GLOBAL_COOLDOWN_KEY);
    const now = Date.now();

    if (lastUsed && now - lastUsed < COOLDOWN_TIME) {
      const remaining = Math.ceil((COOLDOWN_TIME - (now - lastUsed)) / 1000);
      return message.reply(`⏳ Blackjack duels is on cooldown for ${remaining}s.`);
    }

    await db.cooldowns.set(GLOBAL_COOLDOWN_KEY, now);

    const balanceKeyChallenger = `${author.id}.balance`;
    const balanceKeyOpponent = `${opponent.id}.balance`;

    let challengerBalance = parseInt(await db.wallet.get(balanceKeyChallenger) ?? 0);
    let opponentBalance = parseInt(await db.wallet.get(balanceKeyOpponent) ?? 0);

    if (challengerBalance < bet)
      return message.reply(`❌ You don’t have enough balance to bet ${custom || ferns}${bet}.`);
    if (opponentBalance < bet)
      return message.reply(`❌ ${opponent.username} doesn’t have enough balance.`);

    console.log(`[🌿] [BLACKJACK-DUELS] [${new Date().toLocaleDateString("en-NZ", {timeZone: 'Pacific/Auckland'})}] [${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}] ${guild.name} ${guild.id} ${author.username} challenged ${opponent.username} for ${bet} ${customname || fernsname}.`);

    const inviteRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('accept').setLabel('Accept').setStyle(ButtonStyle.Success),
      new ButtonBuilder().setCustomId('decline').setLabel('Decline').setStyle(ButtonStyle.Danger)
    );

    const inviteMsg = await channel.send({
      content: `${opponent}, you’ve been challenged by ${author} for ${custom ||ferns}${bet}!`,
      components: [inviteRow]
    });

    const inviteCollector = inviteMsg.createMessageComponentCollector({
      filter: i => i.user.id === opponent.id,
      time: 30000
    });

    inviteCollector.on('collect', async btn => {
      if (btn.customId === 'decline') {
        console.log(`[🌿] [BLACKJACK-DUELS] [${new Date().toLocaleDateString("en-NZ", {timeZone: 'Pacific/Auckland'})}] [${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}] ${guild.name} ${guild.id} ${opponent.username} declined the duel`);
        return btn.update({ content: '❌ Challenge declined.', components: [] });
      }

      await btn.update({ content: '✅ Challenge accepted! Starting blackjack...', components: [] });
      inviteCollector.stop();

      console.log(`[🌿] [BLACKJACK-DUELS] [${new Date().toLocaleDateString("en-NZ", {timeZone: 'Pacific/Auckland'})}] [${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}] ${guild.name} ${guild.id} Duel started between ${author.username} and ${opponent.username}`);

      const drawCard = () => Math.floor(Math.random() * 10) + 1;
      const calcTotal = cards => cards.reduce((a, b) => a + b, 0);

      let challengerCards = [drawCard(), drawCard()];
      let opponentCards = [drawCard(), drawCard()];

      let turn = author.id;
      let stands = { [author.id]: false, [opponent.id]: false };

      const buttons = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('hit').setLabel('Hit').setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId('stand').setLabel('Stand').setStyle(ButtonStyle.Secondary)
      );

      const makeEmbed = () => ({
        color: 0xffffff,
        title: '***♦️ \`Blackjack Duel\` ♦️***',
        description: `***${author.username} vs ${opponent.username}***\n\n**Bet: ${custom || ferns}\`${bet.toLocaleString()}\` ${customname || fernsname}**`,
        fields: [
          {
            name: `***\`${author.username}'s Cards\`***`,
            value: challengerCards.join(', ')
          },
          {
            name: `***\`${opponent.username}'s Cards\`***`,
            value: turn === author.id ? 'Hidden' : opponentCards.join(', ')
          },
          {
            name: 'Turn',
            value: `<@${turn}>`
          }
        ]
      });

      const gameMsg = await channel.send({ embeds: [makeEmbed()], components: [buttons] });
      const collector = gameMsg.createMessageComponentCollector({ time: 60000 });

      collector.on('collect', async btn => {
        if (btn.user.id !== turn)
          return btn.reply({ content: '❌ It’s not your turn!', ephemeral: true });

        let cards = turn === author.id ? challengerCards : opponentCards;

        if (btn.customId === 'hit') {
          cards.push(drawCard());
          stands[turn] = false;
        }

        if (btn.customId === 'stand') {
          stands[turn] = true;
        }

        const challengerTotal = calcTotal(challengerCards);
        const opponentTotal = calcTotal(opponentCards);

        console.log(`[🌿] [BLACKJACK-DUELS] [${new Date().toLocaleDateString("en-NZ", {timeZone: 'Pacific/Auckland'})}] [${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}] ${guild.name} ${guild.id} ${btn.user.username} -> ${btn.customId}`);

        if (challengerTotal > 21 || opponentTotal > 21) {
          collector.stop();
          const winner = challengerTotal > 21 ? opponent : author;

          if (winner.id === author.id) {
            challengerBalance += bet;
            opponentBalance -= bet;
          } else {
            challengerBalance -= bet;
            opponentBalance += bet;
          }

          await db.wallet.set(balanceKeyChallenger, challengerBalance);
          await db.wallet.set(balanceKeyOpponent, opponentBalance);

          console.log(`[🌿] [BLACKJACK-DUELS] [${new Date().toLocaleDateString("en-NZ", {timeZone: 'Pacific/Auckland'})}] [${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}] ${guild.name} ${guild.id} ${winner.username} wins by bust`);

          return btn.update({
            embeds: [{
              color: 0x00ff00,
              title: '***♠️ \`Blackjack Results\` ♠️***',
              description: `***${winner.username} Wins ${custom || ferns}\`${bet.toLocaleString()}\` ${customname || fernsname}!***`
            }],
            components: []
          });
        }

        if (stands[author.id] && stands[opponent.id]) {
          collector.stop();

          let winner = null;
          if (challengerTotal > opponentTotal) winner = author;
          else if (opponentTotal > challengerTotal) winner = opponent;

          if (winner) {
            if (winner.id === author.id) {
              challengerBalance += bet;
              opponentBalance -= bet;
            } else {
              challengerBalance -= bet;
              opponentBalance += bet;
            }

            await db.wallet.set(balanceKeyChallenger, challengerBalance);
            await db.wallet.set(balanceKeyOpponent, opponentBalance);

            console.log(`[🌿] [BLACKJACK-DUELS] [${new Date().toLocaleDateString("en-NZ", {timeZone: 'Pacific/Auckland'})}] [${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}] ${guild.name} ${guild.id} ${winner.username} wins by total`);
          } else {
            console.log(`[🌿] [BLACKJACK-DUELS] [${new Date().toLocaleDateString("en-NZ", {timeZone: 'Pacific/Auckland'})}] [${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}] ${guild.name} ${guild.id}  Duel ended in a tie`);
          }

          return btn.update({
            embeds: [{
              color: 0x00ff00,
              title: '***♠️ \`Blackjack Results\` ♠️***',
              description: winner
                ? `***${winner.username} Wins ${custom || ferns}\`${bet.toLocaleString()}\` ${customname || fernsname}!***`
                : '***🤝 It’s a tie!***'
            }],
            components: []
          });
        }

        turn = turn === author.id ? opponent.id : author.id;
        await btn.update({ embeds: [makeEmbed()], components: [buttons] });
      });
    });
  }
};
