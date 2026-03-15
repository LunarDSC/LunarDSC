const {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
  ActivityType,
} = require("discord.js");
const { QuickDB } = require("quick.db");

const db = new QuickDB();

const ACTIVITY_TYPES = {
  playing: ActivityType.Playing,
  watching: ActivityType.Watching,
  listening: ActivityType.Listening,
  competing: ActivityType.Competing,
  custom: ActivityType.Custom,
};

module.exports = {
  data: new SlashCommandBuilder()
    .setName("presence")
    .setDescription("Configura la presenza (attività e stato) del bot")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setDMPermission(false)
    .addSubcommand((sub) =>
      sub
        .setName("set")
        .setDescription("Imposta attività e stato")
        .addStringOption((option) =>
          option
            .setName("attivita")
            .setDescription("Testo dell'attività (es. Musica)")
            .setRequired(true)
        )
        .addStringOption((option) =>
          option
            .setName("tipo")
            .setDescription("Tipo di attività")
            .setRequired(false)
            .addChoices(
              { name: "Playing", value: "playing" },
              { name: "Watching", value: "watching" },
              { name: "Listening to", value: "listening" },
              { name: "Competing in", value: "competing" },
              { name: "Custom", value: "custom" }
            )
        )
        .addStringOption((option) =>
          option
            .setName("stato")
            .setDescription("Stato del bot")
            .setRequired(false)
            .addChoices(
              { name: "Online", value: "online" },
              { name: "Idle", value: "idle" },
              { name: "Do Not Disturb", value: "dnd" },
              { name: "Invisible", value: "invisible" }
            )
        )
    )
    .addSubcommand((sub) =>
      sub.setName("reset").setDescription("Ripristina la presenza predefinita")
    )
    .addSubcommand((sub) =>
      sub.setName("status").setDescription("Mostra la presenza attuale")
    ),

  async execute(interaction, client) {
    const { options, guild } = interaction;
    const sub = options.getSubcommand();

    if (!guild) {
      return interaction.reply({
        content: "Questo comando può essere usato solo in un server.",
        ephemeral: true,
      });
    }

    const key = "presence_config";

    if (sub === "set") {
      const attivita = options.getString("attivita");
      const tipo = options.getString("tipo") || "playing";
      const stato = options.getString("stato") || "online";

      const config = {
        name: attivita,
        type: tipo,
        status: stato,
      };
      await db.set(key, config);

      client.user.setPresence({
        activities: [
          {
            name: attivita,
            type: ACTIVITY_TYPES[tipo] ?? ActivityType.Playing,
          },
        ],
        status: stato,
      });

      const embed = new EmbedBuilder()
        .setTitle("✅ | Presenza aggiornata")
        .setDescription(
          `**Attività:** ${tipo} ${attivita}\n**Stato:** ${stato}`
        )
        .setColor("Green")
        .setTimestamp();

      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (sub === "reset") {
      await db.delete(key);

      client.user.setPresence({
        activities: [{ name: "🔴 | MANUNTENZIONE", type: ActivityType.Custom }],
        status: "online",
      });

      const embed = new EmbedBuilder()
        .setTitle("🔄 | Presenza resettata")
        .setDescription("Presenza ripristinata al valore predefinito.")
        .setColor("Blurple")
        .setTimestamp();

      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (sub === "status") {
      const config = await db.get(key);
      const presence = client.user.presence;

      const attivita = presence?.activities?.[0];
      const tipo = attivita?.type ?? 0;
      const tipoNames = {
        0: "Playing",
        1: "Streaming",
        2: "Listening",
        3: "Watching",
        4: "Custom",
        5: "Competing",
      };

      const embed = new EmbedBuilder()
        .setTitle("ℹ️ | Presenza attuale")
        .addFields(
          {
            name: "Attività",
            value: attivita?.name ?? "—",
            inline: true,
          },
          {
            name: "Tipo",
            value: tipoNames[tipo] ?? "—",
            inline: true,
          },
          {
            name: "Stato",
            value: presence?.status ?? "—",
            inline: true,
          },
          {
            name: "Salvata",
            value: config ? "Sì (persistente)" : "No (predefinita)",
            inline: false,
          }
        )
        .setColor("Blurple")
        .setTimestamp();

      return interaction.reply({ embeds: [embed], ephemeral: true });
    }
  },
};
