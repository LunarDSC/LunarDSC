const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const color = require("../../../config/config");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Mostra la latenza attuale e l'uptime del bot"),
  async execute(interaction) {
    const response = await interaction.deferReply({ withResponse: true });
    const sent = response.resource;
    
    const apiPing = interaction.client.ws.ping;
    const botPing = sent.createdTimestamp - interaction.createdTimestamp;
    
    // Calcolo dell'uptime in formato leggibile (1d 1h 1m 1s)
    let totalSeconds = (interaction.client.uptime / 1000);
    let days = Math.floor(totalSeconds / 86400);
    totalSeconds %= 86400;
    let hours = Math.floor(totalSeconds / 3600);
    totalSeconds %= 3600;
    let minutes = Math.floor(totalSeconds / 60);
    let seconds = Math.floor(totalSeconds % 60);

    let uptime = "";
    if (days > 0) uptime += `${days}d `;
    if (hours > 0) uptime += `${hours}h `;
    if (minutes > 0) uptime += `${minutes}m `;
    if (seconds > 0 || uptime === "") uptime += `${seconds}s`;

    const embed = new EmbedBuilder()
      .setTitle("🏓 Pong!")
      .setColor(color.blue || "Blue")
      .addFields(
        { name: "📡 API Latency", value: `\`${apiPing}ms\``, inline: true },
        { name: "🤖 Bot Latency", value: `\`${botPing}ms\``, inline: true },
        { name: "⏱️ Uptime", value: `\`${uptime.trim()}\``, inline: true }
      )
      .setTimestamp()
      .setFooter({ text: `Richiesto da ${interaction.user.tag}`, iconURL: interaction.user.displayAvatarURL() });

    await interaction.editReply({ embeds: [embed] });
  },
};
