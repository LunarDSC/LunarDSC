const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const levelSchema = require("../../../database/levelSchema");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("leaderboard")
    .setDescription("Visualizza la classifica dei livelli."),

  async execute(interaction) {
    const guildId = interaction.guild.id;

    const topUsers = await levelSchema.find({ guildID: guildId }).sort({ level: -1, xp: -1 }).limit(10);

    if (!topUsers.length) {
      return interaction.reply({
        content: "Nessun dato disponibile per la classifica.",
        ephemeral: true,
      });
    }

    const embed = new EmbedBuilder()
      .setTitle(`🏆 | Classifica Livelli - ${interaction.guild.name}`)
      .setColor("Gold")
      .setThumbnail(interaction.guild.iconURL({ dynamic: true }))
      .setTimestamp();

    const results = [];
    for (let i = 0; i < topUsers.length; i++) {
      const user = interaction.guild.members.cache.get(topUsers[i].userID) || { user: { tag: "Utente sconosciuto" } };
      results.push(`**${i + 1}.** ${user.user.tag} - Livello **${topUsers[i].level}** (${topUsers[i].xp} XP)`);
    }

    embed.setDescription(results.join("\n"));

    await interaction.reply({ embeds: [embed] });
  },
};
