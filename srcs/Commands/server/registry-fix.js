const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, REST, Routes } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("registry-fix")
    .setDescription("Risolve il problema dei comandi duplicati pulendo le liste di Discord.")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setDMPermission(false)
    .addStringOption((option) =>
      option
        .setName("azione")
        .setDescription("Cosa vuoi pulire?")
        .setRequired(true)
        .addChoices(
          { name: "Pulisci Globali (Consigliato se usi GUILD_ID)", value: "clear_global" },
          { name: "Pulisci Locali (Rimuove i comandi da questo server)", value: "clear_local" }
        )
    ),

  async execute(interaction, client) {
    const action = interaction.options.getString("azione");
    const clientID = process.env.CLIENT_ID;
    const token = process.env.DISCORD_TOKEN;

    if (!clientID || !token) {
      return interaction.reply({
        content: "❌ Errore: CLIENT_ID o DISCORD_TOKEN mancanti nel file .env",
        ephemeral: true,
      });
    }

    const rest = new REST({ version: "10" }).setToken(token);
    await interaction.deferReply({ ephemeral: true });

    try {
      // Recupera comandi esistenti per preservare gli Entry Point (tipo 4)
      const currentCommands = await rest.get(Routes.applicationCommands(clientID));
      const entryPointCommands = currentCommands.filter(cmd => cmd.type === 4);

      if (action === "clear_global") {
        // Invece di un array vuoto [], inviamo solo gli Entry Point per evitare l'errore
        await rest.put(Routes.applicationCommands(clientID), { body: entryPointCommands });
        return interaction.editReply({
          content: `✅ | **Comandi Globali rimossi.**\nPreservati ${entryPointCommands.length} comandi Entry Point obbligatori.\nPotrebbe volerci fino a un'ora per l'aggiornamento.`,
        });
      } else if (action === "clear_local") {
        await rest.put(Routes.applicationGuildCommands(clientID, interaction.guild.id), { body: [] });
        return interaction.editReply({
          content: `✅ | **Comandi Locali rimossi con successo** da questo server (**${interaction.guild.name}**).`,
        });
      }
    } catch (error) {
      console.error(error);
      return interaction.editReply({
        content: `❌ | Errore durante la pulizia:\n\`\`\`${error.message}\`\`\``,
      });
    }
  },
};
