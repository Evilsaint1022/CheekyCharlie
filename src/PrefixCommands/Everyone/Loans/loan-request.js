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
    name: "loan-request",
    aliases: ["request"],
    description: "Requesting a loan",

    async execute(message, args) {

        if (message.channel.isDMBased()) {
      return message.reply({
        content: "This command cannot be used in DMs.",
        flags: 64
      });
    }


    const { guild, author } = message;

    const amount = parseAmount(args[0]);

    // Amount Validation
    if (!Number.isFinite(amount) || amount <= 0) {
        return message.reply("Please enter a valid amount!");
    }

    const loanrequest = await db.loansrequest.get(`${author.id}`) || {};

    // Check Existing Request
    if (loanrequest.timestamp || loanrequest.requestamount) {
      message.reply(`You have already made a loan request!`)
      return;
    };

    // Request Info:
    loanrequest.amount = amount
    loanrequest.timestamp = Date.now()
    loanrequest.status = "Requested"
    
    // Save Request
    await db.loansrequest.set(author.id, loanrequest);

    await message.reply(`You have requested a loan of ${amount.toLocaleString()}!`);

    console.log(`Loan-Request Command Worked!`);
}};