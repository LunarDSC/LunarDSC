const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, ChannelType } = require("discord.js");
const { QuickDB } = require("quick.db");
const db = new QuickDB();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("level-config")
    .setDescription("Configura il sistema dei livelli del server.")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((sub) =>
      sub
        .setName("enable")
        .setDescription("Abilita il sistema dei livelli.")
    )
    .addSubcommand((sub) =>
      sub
        .setName("disable")
        .setDescription("Disabilita il sistema dei livelli.")
    )
    .addSubcommand((sub) =>
      sub
        .setName("channel")
        .setDescription("Imposta il canale per i messaggi di level up.")
        .addChannelOption((option) =>
          option
            .setName("canale")
            .setDescription("Canale vocale")
            .setRequired(true)
            .addChannelTypes(ChannelType.GuildText)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("role-reward")
        .setDescription("Imposta una ricompensa in ruoli per un livello.")
        .addIntegerOption((option) =>
          option
            .setName("livello")
            .setDescription("Il livello per la ricompensa.")
            .setRequired(true)
            .setMinValue(1)
        )
        .addRoleOption((option) =>
          option
            .setName("ruolo")
            .setDescription("Il ruolo per la ricompensa.")
            .setRequired(true)
        )
    ),

  async execute(interaction) {
    const { options, guild } = interaction;
    const sub = options.getSubcommand();
    const guildId = guild.id;

    if (sub === "enable") {
      await db.set(`level_system_enabled_${guildId}`, true);
      return interaction.reply({
        content: "✅ | Sistema dei livelli abilitato.",
        ephemeral: true,
      });
    }

    if (sub === "disable") {
      await db.set(`level_system_enabled_${guildId}`, false);
      return interaction.reply({
        content: "✅ | Sistema dei livelli disabilitato.",
        ephemeral: true,
      });
    }

    if (sub === "channel") {
      const channel = options.getChannel("canale");
      await db.set(`level_system_channel_${guildId}`, channel.id);
      return interaction.reply({
        content: `✅ | Canale per i messaggi di level up impostato su ${channel}.`,
        ephemeral: true,
      });
    }

    if (sub === "role-reward") {
      const level = options.getInteger("livello");
      const role = options.getRole("ruolo");

      let rewards = (await db.get(`level_system_roles_${guildId}`)) || [];
      const reward = rewards.find((r) => r.level === level);

      if (reward) {
        reward.roleId = role.id;
      } else {
        rewards.push({ level, roleId: role.id });
      }

      await db.set(`level_system_roles_${guildId}`, rewards);

      return interaction.reply({
        content: `✅ | Ricompensa in ruoli impostata: Raggiungi il livello **${level}** per ricevere ${role}.`,
        ephemeral: true,
      });
    }
  },
};
