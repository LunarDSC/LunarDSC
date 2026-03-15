const {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
  ChannelType,
} = require("discord.js");
const { QuickDB } = require("quick.db");

const db = new QuickDB();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("tk-advanced")
    .setDescription("Configura impostazioni avanzate per i ticket")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setDMPermission(false)
    .addSubcommand((sub) =>
      sub
        .setName("logs")
        .setDescription("Imposta il canale per i log di apertura/chiusura ticket")
        .addChannelOption((option) =>
          option
            .setName("canale")
            .setDescription("Canale dove inviare i log")
            .setRequired(true)
            .addChannelTypes(ChannelType.GuildText)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("max-tickets")
        .setDescription("Numero massimo di ticket aperti per utente")
        .addIntegerOption((option) =>
          option
            .setName("numero")
            .setDescription("Massimo ticket aperti (1-10)")
            .setRequired(true)
            .setMinValue(1)
            .setMaxValue(10)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("reset")
        .setDescription("Resetta le impostazioni avanzate dei ticket")
    )
    .addSubcommand((sub) =>
      sub
        .setName("status")
        .setDescription("Mostra la configurazione avanzata attuale")
    ),

  async execute(interaction) {
    const { options, guild } = interaction;
    const sub = options.getSubcommand();

    if (!guild) {
      return interaction.reply({
        content: "Questo comando può essere usato solo in un server.",
        ephemeral: true,
      });
    }

    const logsKey = `ticket_adv_logs_${guild.id}`;
    const maxKey = `ticket_adv_max_${guild.id}`;

    if (sub === "logs") {
      const channel = options.getChannel("canale");
      await db.set(logsKey, channel.id);

      const embed = new EmbedBuilder()
        .setTitle("✅ | Canale log ticket impostato")
        .setDescription(`I log verranno inviati in ${channel}.`)
        .setColor("Green")
        .setTimestamp();

      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (sub === "max-tickets") {
      const n = options.getInteger("numero");
      await db.set(maxKey, n);

      const embed = new EmbedBuilder()
        .setTitle("✅ | Limite impostato")
        .setDescription(`Ogni utente può avere max **${n}** ticket aperti.`)
        .setColor("Green")
        .setTimestamp();

      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (sub === "reset") {
      await db.delete(logsKey);
      await db.delete(maxKey);

      const embed = new EmbedBuilder()
        .setTitle("🧹 | Impostazioni resettate")
        .setDescription("Impostazioni avanzate ticket rimosse.")
        .setColor("Red")
        .setTimestamp();

      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (sub === "status") {
      const logsId = await db.get(logsKey);
      const max = await db.get(maxKey);

      const logsCh = logsId && guild.channels.cache.get(logsId)
        ? `<#${logsId}>`
        : "Non configurato";

      const embed = new EmbedBuilder()
        .setTitle("ℹ️ | Stato ticket avanzati")
        .addFields(
          { name: "Canale log", value: logsCh, inline: true },
          {
            name: "Max ticket/utente",
            value: max ? `${max}` : "Nessun limite",
            inline: true,
          }
        )
        .setColor("Blurple")
        .setTimestamp();

      return interaction.reply({ embeds: [embed], ephemeral: true });
    }
  },
};
