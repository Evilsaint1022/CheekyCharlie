const { EmbedBuilder } = require("discord.js");
const db = require("../../../Handlers/database");

// Replace /\./g with _ when saving (legacy)
function escapeUsername(username) {
  return username.replace(/\./g, '_');
}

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
  name: "pay",
  aliases: [],
  description: "Transfer currency to another member.",

  /**
   * @param {import("discord.js").Message} message
   * @param {string[]} args
   */
  async execute(message, args) {
    
    if (message.channel.isDMBased()) {
      return message.reply({
        content: "This command cannot be used in DMs.",
        flags: 64
      });
    }

    const custom = await db.settings.get(`${message.guild.id}.currencyicon`)
    let ferns = await db.default.get("Default.ferns");

    // For Testing Use Only
    // ferns = `🌿`

    const customname = await db.settings.get(`${message.guild.id}.currencyname`)
    const fernsname = await db.default.get("Default.name");

    const sender = message.author;
    const middle = `· · - ┈┈━━━━━━ ˚ . 🌿 . ˚ ━━━━━━┈┈ - · ·`;

    let spacing = ``

    // ------------------------------------------------------
    // LOAN REPAYMENT
    // Usage: ?pay loan <amount>
    // ------------------------------------------------------

    if (args[0]?.toLowerCase() === "loan") {

        const amount = parseAmount(args[1]);

        if (!amount || amount <= 0 || !Number.isFinite(amount)) {
            return message.reply(
                "❌ Please provide a valid repayment amount.\nUsage: `?pay loan <amount>`"
            );
        }

        try {

            // Load accepted loan
            const loanData = await db.loansaccepted.get(sender.id) || {};

            const loanBalance = loanData.amount;
            const Claimer = loanData.claimer;

            if (!loanData) {
                return message.reply("❌ You don't have an accepted loan to repay!");
            }

            if (!Number.isFinite(loanBalance) || loanBalance <= 0) {
                return message.reply("❌ You don't have an outstanding loan balance.");
            }

            if (amount > loanBalance) {
                return message.reply(
                    `❌ You cannot repay more than your outstanding loan of ${custom || ferns} **${loanBalance.toLocaleString()}**.`
                );
            }

            // Loading Senders wallet
            const walletData = (await db.wallet.get(sender.id)) ?? { balance: 0 };
            const walletBalance = walletData.balance || 0;

            // Loading Claimers Wallet
            const ClaimerData = (await db.wallet.get(Claimer)) ?? { balance: 0 };
            const ClaimerBalance = ClaimerData.balance || 0;

            if (walletBalance < amount) {
                return message.reply(
                    `❌ You don't have enough ${customname || fernsname} to repay ${custom || ferns} **${amount.toLocaleString()}**.`
                );
            }

            // Calculate remaining loan
            const remainingLoan = loanBalance - amount;

            // Deduct from Senders wallet balance.
            db.wallet.set(sender.id, {
                balance: walletBalance - amount
            });

            // Add to Claimers wallet balance.
            db.wallet.set(Claimer, {
               balance: ClaimerBalance + amount
            });

            // Update Senders accepted loan Entry
            db.loansaccepted.set(sender.id, {
                ...loanData,
                amount: remainingLoan
            });

        // Spacing Formatting for the embed message! -------------
        let spacing = ``;

        const formattedAmount = formatAmount(amount);
        const formattedRemainingAmount = formatAmount(remainingLoan);

        // Debug Console Log
        // console.log(formattedAmount.length);

        if (formattedAmount.length === 6) {
            spacing = "  "
        } else if (formattedAmount.length === 5) {
            spacing = "   "
        } else if (formattedAmount.length === 4) {
            spacing = "    "
        } else if (formattedAmount.length === 3) {
            spacing = "     " 
        } else if (formattedAmount.length === 2) {
            spacing = "       "
        } else if (formattedAmount.length === 1) {
            spacing = "      "
        } else if (formattedAmount.length === 0) {
            spacing = "       "
        };

            const loanEmbed = new EmbedBuilder()
                .setTitle("***🌿 `Loan Repayment Successful!` 🌿***")
                .setColor(0x207e37)
                .setDescription(
                    `${middle}\n` +
                    `ㅤ💰 **Repayment:**   💳 **Remaining Loan:**\n` +
                    `ㅤ${custom || ferns}・\`${formattedAmount}\`${spacing}${custom || ferns}・\`${formattedRemainingAmount}\`\n` +
                    `${middle}\n`
                )
                .setFooter({
                    text: `🌿 ${sender.username} | Loan Repayment 🌿`
                })
                .setThumbnail(sender.displayAvatarURL({ dynamic: true }));

            await message.reply({ embeds: [loanEmbed] });

            console.log(
                `[🌿] [LOAN REPAYMENT] [${new Date().toLocaleDateString('en-GB')}] ` +
                `[${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}] ` +
                `${message.guild.name} ${message.guild.id} ${sender.username} repaid ` +
                `${amount.toLocaleString()} ${customname || fernsname}. Remaining: ${remainingLoan.toLocaleString()}`
            );

            if (remainingLoan == 0) {
              delete db.loansaccepted.set(sender.id);
            };

        } catch (error) {
            console.error(error);
            return message.reply(
                "❌ An error occurred while processing your loan repayment."
            );
        }

        return;
    }

    // ------------------------------------------------------
    // NORMAL USER PAYMENT
    // Usage: ?pay @user <amount>
    // ------------------------------------------------------

    // IMPORTANT: use filteredArgs from here onward
    const user =
      message.mentions.users.first() ||
      message.guild.members.cache.get(args[0])?.user;

    const amount = parseAmount(args[1]);

    if (!user) {
      return message.reply("❌ Please mention a valid user.\nUsage: `?pay @user <amount>`");
    }

    if (sender.id === user.id) {
      return message.reply("❌ You cannot pay yourself!");
    }

    if (user.bot) {
      return message.reply(`❌ You cannot transfer ${customname || fernsname}'s to bots!`);
    }

    if (!amount || amount <= 0) {
      return message.reply("❌ The transfer amount must be greater than 0.");
    }

    try {
      // ------------------------------------------------------
      // 🔄 1️⃣ MIGRATION — Convert old username_ID → ID-only
      // ------------------------------------------------------

      const senderOldKey = `${escapeUsername(sender.username)}_${sender.id}`;
      const userOldKey = `${escapeUsername(user.username)}_${user.id}`;

      const senderNewKey = `${sender.id}`;
      const userNewKey = `${user.id}`;

      const oldSenderObj = await db.wallet.get(senderOldKey);
      const oldUserObj = await db.wallet.get(userOldKey);

      if (oldSenderObj !== undefined) {
        await db.wallet.set(senderNewKey, oldSenderObj);
        await db.wallet.delete(senderOldKey);
      }

      if (oldUserObj !== undefined) {
        await db.wallet.set(userNewKey, oldUserObj);
        await db.wallet.delete(userOldKey);
      }

      // ------------------------------------------------------
      // 2️⃣ Load balances using NEW ID-only keys
      // ------------------------------------------------------

      const senderData = (await db.wallet.get(senderNewKey)) ?? { balance: 0 };
      const userData = (await db.wallet.get(userNewKey)) ?? { balance: 0 };

      const senderBalance = senderData.balance || 0;
      const userBalance = userData.balance || 0;

      if (senderBalance < amount) {
        return message.reply(
          `❌ You do not have enough ${customname || fernsname} to transfer ${custom || ferns} **${amount.toLocaleString()}**.`
        );
      }

      const formattedamount = formatAmount(amount)

        // Spacing Formatting for the embed message! -------------
        let spacing = ``;

        // Debug Console Log
        // console.log(formattedBalance.length);

        if (formattedamount.length === 6) {
            spacing = "  "
        } else if (formattedamount.length === 5) {
            spacing = "   "
        } else if (formattedamount.length === 4) {
            spacing = "   "
        } else if (formattedamount.length === 3) {
           spacing = "   " 
        } else if (formattedamount.length === 2) {
            spacing = "    "
        } else if (formattedamount.length === 1) {
            spacing = "     "
        } else if (formattedamount.length === 0) {
            spacing = "      "
        };
        // --------------------------------------------------------

      const paymentembed = new EmbedBuilder()
        .setTitle(`***🌿 \`Payment Successful!\` 🌿***`)
        .setColor(0x207e37)
        .setDescription(
          `${middle}\n` +
          `ㅤ 💰 **__Paid:__    💰 __Receiver:__**\n` +
          `ㅤ ***${custom || ferns}・\`${formattedamount}\`${spacing}\`${user.username}\`***\n` +
          `${middle}\n`
        )
        .setFooter({ text: `🌿 ${sender.username} -> ${user.username} 🌿` })
        .setThumbnail(sender.displayAvatarURL({ dynamic: true }))

      // ------------------------------------------------------
      // 3️⃣ Apply transaction
      // ------------------------------------------------------

      await db.wallet.set(senderNewKey, { balance: senderBalance - amount });
      await db.wallet.set(userNewKey, { balance: userBalance + amount });

      await message.reply({ embeds: [paymentembed] });

      // Console Logs
      console.log(
        `[🌿] [PAY] [${new Date().toLocaleDateString('en-GB')}] ` +
        `[${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}] ` +
        `${message.guild.name} ${message.guild.id} ${sender.username} paid ` +
        `${amount.toLocaleString()} ${customname || fernsname} to ${user.username}`
      );

    } catch (error) {
      console.error(error);
      return message.reply(
        "❌ An error occurred while processing the transaction. Please try again later."
      );
    }
  },
};
