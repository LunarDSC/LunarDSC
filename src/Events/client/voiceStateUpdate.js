const { ChannelType, PermissionFlagsBits } = require("discord.js");
const { QuickDB } = require("quick.db");

const db = new QuickDB();

module.exports = {
  name: "voiceStateUpdate",

  async execute(oldState, newState) {
    const guild = newState.guild || oldState.guild;
    if (!guild) return;

    const enabled = (await db.get(`support_vocal_enabled_${guild.id}`)) ?? false;
    if (!enabled) return;

    const lobbyId = await db.get(`support_vocal_lobby_${guild.id}`);
    if (!lobbyId) return;

    const categoryId = await db.get(`support_vocal_category_${guild.id}`);

    if (newState.channelId === lobbyId && oldState.channelId !== lobbyId) {
      const member = newState.member;
      const lobbyChannel = newState.channel;
      if (!member || !lobbyChannel || lobbyChannel.type !== ChannelType.GuildVoice)
        return;

      const parentId = categoryId || lobbyChannel.parentId;
      const parent = parentId ? guild.channels.cache.get(parentId) : null;

      const staffRoleId = await db.get(`support_vocal_staff_${guild.id}`);

      const permissionOverwrites = [
        {
          id: guild.roles.everyone.id,
          deny: [PermissionFlagsBits.Connect, PermissionFlagsBits.ViewChannel],
        },
        {
          id: member.id,
          allow: [
            PermissionFlagsBits.Connect,
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.Speak,
          ],
        },
      ];

      if (staffRoleId) {
        permissionOverwrites.push({
          id: staffRoleId,
          allow: [
            PermissionFlagsBits.Connect,
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.Speak,
          ],
        });
      }

      try {
        const supportChannel = await guild.channels.create({
          name: `Support - ${member.user.username}`,
          type: ChannelType.GuildVoice,
          parent: parent || undefined,
          permissionOverwrites,
          reason: "Canale supporto vocale automatico",
        });

        if (member.voice.channelId === lobbyId) {
          await member.voice.setChannel(supportChannel);
        }
      } catch (error) {
        console.log("Errore creazione canale supporto vocale:", error);
      }
    }

    const leftChannel = oldState.channel;
    if (
      leftChannel &&
      leftChannel.type === ChannelType.GuildVoice &&
      leftChannel.id !== lobbyId &&
      leftChannel.name.startsWith("Support - ") &&
      leftChannel.members.filter((m) => !m.user.bot).size === 0
    ) {
      try {
        await leftChannel.delete("Canale supporto vocale vuoto");
      } catch (error) {
        console.log("Errore eliminazione canale supporto vocale:", error);
      }
    }
  },
};
