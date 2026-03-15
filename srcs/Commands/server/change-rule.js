const {
  SlashCommandBuilder,
  EmbedBuilder,
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
  PermissionFlagsBits,
} = require("discord.js");
const emoji = require("../../../config/emoji.json");
const channel = require("../../../config/channel.json");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("change-rule")
    .setDescription("update channel the server")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addRoleOption((o) => o.setName("ping").setDescription("added the ping"))
    .addStringOption((o) => o.setName("message").setDescription("inserire il messaggio")),
  async execute(interaction, client) {
    const { options } = interaction;

    const rule = options.getRole("ping") || '';
    const message = options.getString("message");

    const embed = new EmbedBuilder()
      .setTitle(`${emoji.rule} | Update rule`)
      .setDescription(`${message}`)
      .setColor("Random")
      .setTimestamp()

    await interaction.reply({
      content: `${rule}`,
      embeds: [embed]
    });
  },
};