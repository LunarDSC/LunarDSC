const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, MessageFlags } = require("discord.js");
const premiumSchema = require("../../../database/premiumSchema");
const color = require("../../../config/config");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("premium")
    .setDescription("Gestione del sistema premium")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand(sub =>
      sub.setName("check")
        .setDescription("Controlla lo stato premium del server")
    )
    .addSubcommand(sub =>
      sub.setName("add")
        .setDescription("Aggiunge premium a un server (Solo Developer)")
        .addStringOption(opt => opt.setName("guild_id").setDescription("ID del server").setRequired(true))
        .addIntegerOption(opt => opt.setName("days").setDescription("Giorni di premium").setRequired(true))
    )
    .addSubcommand(sub =>
      sub.setName("remove")
        .setDescription("Rimuove premium da un server (Solo Developer)")
        .addStringOption(opt => opt.setName("guild_id").setDescription("ID del server").setRequired(true))
    ),

  async execute(interaction, client) {
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guildId;

    if (sub === "check") {
      const data = await premiumSchema.findOne({ guildID: guildId });
      const isPremium = data?.isPremium || false;

      const embed = new EmbedBuilder()
        .setTitle("💎 | Stato Premium")
        .setColor(isPremium ? "Gold" : "Grey")
        .setDescription(isPremium 
          ? `Questo server è **Premium**!\nScadenza: ${data.premiumExpires ? `<t:${Math.floor(data.premiumExpires.getTime() / 1000)}:R>` : "Mai"}`
          : "Questo server non ha un abbonamento Premium attivo.")
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    }

    // Simple developer check (hardcoded for now based on bot.json owner if possible, otherwise just Admin)
    // In a real scenario, you'd check against an owner ID list in config
    const ownerId = "1011034942471413770"; // ID from bot.json as reference
    if (interaction.user.id !== ownerId) {
      return interaction.reply({ content: "❌ Solo gli sviluppatori del bot possono usare questo comando.", flags: [MessageFlags.Ephemeral] });
    }

    if (sub === "add") {
      const targetId = interaction.options.getString("guild_id");
      const days = interaction.options.getInteger("days");
      const expires = new Date();
      expires.setDate(expires.getDate() + days);

      await premiumSchema.findOneAndUpdate(
        { guildID: targetId },
        { 
          isPremium: true, 
          premiumSince: new Date(), 
          premiumExpires: expires,
          redeemedBy: interaction.user.id
        },
        { upsert: true, new: true }
      );

      return interaction.reply({ content: `✅ Premium aggiunto con successo al server \`${targetId}\` per ${days} giorni.` });
    }

    if (sub === "remove") {
      const targetId = interaction.options.getString("guild_id");
      await premiumSchema.findOneAndDelete({ guildID: targetId });
      return interaction.reply({ content: `✅ Premium rimosso dal server \`${targetId}\`.` });
    }
  }
};
