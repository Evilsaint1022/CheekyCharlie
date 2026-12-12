const { Events, EmbedBuilder } = require('discord.js');
const db = require("../../Handlers/database");

// Testing Timers:
//-----------------------------------------------------------------------
// const reminderDelay = 2 * 60 * 1000; // --> 2 minute [ TESTING ONLY ]
// const targetBotId = '235148962103951360'; // Carlbot's ID [ TESTING ONLY ]
//-----------------------------------------------------------------------

// Production Timers
//-----------------------------------------------------------------------
const reminderDelay = 2 * 60 * 60 * 1000; // --> 2 hours
const targetBotId = '302050872383242240'; // Disboard bot ID
//-----------------------------------------------------------------------

// 🔒 Tracks active reminders so they only run once
const activeReminders = new Set();

const guildBumpedLastMinute = new Set();

module.exports = {
  name: Events.MessageCreate,
  async execute(message) {

    if (!message.guild) return;

    const guild = message.guild;
    const guildName = message.guild.name;
    const guildId = message.guild.id;

    const guildKey = `${guildId}`;
    const cooldownKey = guildKey;
    const space = 'ㅤ'
    const top =    `**─────────────────────────────────**`;
    const middle = `· · - ┈┈━━ ˚ . 🌿 . ˚ ━━┈┈ - · ·`;

    const custom = await db.settings.get(`${guild.id}.currencyicon`)
    const ferns = await db.default.get("Default.ferns");

    const customname = await db.settings.get(`${guild.id}.currencyname`)
    const fernsname = await db.default.get("Default.name");


    try {
      const lastBumpData = await db.lastbump.get(guildKey);
      const lastBumpTimestamp = lastBumpData?.timestamp || 0;

      // Bump Message Set If It Doesn't Exist
      const lastbumpmessage = lastBumpData?.bumpmessage;
      if (!lastbumpmessage) {await db.lastbump.set(`${guildKey}.bumpmessage`, false);}

      const currentTimestamp = Date.now();
      const timeSinceLastBump = currentTimestamp - lastBumpTimestamp;

      // If it’s NOT time yet, ignore the message
      if (timeSinceLastBump < reminderDelay) return;

      if ( guildBumpedLastMinute.has(guildId) ) { // <- The guild was already bumped in the last minute
        if ( message.author.id == targetBotId ) {await message.delete();}
        return;
      }

    } catch (err) {
      console.error('Bump check error:', err);
    }

    try {
      const bumpData = await db.bump.get(guildKey);
      if (!bumpData || !bumpData.channelId) return;

      const { channelId, roleId } = bumpData;

      if (message.author.id !== targetBotId || message.channel.id !== channelId) return;
      if (!message.author.bot && !message.content.toLowerCase().includes('Bump done!')) return;

      guildBumpedLastMinute.add(guildId);

      setTimeout(() => {
        guildBumpedLastMinute.delete(guildId);
      }, 60000);

      // Booster role fetch for reward multiplier
      const settings = await db.settings.get(guildId);
      const boostersRoleId = settings?.boostersRoleId;

      // Add Rewards to the Bump User
      const newKey = message.interaction?.user?.id || message.mentions.users.first()?.id || message.author.id;

      // Set your desired reward amount here
      let rewardAmount = 1000;

      // Fetch member
      const member = await message.guild.members.fetch(newKey);

      if (boostersRoleId && member.roles.cache.has(boostersRoleId)) {
        rewardAmount *= 2;
      }

      let balance = await db.wallet.get(`${newKey}.balance`) || 0;

      balance += rewardAmount;
      await db.wallet.set(`${newKey}.balance`, balance);

      // bumper counter stuff
      const bumpcounter = (await db.bumpcounter.get(guildKey)) ?? 0;
      await db.bumpcounter.set(guildKey, bumpcounter + 1);
      const currentbumpcount = await db.bumpcounter.get(guildKey, bumpcounter);

      const bumpuser = message.interaction?.user?.id || message.mentions.users.first()?.id || message.author.id;

      const bumped = new EmbedBuilder()
        .setDescription(`## ***🌿 \`Bump Reminder!\` 🌿***\n🎁 **_You have been gifted ${custom || ferns}\`${rewardAmount.toLocaleString()}\` ${customname || fernsname}_**\nㅤ\n**_Thank you <@${bumpuser}> for Bumping ❤️_**`)
        .setFooter({ text: `ㅤBumper: #${currentbumpcount}` })
        .setColor(0x207e37)
        .setThumbnail(guild.iconURL())

      console.log(`[⬆️] [BUMP REMINDER] [${new Date().toLocaleDateString("en-NZ", {timeZone: 'Pacific/Auckland'})}] [${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}] ${guildName} ${guildId} - BumpReminder Has been Scheduled for 2 hours in ${message.channel.name} ${message.channel.id}`);
      await message.channel.send({ embeds: [bumped] });

      const now = Date.now();

      await db.lastbump.set(cooldownKey, {
        timestamp: now,
        userId: bumpuser
      });

      await db.lastbump.set(`${cooldownKey}.bumpmessage`, false);

      // 🔒 Prevent duplicate scheduling
      if (activeReminders.has(guildKey)) return;

      activeReminders.add(guildKey);
      scheduleReminder(message.client, channelId, roleId, cooldownKey, guildKey);

    } catch (err) {
      console.error(`[⬆️] [BUMP REMINDER] Error handling bump message:`, err);
    }
  },
};

async function scheduleReminder(client, channelId, roleId, cooldownKey, guildKey) {
  const bumpInfo = await db.lastbump.get(cooldownKey);
  if (!bumpInfo || !bumpInfo.timestamp || !bumpInfo.userId) return;

  const timePassed = Date.now() - bumpInfo.timestamp;
  const timeLeft = reminderDelay - timePassed;

  const runReminder = async () => {
    try {
      const channel = await client.channels.fetch(channelId);
      if (!channel) return;

      const guild = channel.guild;
      const guildName = guild?.name || "Unknown Guild";
      const guildId = guild?.id || "Unknown ID";

      const mention = roleId ? `<@&${roleId}>` : `<@${bumpInfo.userId}>`;

      if (await db.lastbump.get(`${guildId}.bumpmessage`) === true) {
          return;
      } else {
          await db.lastbump.set(`${guildId}.bumpmessage`, true);
      }

      const bumpreminder = new EmbedBuilder()
        .setDescription(`## ***🌿 \`It's Time to Bump!\` 🌿***\n**_Its been 2 hours and its time to bump again!_**\n_You can bump by using the /bump command_\nㅤ\n**_Just a Friendly Reminder ${mention}_** ❤️`)
        .setColor(0x207e37)
        .setThumbnail(guild.iconURL())

      await channel.send({ content: mention, embeds: [bumpreminder] });

      console.log(`[⬆️] [BUMP REMINDER] [${new Date().toLocaleDateString('en-GB')}] [${new Date().toLocaleTimeString("en-NZ", { timeZone: "Pacific/Auckland" })}] ${guildName} ${guildId} - BumpReminder has been sent in ${channel.name} ${channel.id}`);
    } catch (err) {
      console.error(`[⬆️] [BUMP REMINDER] Failed to send reminder:`, err);
    } finally {
      // 🔓 Allow next bump to schedule again
      activeReminders.delete(guildKey);
    }
  };

  if (timeLeft <= 0) {
    await runReminder();
  } else {
   setTimeout(runReminder, timeLeft);
  }
}
