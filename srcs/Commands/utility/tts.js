const {
  SlashCommandBuilder,
  EmbedBuilder,
  MessageFlags,
} = require("discord.js");
const {
  joinVoiceChannel,
  createAudioPlayer,
  createAudioResource,
  AudioPlayerStatus,
  VoiceConnectionStatus,
  getVoiceConnection,
} = require("@discordjs/voice");
const googleTTS = require("google-tts-api");
const color = require("../../../config/config");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("tts")
    .setDescription("Converte il testo in audio nel tuo canale vocale")
    .addStringOption((option) =>
      option
        .setName("testo")
        .setDescription("Il testo da convertire in audio")
        .setRequired(true)
        .setMaxLength(200)
    )
    .addStringOption((option) =>
      option
        .setName("lingua")
        .setDescription("La lingua dell'audio (default: it)")
        .addChoices(
          { name: "Italiano", value: "it" },
          { name: "Inglese", value: "en" },
          { name: "Spagnolo", value: "es" },
          { name: "Francese", value: "fr" },
          { name: "Tedesco", value: "de" }
        )
    ),

  async execute(interaction) {
    const { options, guild, member } = interaction;
    const text = options.getString("testo");
    const lang = options.getString("lingua") || "it";

    const voiceChannel = member.voice.channel;

    if (!voiceChannel) {
      return interaction.reply({
        content: "❌ Devi essere in un canale vocale per usare questo comando!",
        flags: [MessageFlags.Ephemeral],
      });
    }

    if (!voiceChannel.joinable) {
      return interaction.reply({
        content: "❌ Non ho i permessi per entrare nel tuo canale vocale!",
        flags: [MessageFlags.Ephemeral],
      });
    }

    await interaction.deferReply();

    try {
      // Genera l'URL dell'audio TTS
      const url = googleTTS.getAudioUrl(text, {
        lang: lang,
        slow: false,
        host: "https://translate.google.com",
      });

      // Gestione connessione
      let connection = getVoiceConnection(guild.id);

      if (!connection) {
        connection = joinVoiceChannel({
          channelId: voiceChannel.id,
          guildId: guild.id,
          adapterCreator: guild.voiceAdapterCreator,
        });
      } else if (connection.joinConfig.channelId !== voiceChannel.id) {
        // Se il bot è già in un altro canale, si sposta
        connection.rejoin({
          channelId: voiceChannel.id,
        });
      }

      const player = createAudioPlayer();
      const resource = createAudioResource(url);

      connection.subscribe(player);
      player.play(resource);

      const embed = new EmbedBuilder()
        .setTitle("🎙️ Text-to-Speech")
        .setDescription(`Sto riproducendo il tuo messaggio in ${voiceChannel}`)
        .addFields({ name: "Testo", value: text })
        .setColor(color.blue || "Blue")
        .setTimestamp();

      await interaction.editReply({ embeds: [embed] });

      player.on(AudioPlayerStatus.Idle, () => {
        // Opzionale: disconnetti dopo un periodo di inattività o lascia il bot lì
        // Per ora lo lasciamo per permettere usi consecutivi veloci
      });

      player.on("error", (error) => {
        console.error("Errore Audio Player:", error);
        interaction.followUp({
          content: "❌ Si è verificato un errore durante la riproduzione dell'audio.",
          flags: [MessageFlags.Ephemeral],
        });
      });

    } catch (error) {
      console.error("Errore TTS:", error);
      return interaction.editReply({
        content: "❌ Si è verificato un errore durante la generazione del TTS.",
      });
    }
  },
};
