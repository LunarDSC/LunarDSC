const {
  ModalBuilder,
  ActionRowBuilder,
  TextInputBuilder,
  TextInputStyle,
  EmbedBuilder,
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  WebhookClient,
  MessageFlags,
} = require("discord.js");
const colorConfig = require("../../../config/config");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("embed")
    .setDescription("Crea e invia un embed personalizzato")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addChannelOption((o) =>
      o
        .setName("canale")
        .setDescription("Il canale dove inviare l'embed")
        .setRequired(true)
        .addChannelTypes(ChannelType.GuildText)
    )
    .addStringOption((o) =>
      o
        .setName("webhook-url")
        .setDescription("URL del webhook (opzionale, sovrascrive l'invio normale)")
    )
    .addRoleOption((o) =>
      o
        .setName("ruolo")
        .setDescription("Ruolo da menzionare nell'embed tramite {role} (opzionale)")
    ),

  async execute(interaction) {
    const { options } = interaction;
    const targetChannel = options.getChannel("canale");
    const webhookUrl = options.getString("webhook-url");
    const mentionRole = options.getRole("ruolo");

    // Validazione URL Webhook se fornito
    if (webhookUrl && !webhookUrl.startsWith("https://discord.com/api/webhooks/")) {
      return interaction.reply({
        content: "❌ URL Webhook non valido. Deve iniziare con `https://discord.com/api/webhooks/`",
        flags: [MessageFlags.Ephemeral],
      });
    }

    const modal = new ModalBuilder()
      .setTitle("Costruttore di Embed")
      .setCustomId(`embed-modal-${interaction.id}`)
      .setComponents([
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId("title")
            .setLabel("Titolo")
            .setPlaceholder("Inserisci il titolo dell'embed...")
            .setMaxLength(256)
            .setRequired(false)
            .setStyle(TextInputStyle.Short)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId("description")
            .setLabel("Descrizione")
            .setPlaceholder("Inserisci la descrizione dell'embed...")
            .setMaxLength(4000)
            .setRequired(true)
            .setStyle(TextInputStyle.Paragraph)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId("color")
            .setLabel("Colore (HEX)")
            .setPlaceholder("#7289DA")
            .setValue("#7289DA")
            .setMaxLength(7)
            .setRequired(false)
            .setStyle(TextInputStyle.Short)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId("image")
            .setLabel("URL Immagine (Grande)")
            .setPlaceholder("https://esempio.it/immagine.png")
            .setRequired(false)
            .setStyle(TextInputStyle.Short)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId("thumbnail")
            .setLabel("URL Thumbnail (Piccola)")
            .setPlaceholder("https://esempio.it/icona.png")
            .setRequired(false)
            .setStyle(TextInputStyle.Short)
        ),
      ]);

    await interaction.showModal(modal);

    try {
      const submission = await interaction.awaitModalSubmit({
        filter: (i) => i.customId === `embed-modal-${interaction.id}`,
        time: 300000, // 5 minuti
      });

      const title = submission.fields.getTextInputValue("title");
      const description = submission.fields.getTextInputValue("description");
      const hexColor = submission.fields.getTextInputValue("color");
      const image = submission.fields.getTextInputValue("image");
      const thumbnail = submission.fields.getTextInputValue("thumbnail");

      // Supporto per variabili (es. {role} per la menzione del ruolo selezionato)
      const formatText = (text) => {
        let formatted = text;
        if (mentionRole) {
          formatted = formatted.replace(/{role}/g, mentionRole.toString());
        }
        return formatted;
      };

      const finalTitle = title ? formatText(title) : null;
      const finalDescription = formatText(description);

      // Validazione colore HEX semplice
      const reg = /^#([0-9a-f]{3}){1,2}$/i;
      const finalColor = reg.test(hexColor) ? hexColor : colorConfig.purple || "#7289DA";

      const embed = new EmbedBuilder()
        .setDescription(finalDescription)
        .setColor(finalColor)
        .setTimestamp();

      if (finalTitle) embed.setTitle(finalTitle);
      
      // Validazione URL immagini base
      if (image && image.startsWith("http")) embed.setImage(image);
      if (thumbnail && thumbnail.startsWith("http")) embed.setThumbnail(thumbnail);

      await submission.deferReply({ flags: [MessageFlags.Ephemeral] });

      if (webhookUrl) {
        try {
          const webhook = new WebhookClient({ url: webhookUrl });
          await webhook.send({ embeds: [embed] });
          return submission.editReply({ content: "✅ Embed inviato con successo tramite Webhook!" });
        } catch (error) {
          console.error("Errore Webhook:", error);
          return submission.editReply({ content: "❌ Errore durante l'invio tramite Webhook. Verifica l'URL." });
        }
      } else {
        try {
          await targetChannel.send({ content: `${mentionRole}`, embeds: [embed] });
          return submission.editReply({ content: `✅ Embed inviato con successo in ${targetChannel}!` });
        } catch (error) {
          console.error("Errore invio canale:", error);
          return submission.editReply({ content: "❌ Errore durante l'invio nel canale. Verifica i miei permessi." });
        }
      }
    } catch (error) {
      // Il modal è scaduto o l'utente ha chiuso
      console.log("Sottomissione modal scaduta o annullata.");
    }
  },
};
