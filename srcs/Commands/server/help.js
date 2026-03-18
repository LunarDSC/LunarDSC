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

    if (requestedCommand) {
      const command =
        client.commands.get(requestedCommand) ||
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
        .setColor("Random")
        .setDescription(command.data.description || "Nessuna descrizione.")
        .addFields(
          { name: "Categoria", value: command.folder || "Altro", inline: true },
          { name: "Utilizzo", value: `/${command.data.name}`, inline: true }
        )
        .setTimestamp();

      return interaction.reply({
        embeds: [embed],
        flags: [MessageFlags.Ephemeral],
      });
    }

    const config = require("../../../config/config.json");

    const overviewEmbed = new EmbedBuilder()
      .setTitle("📖 | Pannello Help")
      .setColor("Random")
      .setDescription(
        `${config.description || ""}\n\nSeleziona una **categoria** dal menu per vedere i comandi.\n\nPuoi usare \`/help command:<nome>\` per i dettagli di un comando.`
      )
      .setTimestamp();

    const menu = new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId("help-menu")
        .setPlaceholder("Seleziona una categoria")
        .addOptions(
          categories.map((cat) => ({
            label: cat.charAt(0).toUpperCase() + cat.slice(1),
            description: `Comandi di ${cat}`,
            value: cat,
          }))
        )
    );

    await interaction.reply({
      embeds: [overviewEmbed],
      components: [menu],
      flags: [MessageFlags.Ephemeral],
    });
  },
};