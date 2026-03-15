const {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
} = require("discord.js");
const tkSchema = require("../../../database/tkSchema");
const { QuickDB } = require("quick.db");

const db = new QuickDB();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("tk-rate")
    .setDescription("Valuta il supporto ricevuto nel ticket (1-5)")
    .setDMPermission(false)
    .addIntegerOption((option) =>
      option
        .setName("valore")
        .setDescription("Voto da 1 a 5")
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(5)
    ),

  async execute(interaction) {
    const { channel, guild, member } = interaction;
    if (!guild) {
      return interaction.reply({
        content: "Questo comando può essere usato solo in un server.",
        ephemeral: true,
      });
    }

    const rating = interaction.options.getInteger("valore");
    const ticket = await tkSchema.findOne({
      guildID: guild.id,
      ticketChannelID: channel.id,
    });

    if (!ticket) {
      return interaction.reply({
        content: "Questo canale non è un ticket.",
        ephemeral: true,
      });
    }

    const isOwner = ticket.ticketMemberID === member.id;
    const isStaff = member.permissions.has(PermissionFlagsBits.ManageThreads);

    if (!isOwner && !isStaff) {
      return interaction.reply({
        content: "Solo il creatore del ticket o lo staff possono valutare.",
        ephemeral: true,
      });
    }

    ticket.rating = rating;
    await ticket.save().catch(() => {});

    const logsId = await db.get(`ticket_adv_logs_${guild.id}`);
    const logsCh = logsId ? guild.channels.cache.get(logsId) : null;

    if (logsCh) {
      const logEmbed = new EmbedBuilder()
        .setTitle("⭐ | Ticket valutato")
        .setColor("Gold")
        .addFields(
          { name: "Ticket", value: `${channel}`, inline: true },
          { name: "Valutazione", value: `${rating}/5`, inline: true },
          { name: "Da", value: `${member}`, inline: true }
        )
        .setTimestamp();
      await logsCh.send({ embeds: [logEmbed] }).catch(() => {});
    }

    return interaction.reply({
      content: `✅ Valutazione **${rating}/5** registrata.`,
      ephemeral: true,
    });
  },
};
