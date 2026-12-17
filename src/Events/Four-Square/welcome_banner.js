const { Events, AttachmentBuilder } = require('discord.js');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const path = require('path');
const db = require('../../Handlers/database');

module.exports = {
  name: Events.GuildMemberAdd,
  async execute(member) {

    // -------------------------------------------------------------
    // Dev Testing Section:
    // const channelId = '1508362167215194152';
    // -------------------------------------------------------------

    // -------------------------------------------------------------
    // Production Channel ID for the support server.
    const channelId = '1500763626422796288';
    // -------------------------------------------------------------

    const channel = member.guild.channels.cache.get(channelId);

    // Makes sure it only sends for the Four-Square Server.
    if (!channel) return;

    if (member.user.bot) return;

    const key = `${member.guild.id}`;

    // Get saved members (or empty array if none)
    let joinedMembers = await db.members.get(key) || [];

    // If this exact member already joined → stop
    if (joinedMembers.includes(member.id)) return;

    // Save this member
    joinedMembers.push(member.id);
    await db.members.set(key, joinedMembers);

    // Member Count Filtering
    const membercount = member.guild.members.cache.filter(
      m => !m.user.bot
    ).size;

    try {
      // Load the welcome template and member avatar
      const templatePath = path.join(__dirname, '../../Utilities/Banners/welcome_banner.png');
      const template = await loadImage(templatePath);
      const avatar = await loadImage(member.user.displayAvatarURL({ format: 'png' }));

      // Create canvas based on template size
      const canvas = createCanvas(template.width, template.height);
      const ctx = canvas.getContext('2d');

      // Draw the template image onto the canvas
      ctx.drawImage(template, 0, 0, canvas.width, canvas.height);

      // Draw the member's avatar as a circle onto the canvas
      const avatarSize = 424; // Set avatar size
      const avatarX = canvas.width / 1.99; // Center of the canvas width
      const avatarY = 146 + avatarSize / 1.5; // Adjust as needed and center the avatar

      // Draw circular avatar
      ctx.save();
      ctx.beginPath();
      ctx.arc(avatarX, avatarY, avatarSize / 2, 0, Math.PI * 2, true);
      ctx.closePath();
      ctx.clip();

      // Draw the avatar within the circular clipping area
      ctx.drawImage(avatar, avatarX - avatarSize / 2, avatarY - avatarSize / 2, avatarSize, avatarSize);
      ctx.restore();

      // Convert the canvas to a buffer and send as an attachment
      const attachment = new AttachmentBuilder(canvas.toBuffer('image/png'), { name: 'welcome.png' });
      
      // Send the customized welcome message with the image attachment
      await channel.send({
        content: `**🌿 __Kia ora <@${member.id}>, Welcome to the New Zealand family!__ 🌿**\n` +
                 `_Welcome to the Four-Square Discord Server._\n` +
                 `### **__Getting Started__**\n` +
                 `**• Verify in <#1500763684375629894>**\n` +
                 `**• Get some Roles in ⁠<id:customize>**\n` +
                 `**• Chat with Us in ⁠<#1500763511448539307>**\n\n` +
                 `**🌿・Member: #${membercount}**`,
        files: [attachment],
      });
    } catch (error) {
      console.error('Error generating welcome image:', error);
    }
  },
};
