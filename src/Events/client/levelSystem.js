const { EmbedBuilder, Events } = require("discord.js");
const levelSchema = require("../../../database/levelSchema");
const { QuickDB } = require("quick.db");
const db = new QuickDB();

module.exports = {
  name: Events.MessageCreate,
  async execute(message, client) {
    if (!message.guild || message.author.bot) return;

    const guildId = message.guild.id;
    const userId = message.author.id;

    // Check if system is enabled
    const enabled = (await db.get(`level_system_enabled_${guildId}`)) ?? true;
    if (!enabled) return;

    // Cooldown check (1 minute)
    const cooldownTime = 60000;
    let data = await levelSchema.findOne({ guildID: guildId, userID: userId });

    if (!data) {
      data = await levelSchema.create({
        guildID: guildId,
        userID: userId,
        xp: 0,
        level: 0,
        lastMessage: 0,
      });
    }

    if (Date.now() - data.lastMessage < cooldownTime) return;

    // XP gain (15-25 XP)
    const xpGain = Math.floor(Math.random() * 11) + 15;
    data.xp += xpGain;
    data.lastMessage = Date.now();

    const xpToNextLevel = (data.level * 100) + 100;

    if (data.xp >= xpToNextLevel) {
      data.level += 1;
      data.xp = 0; // Reset XP for next level

      // Level up message
      const channelId = await db.get(`level_system_channel_${guildId}`);
      const channel = channelId ? message.guild.channels.cache.get(channelId) : message.channel;

      const levelUpEmbed = new EmbedBuilder()
        .setTitle("🎉 | Level Up!")
        .setDescription(`Complimenti ${message.author}! Hai raggiunto il livello **${data.level}**!`)
        .setColor("Gold")
        .setThumbnail(message.author.displayAvatarURL({ dynamic: true }))
        .setTimestamp();

      if (channel) {
        channel.send({ embeds: [levelUpEmbed] }).catch(() => {});
      }

      // Role rewards
      const roleRewards = (await db.get(`level_system_roles_${guildId}`)) || [];
      const reward = roleRewards.find((r) => r.level === data.level);
      if (reward) {
        const role = message.guild.roles.cache.get(reward.roleId);
        if (role) {
          message.member.roles.add(role).catch(() => {});
        }
      }
    }

    await data.save();
  },
};
