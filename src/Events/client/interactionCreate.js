const { EmbedBuilder, MessageFlags } = require("discord.js");

module.exports = {
  name: "interactionCreate",

  async execute(interaction, client) {
    if (interaction.isStringSelectMenu() && interaction.customId === "help-menu") {
      const category = interaction.values[0];
      const commands = [...client.commands.values()].filter(
        (cmd) => (cmd.folder || "Altro") === category
      );

      const embed = new EmbedBuilder()
        .setTitle(`📖 Comandi - ${category}`)
        .setColor("Random")
        .setDescription(
          commands.length > 0
            ? commands
                .map(
                  (cmd) =>
                    `• \`/${cmd.data.name}\` — ${cmd.data.description || "—"}`
                )
                .join("\n")
            : "Nessun comando."
        )
        .setTimestamp();

      return interaction.update({ embeds: [embed], components: interaction.message.components });
    }

    if (interaction.isChatInputCommand()) {
      const { commands } = client;
      const { commandName } = interaction;
      const command = commands.get(commandName);

      if (!command) return;

      try {
        await command.execute(interaction, client);
      } catch (error) {
        console.error(error);

        await interaction.editReply({
          content: `Nel procedimento del commando si è verificato un problema, riprova più tardi`,
          flags: [MessageFlags.Ephemeral],
        });
      }
    }

    // Giveaway system join button
    if (interaction.isButton() && interaction.customId === "giveaway_join") {
      const giveawaySchema = require("../../../database/giveawaySchema");
      const giveaway = await giveawaySchema.findOne({ messageID: interaction.message.id });
      
      if (!giveaway || giveaway.ended) {
        return interaction.reply({ content: "❌ Questo giveaway è terminato.", flags: [MessageFlags.Ephemeral] });
      }

      if (giveaway.participants.includes(interaction.user.id)) {
        return interaction.reply({ content: "❌ Hai già partecipato a questo giveaway.", flags: [MessageFlags.Ephemeral] });
      }

      giveaway.participants.push(interaction.user.id);
      await giveaway.save();

      return interaction.reply({ content: "✅ Sei entrato nel giveaway!", flags: [MessageFlags.Ephemeral] });
    }
  },
};
