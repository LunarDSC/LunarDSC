const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require("discord.js");
const userControlSchema = require("../../../database/userControlSchema");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("control-user")
    .setDescription("Visualizza lo stato, i badge e lo storico segnalazioni di un utente.")
    .addUserOption((option) =>
      option
        .setName("utente")
        .setDescription("L'utente da controllare.")
        .setRequired(true)
    ),

  async execute(interaction) {
    const targetUser = interaction.options.getUser("utente");
    const guildId = interaction.guild.id;

    const data = await userControlSchema.findOne({ guildID: guildId, userID: targetUser.id });

    const reportCount = data?.reports?.length || 0;

    const embed = new EmbedBuilder()
      .setTitle(`🔍 Controllo Utente: ${targetUser.username}`)
      .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
      .setColor("Blurple")
      .addFields(
        { name: "🚨 Segnalazioni Ricevute", value: `**${reportCount}** segnalazioni`, inline: true },
        { name: "🆔 ID Utente", value: `\`${targetUser.id}\``, inline: true }
      )
      .setTimestamp();

    if (reportCount > 0) {
      // Mostra le ultime 5 segnalazioni se presenti
      const recentReports = data.reports
        .slice(-5)
        .reverse()
        .map((r, i) => `**${i + 1}.** Da: <@${r.reporterID}>\n> Motivo: ${r.reason}\n> Data: <t:${Math.floor(r.date.getTime() / 1000)}:R>`)
        .join("\n\n");
      
      embed.addFields({ name: "📄 Ultime Segnalazioni", value: recentReports });
    }

    await interaction.reply({ embeds: [embed], flags: [MessageFlags.Ephemeral] });
  },
};
