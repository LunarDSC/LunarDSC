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
    .setName("presence-advanced")
    .setDescription("Configura la presenza avanzata (Rich Presence) del bot")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setDMPermission(false)
    .addSubcommand((sub) =>
      sub
        .setName("set")
        .setDescription("Imposta la Rich Presence completa")
        .addStringOption((option) =>
          option
            .setName("attivita")
            .setDescription("Nome dell'attività (es. Musica)")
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
            .setName("details")
            .setDescription("Dettagli aggiuntivi (sotto il nome)")
            .setRequired(false)
        )
        .addStringOption((option) =>
          option
            .setName("state")
            .setDescription("Stato dell'attività (sotto i dettagli)")
            .setRequired(false)
        )
        .addStringOption((option) =>
          option
            .setName("large_image")
            .setDescription("URL dell'immagine grande")
            .setRequired(false)
        )
        .addStringOption((option) =>
          option
            .setName("large_text")
            .setDescription("Testo al passaggio del mouse sull'immagine grande")
            .setRequired(false)
        )
        .addStringOption((option) =>
          option
            .setName("small_image")
            .setDescription("URL dell'immagine piccola")
            .setRequired(false)
        )
        .addStringOption((option) =>
          option
            .setName("small_text")
            .setDescription("Testo al passaggio del mouse sull'immagine piccola")
            .setRequired(false)
        )
        .addStringOption((option) =>
          option
            .setName("button_1_label")
            .setDescription("Testo del primo pulsante")
            .setRequired(false)
        )
        .addStringOption((option) =>
          option
            .setName("button_1_url")
            .setDescription("URL del primo pulsante")
            .setRequired(false)
        )
        .addStringOption((option) =>
          option
            .setName("button_2_label")
            .setDescription("Testo del secondo pulsante")
            .setRequired(false)
        )
        .addStringOption((option) =>
          option
            .setName("button_2_url")
            .setDescription("URL del secondo pulsante")
            .setRequired(false)
        )
        .addBooleanOption((option) =>
          option
            .setName("use_timestamp")
            .setDescription("Mostra il tempo trascorso dall'avvio del bot")
            .setRequired(false)
        )
        .addIntegerOption((option) =>
          option
            .setName("party_size")
            .setDescription("Dimensione attuale del party")
            .setRequired(false)
        )
        .addIntegerOption((option) =>
          option
            .setName("party_max")
            .setDescription("Dimensione massima del party")
            .setRequired(false)
        )
        .addStringOption((option) =>
          option
            .setName("stato")
            .setDescription("Stato del bot (Online, DND, ecc.)")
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
      sub.setName("status").setDescription("Mostra la configurazione attuale")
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

    const key = "presence_config_advanced";

    if (sub === "set") {
      const config = {
        name: options.getString("attivita"),
        type: options.getString("tipo") || "playing",
        details: options.getString("details"),
        state: options.getString("state"),
        largeImage: options.getString("large_image"),
        largeText: options.getString("large_text"),
        smallImage: options.getString("small_image"),
        smallText: options.getString("small_text"),
        button1Label: options.getString("button_1_label"),
        button1Url: options.getString("button_1_url"),
        button2Label: options.getString("button_2_label"),
        button2Url: options.getString("button_2_url"),
        useTimestamp: options.getBoolean("use_timestamp"),
        partySize: options.getInteger("party_size"),
        partyMax: options.getInteger("party_max"),
        status: options.getString("stato") || "online",
      };

      await db.set(key, config);

      const activityData = {
        name: config.name,
        type: ACTIVITY_TYPES[config.type] ?? ActivityType.Playing,
      };

      if (config.details) activityData.details = config.details;
      if (config.state) activityData.state = config.state;
      if (config.useTimestamp) activityData.timestamps = { start: client.readyAt };

      if (config.partySize && config.partyMax) {
        activityData.party = { size: config.partySize, max: config.partyMax };
      }

      if (config.largeImage || config.smallImage) {
        activityData.assets = {};
        if (config.largeImage) activityData.assets.largeImage = config.largeImage;
        if (config.largeText) activityData.assets.largeText = config.largeText;
        if (config.smallImage) activityData.assets.smallImage = config.smallImage;
        if (config.smallText) activityData.assets.smallText = config.smallText;
      }

      const buttons = [];
      if (config.button1Label && config.button1Url) buttons.push({ label: config.button1Label, url: config.button1Url });
      if (config.button2Label && config.button2Url) buttons.push({ label: config.button2Label, url: config.button2Url });
      if (buttons.length > 0) activityData.buttons = buttons;

      client.user.setPresence({
        activities: [activityData],
        status: config.status,
      });

      const embed = new EmbedBuilder()
        .setTitle("✅ | Rich Presence Aggiornata")
        .setDescription(`La Rich Presence è stata configurata con successo.`)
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
        .setTitle("🔄 | Presenza Resettata")
        .setDescription("La presenza è stata ripristinata al valore predefinito.")
        .setColor("Blurple")
        .setTimestamp();

      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (sub === "status") {
      const config = await db.get(key);
      
      if (!config) {
        return interaction.reply({
          content: "Nessuna configurazione avanzata trovata. Il bot sta usando la presenza predefinita.",
          ephemeral: true,
        });
      }

      const embed = new EmbedBuilder()
        .setTitle("ℹ️ | Configurazione Rich Presence")
        .setColor("Blurple")
        .addFields(
          { name: "Attività", value: config.name, inline: true },
          { name: "Tipo", value: config.type, inline: true },
          { name: "Stato", value: config.status, inline: true },
          { name: "Dettagli", value: config.details || "—", inline: true },
          { name: "Stato Rich", value: config.state || "—", inline: true },
          { name: "Timestamp", value: config.useTimestamp ? "Sì" : "No", inline: true }
        )
        .setTimestamp();

      return interaction.reply({ embeds: [embed], ephemeral: true });
    }
  },
};
