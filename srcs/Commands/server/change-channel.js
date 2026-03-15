const {
  SlashCommandBuilder,
  EmbedBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionFlagsBits,
  ActionRowBuilder,
} = require("discord.js");
const emoji = require("../../../config/emoji.json");
const channel = require("../../../config/channel.json");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("change-channel")
    .setDescription("update channel the server")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addRoleOption((o) => o.setName("ping").setDescription("added the ping"))
    .addStringOption((o) => o.setName("message").setDescription("inserire il messaggio")),
  async execute(interaction, client) {
    const { options } = interaction;

    const rule = options.getRole("ping") || '';
    const channelName = options.getString("channel") || '';
    const message = options.getString("message");

    const embed = new EmbedBuilder()
      .setTitle(`${emoji.channel} | Update channel`)
      .setDescription(`${message}`)
      .setColor("Random")
      .setTimestamp()

    await interaction.reply({
      content: `${rule}`,
      embeds: [embed]
    });
  },
};
