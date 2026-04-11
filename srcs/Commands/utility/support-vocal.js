const {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
  ChannelType,
  MessageFlags,
} = require("discord.js");
const { QuickDB } = require("quick.db");

const db = new QuickDB();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("support-vocal")
    .setDescription("Configura il sistema di supporto vocale")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setDMPermission(false)
    .addSubcommand((sub) =>
      sub
        .setName("setup")
        .setDescription("Imposta il canale lobby per il supporto vocale")
        .addChannelOption((option) =>
          option
            .setName("lobby")
            .setDescription(
              "Canale vocale dove gli utenti entrano per creare un canale di supporto"
            )
            .setRequired(true)
            .addChannelTypes(ChannelType.GuildVoice)
        )
        .addChannelOption((option) =>
          option
            .setName("categoria")
            .setDescription("Categoria dove creare i canali di supporto")
            .setRequired(false)
            .addChannelTypes(ChannelType.GuildCategory)
        )
        .addRoleOption((option) =>
          option
            .setName("staff")
            .setDescription("Ruolo staff che potrà entrare nei canali di supporto")
            .setRequired(false)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("disable")
        .setDescription("Disabilita il sistema di supporto vocale")
    )
    .addSubcommand((sub) =>
      sub
        .setName("status")
        .setDescription("Mostra lo stato del sistema di supporto vocale")
    ),

  async execute(interaction) {
    const { options, guild } = interaction;
    const sub = options.getSubcommand();

    if (!guild) {
      return interaction.reply({
        content: "Questo comando può essere usato solo in un server.",
        flags: [MessageFlags.Ephemeral],
      });
    }

    const enabledKey = `support_vocal_enabled_${guild.id}`;
    const lobbyKey = `support_vocal_lobby_${guild.id}`;
    const categoryKey = `support_vocal_category_${guild.id}`;
    const staffKey = `support_vocal_staff_${guild.id}`;

    if (sub === "setup") {
      const lobby = options.getChannel("lobby");
      const category = options.getChannel("categoria");
      const staffRole = options.getRole("staff");

      await db.set(enabledKey, true);
      await db.set(lobbyKey, lobby.id);
      await db.set(categoryKey, category ? category.id : null);
      await db.set(staffKey, staffRole ? staffRole.id : null);

      const embed = new EmbedBuilder()
        .setTitle("✅ | Supporto vocale abilitato")
        .setDescription(
          `Sistema configurato.\n\n**Lobby:** ${lobby}\n**Categoria:** ${
            category ? category : "Stessa della lobby"
          }\n**Ruolo staff:** ${staffRole ? staffRole : "Nessuno"}`
        )
        .setColor("Green")
        .setTimestamp();

      return interaction.reply({ embeds: [embed], flags: [MessageFlags.Ephemeral] });
    }

    if (sub === "disable") {
      await db.set(enabledKey, false);

      const embed = new EmbedBuilder()
        .setTitle("⛔ | Supporto vocale disabilitato")
        .setDescription("Il sistema di supporto vocale è stato disabilitato.")
        .setColor("Red")
        .setTimestamp();

      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (sub === "status") {
      const enabled = (await db.get(enabledKey)) ?? false;
      const lobbyId = await db.get(lobbyKey);
      const categoryId = await db.get(categoryKey);
      const staffRoleId = await db.get(staffKey);

      const lobbyChannel =
        lobbyId && guild.channels.cache.get(lobbyId)
          ? `<#${lobbyId}>`
          : "Non configurato";
      const categoryChannel =
        categoryId && guild.channels.cache.get(categoryId)
          ? `<#${categoryId}>`
          : "Stessa della lobby";
      const staffRole =
        staffRoleId && guild.roles.cache.get(staffRoleId)
          ? `<@&${staffRoleId}>`
          : "Nessuno";

      const embed = new EmbedBuilder()
        .setTitle("ℹ️ | Stato supporto vocale")
        .addFields(
          {
            name: "Stato",
            value: enabled ? "✅ Abilitato" : "⛔ Disabilitato",
            inline: true,
          },
          { name: "Lobby", value: lobbyChannel, inline: true },
          { name: "Categoria", value: categoryChannel, inline: true },
          { name: "Ruolo staff", value: staffRole, inline: true }
        )
        .setColor("Blurple")
        .setTimestamp();

      return interaction.reply({ embeds: [embed], ephemeral: true });
    }
  },
};
