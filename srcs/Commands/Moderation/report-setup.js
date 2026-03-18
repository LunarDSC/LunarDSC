const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, ChannelType, MessageFlags } = require("discord.js");
const { QuickDB } = require("quick.db");
const db = new QuickDB();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("report-setup")
    .setDescription("Configura il canale dove verranno inviate le segnalazioni degli utenti.")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addChannelOption((option) =>
      option
        .setName("canale")
        .setDescription("Il canale dove inviare i log delle segnalazioni.")
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(true)
    ),

  async execute(interaction) {
    const channel = interaction.options.getChannel("canale");
    const guildId = interaction.guild.id;

    await db.set(`report_channel_${guildId}`, channel.id);

    const embed = new EmbedBuilder()
      .setTitle("✅ | Configurazione Segnalazioni")
      .setDescription(`Il canale delle segnalazioni è stato impostato su ${channel}.`)
      .setColor("Green")
      .setTimestamp();

    await interaction.reply({ embeds: [embed], flags: [MessageFlags.Ephemeral] });
  },
};
