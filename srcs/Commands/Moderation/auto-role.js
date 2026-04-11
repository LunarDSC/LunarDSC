const {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
  MessageFlags,
} = require("discord.js");
const { QuickDB } = require("quick.db");

const db = new QuickDB();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("auto-role")
    .setDescription("Configura ruoli automatici per i nuovi membri")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setDMPermission(false)
    .addSubcommand((sub) =>
      sub
        .setName("set")
        .setDescription("Imposta un unico ruolo per tutti i nuovi membri")
        .addRoleOption((option) =>
          option
            .setName("role")
            .setDescription("Ruolo da assegnare ai nuovi membri")
            .setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("member-add")
        .setDescription("Aggiunge un ruolo automatico per i membri (non bot)")
        .addRoleOption((option) =>
          option
            .setName("role")
            .setDescription("Ruolo da assegnare ai nuovi membri")
            .setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("member-remove")
        .setDescription("Rimuove un ruolo dalla lista per i membri")
        .addRoleOption((option) =>
          option
            .setName("role")
            .setDescription("Ruolo da rimuovere")
            .setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("bot-add")
        .setDescription("Aggiunge un ruolo automatico per i bot")
        .addRoleOption((option) =>
          option
            .setName("role")
            .setDescription("Ruolo da assegnare ai nuovi bot")
            .setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("bot-remove")
        .setDescription("Rimuove un ruolo dalla lista per i bot")
        .addRoleOption((option) =>
          option
            .setName("role")
            .setDescription("Ruolo da rimuovere")
            .setRequired(true)
        )
    )
    .addSubcommand((sub) =>
      sub.setName("clear").setDescription("Rimuove tutti i ruoli automatici")
    )
    .addSubcommand((sub) =>
      sub.setName("status").setDescription("Mostra la configurazione attuale")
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

    const simpleKey = `autorole_${guild.id}`;
    const enabledKey = `autorole_adv_enabled_${guild.id}`;
    const memberKey = `autorole_adv_member_roles_${guild.id}`;
    const botKey = `autorole_adv_bot_roles_${guild.id}`;

    const embed = new EmbedBuilder().setColor("Blurple").setTimestamp();

    if (sub === "set") {
      const role = options.getRole("role");
      await db.delete(enabledKey);
      await db.delete(memberKey);
      await db.delete(botKey);
      await db.set(simpleKey, role.id);

      embed
        .setTitle("✅ | Auto role impostato")
        .setDescription(`Tutti i nuovi membri riceveranno il ruolo ${role}.`);

      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (sub === "member-add") {
      const role = options.getRole("role");
      let roles = (await db.get(memberKey)) || [];
      if (!Array.isArray(roles)) roles = [];
      if (!roles.includes(role.id)) roles.push(role.id);
      await db.set(memberKey, roles);
      await db.set(enabledKey, true);
      await db.delete(simpleKey);

      embed
        .setTitle("✅ | Ruolo membro aggiunto")
        .setDescription(
          `Ruolo ${role} aggiunto. Ruoli membri: ${roles.map((id) => `<@&${id}>`).join(", ")}`
        );

      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (sub === "member-remove") {
      const role = options.getRole("role");
      let roles = ((await db.get(memberKey)) || []).filter((id) => id !== role.id);
      await db.set(memberKey, roles);
      const botRoles = (await db.get(botKey)) || [];
      if (!roles.length && (!botRoles || !botRoles.length)) await db.set(enabledKey, false);

      embed
        .setTitle("✅ | Ruolo membro rimosso")
        .setDescription(
          roles.length
            ? `Ruoli membri: ${roles.map((id) => `<@&${id}>`).join(", ")}`
            : "Nessun ruolo membro configurato."
        );

      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (sub === "bot-add") {
      const role = options.getRole("role");
      let roles = (await db.get(botKey)) || [];
      if (!Array.isArray(roles)) roles = [];
      if (!roles.includes(role.id)) roles.push(role.id);
      await db.set(botKey, roles);
      await db.set(enabledKey, true);
      await db.delete(simpleKey);

      embed
        .setTitle("✅ | Ruolo bot aggiunto")
        .setDescription(
          `Ruolo ${role} aggiunto. Ruoli bot: ${roles.map((id) => `<@&${id}>`).join(", ")}`
        );

      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (sub === "bot-remove") {
      const role = options.getRole("role");
      let roles = ((await db.get(botKey)) || []).filter((id) => id !== role.id);
      await db.set(botKey, roles);
      const memberRoles = (await db.get(memberKey)) || [];
      if (!roles.length && (!memberRoles || !memberRoles.length))
        await db.set(enabledKey, false);

      embed
        .setTitle("✅ | Ruolo bot rimosso")
        .setDescription(
          roles.length
            ? `Ruoli bot: ${roles.map((id) => `<@&${id}>`).join(", ")}`
            : "Nessun ruolo bot configurato."
        );

      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (sub === "clear") {
      await db.delete(simpleKey);
      await db.delete(enabledKey);
      await db.delete(memberKey);
      await db.delete(botKey);

      embed
        .setTitle("🧹 | Auto role resettato")
        .setDescription("Tutti i ruoli automatici sono stati rimossi.");

      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (sub === "status") {
      const simpleRoleId = await db.get(simpleKey);
      const advEnabled = (await db.get(enabledKey)) ?? false;
      const memberRoles = (await db.get(memberKey)) || [];
      const botRoles = (await db.get(botKey)) || [];

      if (simpleRoleId) {
        const role = guild.roles.cache.get(simpleRoleId);
        embed
          .setTitle("ℹ️ | Stato auto role")
          .addFields(
            { name: "Modalità", value: "Semplice", inline: true },
            { name: "Ruolo", value: role ? `${role}` : "Ruolo non trovato", inline: true }
          );
      } else if (advEnabled) {
        embed
          .setTitle("ℹ️ | Stato auto role")
          .addFields(
            { name: "Modalità", value: "Avanzata", inline: true },
            {
              name: "Ruoli membri",
              value: memberRoles.length
                ? memberRoles.map((id) => `<@&${id}>`).join(", ")
                : "Nessuno",
              inline: false,
            },
            {
              name: "Ruoli bot",
              value: botRoles.length
                ? botRoles.map((id) => `<@&${id}>`).join(", ")
                : "Nessuno",
              inline: false,
            }
          );
      } else {
        embed
          .setTitle("ℹ️ | Stato auto role")
          .setDescription("Nessun auto role configurato.");
      }

      return interaction.reply({ embeds: [embed], ephemeral: true });
    }
  },
};
