const {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
} = require("discord.js");
const config = require("../../../config/config.json");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("github")
    .setDescription("Link del repository GitHub del bot")
    .setDefaultMemberPermissions(
      PermissionFlagsBits.UseApplicationCommands |
        PermissionFlagsBits.ReadMessageHistory
    ),
  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setTitle("📦 | GitHub Repository")
      .setDescription(`Puoi trovare il codice sorgente del bot qui: [GitHub](${config.githubs})`)
      .setColor(config.b || "Blurple")
      .setThumbnail("https://github.githubassets.com/images/modules/logos_page/GitHub-Mark.png")
      .setTimestamp()
      .setFooter({
        text: `Richiesto da ${interaction.user.tag}`,
        iconURL: interaction.user.displayAvatarURL({ dynamic: true }),
      });

    await interaction.reply({ embeds: [embed] });
  },
};
