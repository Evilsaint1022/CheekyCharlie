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

function parseAmount(input) {

  if (!input) return NaN;

  const amount = input.toLowerCase();

  const match = amount.match(/^(\d+(?:\.\d+)?)(k|m|b|t)?$/);

  if (!match) return NaN;

  const number = parseFloat(match[1]);
  const suffix = match[2];

  const multipliers = {
    k: 1_000,
    m: 1_000_000,
    b: 1_000_000_000,
    t: 1_000_000_000_000
  };

  return number * (multipliers[suffix] || 1);

}

module.exports = {
    name: "loan-accept",
    aliases: ["accept"],
    description: "Requesting a loan",

    async execute(message, args) {

        if (message.channel.isDMBased()) {
      return message.reply({
        content: "This command cannot be used in DMs.",
        flags: 64
      });
    }


    const { guild, author } = message;

    const sender = message.author;
    const middle = `· · - ┈┈━━━━━━ ˚ . 🌿 . ˚ ━━━━━━┈┈ - · ·`;

    const user =
      message.mentions.users.first() ||
      message.guild.members.cache.get(args[0])?.user;

    const loanrequest = db.loansrequest.get(`${user.id}`) || {};
    const loanaccepted = db.loansaccepted.get(`${user.id}`) || {};

    if (!user) {
        await message.reply(`Please enter a valid user!`)
    }
    if (!loanrequest) {
        await message.reply(`That user has no loan requests`)
    }

    if (loanrequest) {
        loanaccepted.amount = loanrequest.amount
        loanaccepted.timestamp = Date.now()
        loanaccepted.status = "Accepted"
        loanaccepted.claimer = `${author.id}`

        await db.loansaccepted.set(`${user.id}`, loanaccepted)

        // Delete old entries for the user who got accepted:
        delete db.loansrequest.set(`${user.id}`) || {};

        const amount = loanaccepted.amount;

        await message.reply(`You have Accepted a loan of ${amount.toLocaleString()}!`);

        console.log(`Loan-Accepted Command Worked!`);

    }
}};