const {
  SlashCommandBuilder,
  EmbedBuilder,
  MessageFlags,
} = require("discord.js");
const { getVoiceConnection } = require("@discordjs/voice");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("tts-leave")
    .setDescription("Disconnette il bot dal canale vocale (Sistema TTS)"),

  async execute(interaction) {
    const { guild, member } = interaction;
    const connection = getVoiceConnection(guild.id);

    if (!connection) {
      return interaction.reply({
        content: "❌ Il bot non è attualmente in un canale vocale.",
        flags: [MessageFlags.Ephemeral],
      });
    }

    if (!member.voice.channel || member.voice.channel.id !== connection.joinConfig.channelId) {
      return interaction.reply({
        content: "❌ Devi essere nello stesso canale vocale del bot per disconnetterlo.",
        flags: [MessageFlags.Ephemeral],
      });
    }

    connection.destroy();

    const embed = new EmbedBuilder()
      .setTitle("👋 Disconnessione")
      .setDescription("Il bot è stato disconnesso correttamente dal canale vocale.")
      .setColor("Red")
      .setTimestamp();

    return interaction.reply({ embeds: [embed] });
  },
};
