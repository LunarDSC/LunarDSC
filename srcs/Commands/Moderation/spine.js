const {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionsBitField,
  MessageFlags,
} = require("discord.js");
const color = require('../../../config/config')

module.exports = {
  data: new SlashCommandBuilder()
    .setName("snipe")
    .setDescription("vedi messaggi eliminati"),

  async execute(interaction, client) {
    if (
      !interaction.member.permissions.has(
        PermissionsBitField.Flags.Administrator
      )
    )
      return await interaction.reply({
        content: "Non hai permesso di eseguire il commando",
        flags: [MessageFlags.Ephemeral],
      });

    const msg = client.snipes.get(interaction.channel.id);
    if (!msg)
      return await interaction.reply({
        content: "Non ci sono messaggi cncellati",
        flags: [MessageFlags.Ephemeral],
      });

    const ID = msg.author.id;
    const member = interaction.guild.members.cache.get(ID);
    const URL = member.displayAvatarURL();

    const embed = new EmbedBuilder()
      .setColor(color.a || "Blue")
      .setTitle(`Messagi di: ${member.user.tag}`)
      .setDescription(`${msg.content}`)
      .setTimestamp()
      .setFooter({ text: `ID: ${ID}`, iconURL: `${URL}` });

    if (msg.image) embed.setImage(msg.image);
    await interaction.reply({ embeds: [embed] });
  },
};
