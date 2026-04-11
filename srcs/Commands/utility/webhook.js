const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, WebhookClient, ChannelType, MessageFlags } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("webhook")
    .setDescription("Gestisci i webhook del server")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageWebhooks)
    .setDMPermission(false)
    .addSubcommand(sub =>
      sub
        .setName("create")
        .setDescription("Crea un nuovo webhook in un canale")
        .addChannelOption(opt => opt.setName("canale").setDescription("Il canale dove creare il webhook").addChannelTypes(ChannelType.GuildText).setRequired(true))
        .addStringOption(opt => opt.setName("nome").setDescription("Il nome del webhook").setRequired(true))
        .addStringOption(opt => opt.setName("avatar").setDescription("URL dell'avatar del webhook").setRequired(false))
    )
    .addSubcommand(sub =>
      sub
        .setName("send")
        .setDescription("Invia un messaggio tramite un webhook esistente")
        .addStringOption(opt => opt.setName("url").setDescription("L'URL del webhook").setRequired(true))
        .addStringOption(opt => opt.setName("messaggio").setDescription("Il contenuto del messaggio").setRequired(true))
        .addStringOption(opt => opt.setName("nome").setDescription("Sovrascrivi il nome (opzionale)").setRequired(false))
        .addStringOption(opt => opt.setName("avatar").setDescription("Sovrascrivi l'avatar URL (opzionale)").setRequired(false))
    )
    .addSubcommand(sub =>
      sub
        .setName("delete")
        .setDescription("Elimina un webhook tramite il suo URL")
        .addStringOption(opt => opt.setName("url").setDescription("L'URL del webhook da eliminare").setRequired(true))
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    if (sub === "create") {
      const channel = interaction.options.getChannel("canale");
      const name = interaction.options.getString("nome");
      const avatar = interaction.options.getString("avatar");

      try {
        const webhook = await channel.createWebhook({
          name: name,
          avatar: avatar || null,
          reason: `Creato da ${interaction.user.tag} tramite comando /webhook`
        });

        const embed = new EmbedBuilder()
          .setTitle("✅ Webhook Creato")
          .setDescription(`Il webhook è stato creato con successo in ${channel}.`)
          .addFields(
            { name: "Nome", value: `\`${webhook.name}\``, inline: true },
            { name: "ID", value: `\`${webhook.id}\``, inline: true },
            { name: "URL (Segreto)", value: `||${webhook.url}||` }
          )
          .setColor("Green")
          .setTimestamp();

        return interaction.reply({ embeds: [embed], flags: [MessageFlags.Ephemeral] });
      } catch (error) {
        console.error(error);
        return interaction.reply({ content: `❌ Errore durante la creazione del webhook: \`${error.message}\``, flags: [MessageFlags.Ephemeral] });
      }
    }

    if (sub === "send") {
      const url = interaction.options.getString("url");
      const content = interaction.options.getString("messaggio");
      const username = interaction.options.getString("nome");
      const avatarURL = interaction.options.getString("avatar");

      try {
        const webhookClient = new WebhookClient({ url: url });
        
        await webhookClient.send({
          content: content,
          username: username || undefined,
          avatarURL: avatarURL || undefined,
        });

        return interaction.reply({ content: "✅ Messaggio inviato correttamente tramite il webhook!", flags: [MessageFlags.Ephemeral] });
      } catch (error) {
        return interaction.reply({ content: `❌ Impossibile inviare il messaggio. Verifica che l'URL sia corretto.\nErrore: \`${error.message}\``, flags: [MessageFlags.Ephemeral] });
      }
    }

    if (sub === "delete") {
      const url = interaction.options.getString("url");

      try {
        const webhookClient = new WebhookClient({ url: url });
        await webhookClient.delete(`Eliminato da ${interaction.user.tag} tramite comando /webhook`);

        return interaction.reply({ content: "✅ Webhook eliminato con successo!", flags: [MessageFlags.Ephemeral] });
      } catch (error) {
        return interaction.reply({ content: `❌ Impossibile eliminare il webhook. Verifica che l'URL sia corretto o che il webhook esista ancora.\nErrore: \`${error.message}\``, flags: [MessageFlags.Ephemeral] });
      }
    }
  },
};
