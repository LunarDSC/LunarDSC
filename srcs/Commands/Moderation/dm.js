const {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require("discord.js");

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
    )
    .addStringOption((option) =>
      option
        .setName("bottone_testo")
        .setDescription("Testo da mostrare sul bottone (opzionale)")
    )
    .addStringOption((option) =>
      option
        .setName("bottone_url")
        .setDescription("URL del bottone (deve iniziare con http/https, opzionale)")
    ),

  async execute(interaction) {
    const { options, guild } = interaction;
    const user = options.getUser("membro");
    const message = options.getString("messaggio");
    const buttonText = options.getString("bottone_testo");
    const buttonUrl = options.getString("bottone_url");

    if (user.bot) {
      return interaction.reply({
        content: "Non puoi inviare messaggi ai bot.",
        ephemeral: true,
      });
    }

    // Validazione URL se fornito
    if (buttonUrl && !buttonUrl.startsWith("http")) {
      return interaction.reply({
        content: "L'URL del bottone deve iniziare con `http://` o `https://`.",
        ephemeral: true,
      });
    }

    // Se c'è l'URL ma non il testo, o viceversa, avvisa l'utente
    if ((buttonUrl && !buttonText) || (!buttonUrl && buttonText)) {
      return interaction.reply({
        content: "Per aggiungere un bottone devi fornire sia il testo che l'URL.",
        ephemeral: true,
      });
    }

    await interaction.deferReply({ ephemeral: true });

    try {
      const dmEmbed = new EmbedBuilder()
        .setTitle(`Messaggio da ${guild.name}`)
        .setDescription(message)
        .setColor("Blurple")
        .setTimestamp()
        .setFooter({
          text: `Inviato da un amministratore di ${guild.name}`,
          iconURL: guild.iconURL({ dynamic: true }),
        });

      const components = [];
      if (buttonText && buttonUrl) {
        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setLabel(buttonText)
            .setURL(buttonUrl)
            .setStyle(ButtonStyle.Link)
        );
        components.push(row);
      }

      await user.send({ embeds: [dmEmbed], components: components });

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
