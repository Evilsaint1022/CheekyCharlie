const cron = require('node-cron');
const db = require("./../../Handlers/database");
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

// @@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@
// Testing Timer ( Keeping in for future use )
// const time = "*/60 * * * * *"; // Every 60 seconds
// @@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@

// Production Timer:
// Daily Bank Interest Pacific/Auckland Correct Timer --> (DO NOT REMOVE!)
const time = '0 12 * * *'; // every day at 12:00 PM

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

async function runDailyBankInterest(client) {
    if (!client) {
        console.warn("[Bank Interest] Client not defined. Skipping run.");
        return;
    }

    if (runDailyBankInterest._isRunning) {
        console.log('[💰] [Bank Interest] is already Running... skipping this tick.');
        return;
    }

    runDailyBankInterest._isRunning = true;

    try {

    console.log(`[💰] [Bank Interest] [${new Date().toLocaleDateString("en-NZ", {timeZone: 'Pacific/Auckland'})}] [${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}] Starting Bank Interest...`);

    const rawEntries = await db.bank.all();
    if (!rawEntries || typeof rawEntries !== "object") {
        console.warn("[Bank Interest] No bank data found.");
        return;
    }

    const migratedEntries = {};

    for (const [key, entry] of Object.entries(rawEntries)) {
        if (!entry || typeof entry !== "object") continue;

        let userId = key;

        if (key.includes("_")) {
            const underscoreIndex = key.lastIndexOf("_");
            const extracted = key.substring(underscoreIndex + 1);
            if (!isNaN(extracted)) userId = extracted;
        }

        if (userId !== key) {
            console.log(`[MIGRATION] Converting key "${key}" → "${userId}"`);
            await db.bank.set(userId, entry);
            await db.bank.delete(key);
        }

        migratedEntries[userId] = entry;
    }

    const bankEntries = migratedEntries;

    const top =    `· · - ┈┈━━━━━━ ˚ . 🌿 . ˚ ━━━━━━┈┈ - · ·\n\n`;
    const bottom = `\n· · - ┈┈━━━━━━ ˚ . 🌿 . ˚ ━━━━━━┈┈ - · ·`;
    const splitter = `***─────────────────────────────────***`;
    const footer = `🌿 Bank of New Zealand 🌿`;

    const date = new Date().toLocaleDateString('en-NZ', {
    month: '2-digit',
    });

    const blank = "\u2800";

    // Apply interest once to all users and collect results
    const interestResults = [];

    for (const [userId, entry] of Object.entries(bankEntries)) {
        if (!entry || typeof entry !== "object" || entry.bank <= 0) continue;

        let username = "Unknown User";
        try {
            const user = await client.users.fetch(userId);
            username = user.username;
        } catch {}

        const amount = entry.bank;
        const interest = Math.round((1 / 100) * amount);
        const newBalance = amount + interest;

        await db.bank.set(userId, { bank: newBalance });
        interestResults.push({ userId, username, amount, interest, newBalance });
    }

    // Checks if there are no entries.
    if (interestResults.length === 0) return;

    // Sort from largest original balance to smallest
    interestResults.sort((a, b) => b.amount - a.amount);

    // Per-guild: send to channel if configured, otherwise just log
    for (const guild of client.guilds.cache.values()) {

        const settings = await db.settings.get(`${guild.id}`) || {};

        const custom = await db.settings.get(`${guild.id}.currencyicon`);
        let ferns = await db.default.get("Default.ferns");

        // Testing Use Only
        // ferns = `🌿`

        const existingMessage = settings.bankinterestmessageid;

        const hasChannel = settings && settings.bankinterest;
        let channel = null;

        if (hasChannel) {
            channel = guild.channels.cache.get(settings.bankinterest)
                || await guild.channels.fetch(settings.bankinterest).catch(() => null);

            if (!channel) {
                console.warn(`[Bank Interest] Channel ID ${settings.bankinterest} not found in guild ${guild.name}, running silently.`);
            }
        }

        if (!channel) {
            // console.log(`[💰] [Bank Interest] [${guild.name}] Applied interest to ${interestResults.length} user(s) (No Bank-Interest Channel Configured).`);
            continue;
        }
        const nztimestamp = `\n***__Bank-Interest TimeStamp:__***\n***[\`${new Date().toLocaleDateString("en-NZ", {timeZone: 'Pacific/Auckland'})} - ${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}\`]***\n${splitter}`
        let embedsToSend = [];
        let currentDescription = `**Daily Bank-Interest for ${guild.name}**\n${splitter}\n`;

        for (const { userId, username, amount, interest, newBalance } of interestResults) {

            const formattedamount = formatAmount(amount);
            const formattedinterest = formatAmount(interest);
            const formattednewbalance = formatAmount(newBalance);

            const userBlock =
                `**__${username}:__**\n**${custom || ferns}\`${formattedamount}\`${blank}+${custom || ferns}\`${formattedinterest}\`${blank}${custom || ferns}\`${formattednewbalance}\`**\n`;

            // Bank Interest DB Save
            db.bankInterest.set(`${userId}.amount`, formattedamount);
            db.bankInterest.set(`${userId}.interest`, formattedinterest);
            db.bankInterest.set(`${userId}.new_balance`, formattednewbalance);
            
            if (!currentDescription) currentDescription = splitter + "";

            if ((currentDescription + userBlock).length > 4000) {
                currentDescription += nztimestamp;
                embedsToSend.push(currentDescription);
                currentDescription = splitter + "" + userBlock;
            } else {
                currentDescription += userBlock;
            }

            console.log(`[💰] [Bank Interest] ${username} ${userId}: ${formattedamount}, +${formattedinterest}, ${formattednewbalance}`);
        }

        if (currentDescription) {
            currentDescription += nztimestamp;
            embedsToSend.push(currentDescription);
        }

        // Add pagination buttons only when there is more than one page
        let components = [];

        if (embedsToSend.length > 1) {
            components = [
                new ActionRowBuilder()
                    .addComponents(

                        new ButtonBuilder()
                            .setCustomId('bankinterest_previous')
                            .setLabel('Previous')
                            .setStyle(ButtonStyle.Secondary)
                            .setStyle(ButtonStyle.Success),

                        new ButtonBuilder()
                            .setCustomId(`bankinterest_main`)
                            .setLabel(`Main`)
                            .setStyle(ButtonStyle.Secondary)
                            .setStyle(ButtonStyle.Success),

                        new ButtonBuilder()
                            .setCustomId('bankinterest_next')
                            .setLabel('Next')
                            .setStyle(ButtonStyle.Secondary)
                            .setStyle(ButtonStyle.Success)
                    )
            ];
        }

        const message = await channel.messages.cache.get(existingMessage) || await channel.messages.fetch(existingMessage).catch(() => null);

        if (existingMessage) {

            for (let i = 0; i < embedsToSend.length; i++) {
                const embed = new EmbedBuilder()
                    .setColor(0x207e37)
                    .setTitle(i === 0 ? `***╭───── 💰 \`Daily Bank Interest\` ─────╮***` : null)
                    .setDescription(embedsToSend[i])
                    .setThumbnail(guild.iconURL())
                    .setFooter({ text: footer })

                await message.edit({
                    embeds: [embed],
                    components: components,
                    allowedMentions: { parse: [] }
                });
            }
            
        } else {

        if (!existingMessage) {  

        try {
            for (let i = 0; i < embedsToSend.length; i++) {
                const embed = new EmbedBuilder()
                    .setColor(0x207e37)
                    .setTitle(i === 0 ? `***╭───── 💰 \`Daily Bank Interest\` ─────╮***` : null)
                    .setDescription(embedsToSend[i])
                    .setThumbnail(guild.iconURL())
                    .setFooter({ text: footer })

                let message = await channel.send({
                    embeds: [embed],
                    components: components,
                    allowedMentions: { parse: [] }
                })

                await db.settings.set(`${guild.id}.bankinterestmessageid`, message.id);
            }
                    } catch (err) {
                    console.warn(`[Bank Interest] Failed to send message in ${guild.name}:`, err.message);
                    }
                }
            }
        }
    } catch (err) {
        console.error('[💰] [Bank Interest] Unhandled error:', err);
    } finally {
        runDailyBankInterest._isRunning = false;
    }
}

function startInterest(client) {
    cron.schedule(time, () => runDailyBankInterest(client), {
        scheduled: true,
        timezone: 'Pacific/Auckland'
    });
}

module.exports = async (client) => {
    if (!client) {
        console.warn("[Bank Interest] Client was not passed to module.exports.");
        return;
    }

    startInterest(client);
};