const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require("discord.js");
const afkschema = require("../../../database/afk");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("afk")
    .setDescription("Ti mette in afk")
    .addSubcommand((s) =>
      s
        .setName("set")
        .setDescription("via in afk")
        .addStringOption((o) =>
          o
            .setName("motivo")
            .setDescription("metti il motivo del afk")
            .setRequired(false)
        )
    ),
  async execute(interaction) {
    const { options, guild, user } = interaction;
    const sub = options.getSubcommand();

    const Data = await afkschema.findOne({ Guild: guild.id, User: user.id });

    switch (sub) {
      case "set":
        if (Data)
          return await interaction.reply({
            content: "Sei già AFK su questo server.",
            flags: [MessageFlags.Ephemeral],
          });
        else {
          const message = options.getString("motivo") || "Sono in afk";
          await afkschema.create({
            Guild: guild.id,
            User: user.id,
            Message: message,
          });

          const embed = new EmbedBuilder()
            .setColor('#00c7fe')
            .setDescription(
              `Ora sei AFK su questo server, motivo: **${message}**`
            );

          await interaction.reply({ embeds: [embed] });
        }
    }
  },
};
