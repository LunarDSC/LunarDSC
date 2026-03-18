const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, REST, Routes } = require("discord.js");
const { token, id } = require("../../../config/bot.json");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("register")
    .setDescription("Aggiorna i comandi in memoria e li registra su Discord API.")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setDMPermission(false)
    .addStringOption((option) =>
      option
        .setName("type")
        .setDescription("Scegli se registrare i comandi globalmente o per il server locale.")
        .addChoices(
          { name: "Global", value: "global" },
          { name: "Local (Guild)", value: "local" }
        )
        .setRequired(true)
    ),

  async execute(interaction, client) {
    const type = interaction.options.getString("type");
    const clientID = `${id}`;
    const rest = new REST({ version: "10" }).setToken(token);

    await interaction.deferReply({ ephemeral: true });

    try {
      // 1. Reload commands from disk to client memory
      await client.HandlerCommand();

      // 2. Register to Discord API
      if (type === "local") {
        await rest.put(Routes.applicationGuildCommands(clientID, interaction.guild.id), {
          body: client.commandArry,
        });
        await interaction.editReply({
          content: `✅ | Comandi ricaricati e registrati correttamente per questo server (**${interaction.guild.name}**).`,
        });
      } else {
        await rest.put(Routes.applicationCommands(clientID), {
          body: client.commandArry,
        });
        await interaction.editReply({
          content: "✅ | Comandi ricaricati e registrati correttamente a livello **globale**.",
        });
      }
    } catch (error) {
      console.error(error);
      await interaction.editReply({
        content: `❌ | Errore durante la registrazione dei comandi:\n\`\`\`${error.message}\`\`\``,
      });
    }
  },
};
