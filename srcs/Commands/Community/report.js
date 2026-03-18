const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require("discord.js");
const { QuickDB } = require("quick.db");
const db = new QuickDB();
const userControlSchema = require("../../../database/userControlSchema");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("report")
    .setDescription("Segnala un utente allo staff del server.")
    .addUserOption((option) =>
      option
        .setName("utente")
        .setDescription("L'utente che vuoi segnalare.")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("motivo")
        .setDescription("Il motivo della segnalazione.")
        .setRequired(true)
    ),

  async execute(interaction) {
    const targetUser = interaction.options.getUser("utente");
    const reason = interaction.options.getString("motivo");
    const guildId = interaction.guild.id;

    if (targetUser.bot) {
      return interaction.reply({
        content: "Non puoi segnalare i bot.",
        flags: [MessageFlags.Ephemeral],
      });
    }

    if (targetUser.id === interaction.user.id) {
      return interaction.reply({
        content: "Non puoi segnalare te stesso.",
        flags: [MessageFlags.Ephemeral],
      });
    }

    const reportChannelId = await db.get(`report_channel_${guildId}`);
    if (!reportChannelId) {
      return interaction.reply({
        content: "Il sistema di segnalazione non è configurato in questo server. Contatta un amministratore.",
        flags: [MessageFlags.Ephemeral],
      });
    }

    const reportChannel = interaction.guild.channels.cache.get(reportChannelId);
    if (!reportChannel) {
      return interaction.reply({
        content: "Il canale delle segnalazioni non è stato trovato. Contatta un amministratore.",
        flags: [MessageFlags.Ephemeral],
      });
    }

    // Salva la segnalazione nel database
    await userControlSchema.findOneAndUpdate(
      { guildID: guildId, userID: targetUser.id },
      {
        $push: {
          reports: {
            reporterID: interaction.user.id,
            reason: reason,
            date: new Date()
          }
        }
      },
      { upsert: true }
    );

    // Embed per lo staff
    const staffEmbed = new EmbedBuilder()
      .setTitle("🚨 | Nuova Segnalazione Utente")
      .setColor("Red")
      .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
      .addFields(
        { name: "👤 Utente Segnalato", value: `${targetUser} (${targetUser.id})`, inline: true },
        { name: "🛡️ Segnalato da", value: `${interaction.user} (${interaction.user.id})`, inline: true },
        { name: "📄 Motivo", value: reason }
      )
      .setFooter({ text: `LunarDSC Report System`, iconURL: interaction.guild.iconURL({ dynamic: true }) })
      .setTimestamp();

    try {
      await reportChannel.send({ embeds: [staffEmbed] });

      const successEmbed = new EmbedBuilder()
        .setTitle("✅ | Segnalazione Inviata")
        .setDescription(`La tua segnalazione contro ${targetUser} è stata inviata con successo allo staff.`)
        .setColor("Green")
        .setTimestamp();

      await interaction.reply({ embeds: [successEmbed], flags: [MessageFlags.Ephemeral] });
    } catch (error) {
      console.error(error);
      await interaction.reply({
        content: "Si è verificato un errore durante l'invio della segnalazione.",
        flags: [MessageFlags.Ephemeral],
      });
    }
  },
};
