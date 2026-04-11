const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  MessageFlags,
} = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("help")
    .setDescription("Mostra la lista dei comandi del bot")
    .addStringOption((option) =>
      option
        .setName("command")
        .setDescription("Nome del comando per vedere i dettagli")
        .setRequired(false)
    ),

  async execute(interaction, client) {
    const requestedCommand = interaction.options.getString("command");
    const allCommands = [...client.commands.values()];
    const categories = [...new Set(allCommands.map((cmd) => cmd.folder || "Altro"))];

    const config = require("../../../config/config.json");
    const color = require("../../../config/config");

    if (requestedCommand) {
      const command =
        client.commands.get(requestedCommand.toLowerCase()) ||
        allCommands.find(
          (cmd) =>
            cmd.data?.name?.toLowerCase() === requestedCommand.toLowerCase()
        );

      if (!command) {
        return interaction.reply({
          content: `❌ Comando \`${requestedCommand}\` non trovato.`,
          flags: [MessageFlags.Ephemeral],
        });
      }

      const embed = new EmbedBuilder()
        .setTitle(`📖 Comando: /${command.data.name}`)
        .setColor(color.blue || "Blue")
        .setDescription(command.data.description || "Nessuna descrizione.")
        .addFields(
          { name: "📁 Categoria", value: `\`${command.folder || "Altro"}\``, inline: true },
          { name: "🛠️ Utilizzo", value: `\`/${command.data.name}\``, inline: true }
        )
        .setThumbnail(config.logo || null)
        .setTimestamp()
        .setFooter({ text: `LunarDSC Help System`, iconURL: client.user.displayAvatarURL() });

      return interaction.reply({
        embeds: [embed],
        flags: [MessageFlags.Ephemeral],
      });
    }

    const overviewEmbed = new EmbedBuilder()
      .setTitle("📖 | Pannello di Controllo Help")
      .setColor(color.blue || "Blue")
      .setThumbnail(config.logo || null)
      .setDescription(
        `Benvenuto nel sistema di aiuto di **LunarDSC**!\n\n${config.description || ""}\n\n` +
        "**Come navigare:**\n" +
        "- Seleziona una **categoria** dal menu a tendina qui sotto per visualizzare tutti i comandi disponibili.\n" +
        "- Usa `/help command:<nome>` per informazioni dettagliate su un comando specifico.\n\n" +
        "**Statistiche:**\n" +
        `📂 Categorie: \`${categories.length}\` | 📜 Comandi: \`${allCommands.length}\``
      )
      .setFooter({ text: "Sviluppato con ❤️ da LunarDSC Team", iconURL: client.user.displayAvatarURL() })
      .setTimestamp();

    const menu = new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId("help-menu")
        .setPlaceholder("✨ Scegli una categoria...")
        .addOptions(
          categories.map((cat) => {
            let emoji = "📁";
            if (cat.toLowerCase() === "community") emoji = "👥";
            if (cat.toLowerCase() === "moderation") emoji = "🛡️";
            if (cat.toLowerCase() === "utility") emoji = "🛠️";
            if (cat.toLowerCase() === "server") emoji = "🖥️";

            return {
              label: cat.charAt(0).toUpperCase() + cat.slice(1),
              description: `Visualizza i comandi della categoria ${cat}`,
              value: cat.toLowerCase(),
              emoji: emoji
            };
          })
        )
    );

    await interaction.reply({
      embeds: [overviewEmbed],
      components: [menu],
      flags: [MessageFlags.Ephemeral],
    });
  },
};