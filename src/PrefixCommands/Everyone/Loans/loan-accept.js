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

    const custom = await db.settings.get(`${guild.id}.currencyicon`)
    let ferns = await db.default.get("Default.ferns");

    const customname = await db.settings.get(`${guild.id}.currencyname`)
    const fernsname = await db.default.get("Default.name");

    const target =
      message.mentions.users.first() || message.guild.members.cache.get(args[0])?.user;

    // Missing Target User / UserId
    if (!target) {
        return message.reply(`Please enter a valid user!`)
    }

    // DB Loan Lookup
    const loanrequest = db.loansrequest.get(`${target.id}`);
    const loanaccepted = db.loansaccepted.get(`${target.id}`) || {};

    // DB Sender Lookup
    const Senderbalance = await db.wallet.get(`${sender.id}.balance`) || 0;
    const Senderbank = await db.bank.get(`${sender.id}.bank`) || 0;
    const SenderTotal = Senderbalance + Senderbank;

    // DB Target Lookup
    const Targetbalance = await db.wallet.get(`${target.id}.balance`) || 0;
    const Targetbank = await db.bank.get(`${target.id}.bank`) || 0;

    if (!loanrequest) {
        return message.reply(`That user has no loan requests`)
    }

    if (!SenderTotal) {
      return message.reply(`you dont have any ${customname || fernsname} to loan!`)
    }

    if (loanaccepted.amount > SenderTotal) {
      return message.reply(`You dont have enough ${customname || fernsname} to loan!`)
    }

    if (loanrequest) {
        loanaccepted.amount = loanrequest.amount
        loanaccepted.timestamp = Date.now()
        loanaccepted.status = "Accepted"
        loanaccepted.claimer = `${author.id}`

        // DB Loan Amount Lookup
        const amount = loanaccepted.amount;

        await db.loansaccepted.set(target.id, loanaccepted)

        // Delete old entries for the user who got accepted:
        delete db.loansrequest.set(target.id) || {};

        // Sender Balance Check
        if (Senderbalance == 0) {
          db.bank.set(`${sender.id}.bank`, Senderbank - amount);
          db.bank.set(`${target.id}.bank`, Targetbank + amount);
        }
        
        else if (Senderbalance > amount) {
          db.wallet.set(`${sender.id}.balance`, Senderbalance - amount);
          db.bank.set(`${target.id}.bank`, Targetbank + amount);
        }

        // Dev Console Logs for Output
        // console.log(`Sender Balance: ${Senderbalance}`);
        // console.log(`Senders Bank: ${Senderbalance}`)
        // console.log(`Target Bank: ${Targetbank}`)
        // console.log(`Targets Balance: ${Targetbalance}`)

        await message.reply(`You have Accepted ${target.username}'s loan of ${amount.toLocaleString()} ${customname || fernsname}!`);

        console.log(`[🌿] [LOAN-ACCEPTED] [${new Date().toLocaleDateString("en-NZ", {timeZone: 'Pacific/Auckland'})}] [${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}] ${guild.name} ${guild.id} ${author.tag} has accepted ${target.username}'s loan of ${amount.toLocaleString()} ${customname || fernsname}.`);

    }
}};