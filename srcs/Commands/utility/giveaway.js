const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits, MessageFlags } = require("discord.js");
const giveawaySchema = require("../../../database/giveawaySchema");

function parseDuration(durationStr) {
  const match = durationStr.match(/^(\d+)([smhd])$/);
  if (!match) return null;
  const value = parseInt(match[1]);
  const unit = match[2];
  const units = {
    s: 1000,
    m: 60000,
    h: 3600000,
    d: 86400000
  };
  return value * units[unit];
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("giveaway")
    .setDescription("Gestisci il sistema giveaway")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .setDMPermission(false)
    .addSubcommand(sub =>
      sub
        .setName("start")
        .setDescription("Inizia un nuovo giveaway")
        .addStringOption(opt => opt.setName("prize").setDescription("Il premio in palio").setRequired(true))
        .addStringOption(opt => opt.setName("duration").setDescription("Durata (es. 1h, 1d, 30m)").setRequired(true))
        .addIntegerOption(opt => opt.setName("winners").setDescription("Numero di vincitori").setRequired(false))
    )
    .addSubcommand(sub =>
      sub
        .setName("end")
        .setDescription("Termina un giveaway esistente")
        .addStringOption(opt => opt.setName("message_id").setDescription("ID del messaggio del giveaway").setRequired(true))
    )
    .addSubcommand(sub =>
      sub
        .setName("reroll")
        .setDescription("Rerolla un vincitore per un giveaway terminato")
        .addStringOption(opt => opt.setName("message_id").setDescription("ID del messaggio del giveaway").setRequired(true))
    ),

  async execute(interaction, client) {
    const sub = interaction.options.getSubcommand();

    if (sub === "start") {
      const prize = interaction.options.getString("prize");
      const durationStr = interaction.options.getString("duration");
      const winnerCount = interaction.options.getInteger("winners") || 1;

      const duration = parseDuration(durationStr);
      if (!duration) {
        return interaction.reply({ content: "❌ Durata non valida. Usa il formato: `1h`, `1d`, `30m`, `60s`.", flags: [MessageFlags.Ephemeral] });
      }

      const endTime = new Date(Date.now() + duration);

      const embed = new EmbedBuilder()
        .setTitle("🎉 | Giveaway Iniziato")
        .setDescription(`**Premio:** ${prize}\n**Vincitori:** ${winnerCount}\n**Termina:** <t:${Math.floor(endTime.getTime() / 1000)}:R>`)
        .setColor("Blue")
        .setTimestamp();

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("giveaway_join")
          .setLabel("Partecipa")
          .setEmoji("🎉")
          .setStyle(ButtonStyle.Primary)
      );

      const response = await interaction.reply({ embeds: [embed], components: [row], withResponse: true });
      const message = response.resource;

      await giveawaySchema.create({
        guildID: interaction.guild.id,
        channelID: interaction.channel.id,
        messageID: message.id,
        prize: prize,
        winnerCount: winnerCount,
        endTime: endTime,
        creatorID: interaction.user.id
      });
    }

    if (sub === "end") {
      const messageID = interaction.options.getString("message_id");
      const giveaway = await giveawaySchema.findOne({ messageID: messageID, guildID: interaction.guild.id });

      if (!giveaway) {
        return interaction.reply({ content: "❌ Giveaway non trovato.", flags: [MessageFlags.Ephemeral] });
      }

      if (giveaway.ended) {
        return interaction.reply({ content: "❌ Questo giveaway è già terminato.", flags: [MessageFlags.Ephemeral] });
      }

      await interaction.reply({ content: "⌛ Terminando il giveaway...", flags: [MessageFlags.Ephemeral] });
      await client.pickWinners(client, giveaway);
    }

    if (sub === "reroll") {
      const messageID = interaction.options.getString("message_id");
      const giveaway = await giveawaySchema.findOne({ messageID: messageID, guildID: interaction.guild.id });

      if (!giveaway) {
        return interaction.reply({ content: "❌ Giveaway non trovato.", flags: [MessageFlags.Ephemeral] });
      }

      if (!giveaway.ended) {
        return interaction.reply({ content: "❌ Questo giveaway non è ancora terminato.", flags: [MessageFlags.Ephemeral] });
      }

      const participants = giveaway.participants;
      if (participants.length === 0) {
        return interaction.reply({ content: "❌ Nessun partecipante a questo giveaway.", flags: [MessageFlags.Ephemeral] });
      }

      const newWinner = participants[Math.floor(Math.random() * participants.length)];
      await interaction.reply({ content: `🎉 Nuovo vincitore rerollato: <@${newWinner}>!`, flags: [MessageFlags.Ephemeral] });
      await interaction.channel.send(`🎉 Complimenti <@${newWinner}>! Sei il nuovo vincitore del reroll per **${giveaway.prize}**!`);
    }
  },
};
