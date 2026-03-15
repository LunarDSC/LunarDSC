const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("dm")
    .setDescription("Invia un messaggio privato a un utente tramite il bot.")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setDMPermission(false)
    .addUserOption((option) =>
      option
        .setName("membro")
        .setDescription("L'utente a cui inviare il messaggio.")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("messaggio")
        .setDescription("Il contenuto del messaggio da inviare.")
        .setRequired(true)
    ),

  async execute(interaction) {
    const user = interaction.options.getUser("membro");
    const message = interaction.options.getString("messaggio");

    if (user.bot) {
      return interaction.reply({
        content: "Non puoi inviare messaggi ai bot.",
        ephemeral: true,
      });
    }

    await interaction.deferReply({ ephemeral: true });

    try {
      const dmEmbed = new EmbedBuilder()
        .setTitle(`Messaggio da ${interaction.guild.name}`)
        .setDescription(message)
        .setColor("Blurple")
        .setTimestamp()
        .setFooter({
          text: `Inviato da un amministratore di ${interaction.guild.name}`,
          iconURL: interaction.guild.iconURL({ dynamic: true }),
        });

      await user.send({ embeds: [dmEmbed] });

      return interaction.editReply({
        content: `✅ Messaggio inviato con successo a ${user.tag}.`,
      });
    } catch (error) {
      console.error(error);
      return interaction.editReply({
        content: `❌ Non è stato possibile inviare il messaggio a ${user.tag}. L'utente potrebbe avere i DM chiusi o aver bloccato il bot.`,
      });
    }
  },
};
