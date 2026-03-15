const {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
} = require("discord.js");
const { QuickDB } = require("quick.db");
const config = require("../../../config/config.json");

const db = new QuickDB();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("premium")
    .setDescription("Gestisce il sistema premium del server")
    .setDMPermission(false)
    .addSubcommand((sub) =>
      sub.setName("status").setDescription("Mostra lo stato premium del server")
    )
    .addSubcommand((sub) =>
      sub
        .setName("enable")
        .setDescription("Abilita il premium su questo server")
    )
    .addSubcommand((sub) =>
      sub
        .setName("disable")
        .setDescription("Disabilita il premium su questo server")
    )
    .addSubcommand((sub) =>
      sub
        .setName("info")
        .setDescription("Informazioni su come acquistare il premium")
    ),

  async execute(interaction) {
    const { options, guild, member } = interaction;
    const sub = options.getSubcommand();

    if (!guild) {
      return interaction.reply({
        content: "Questo comando può essere usato solo in un server.",
        ephemeral: true,
      });
    }

    const key = `premium_guild_${guild.id}`;
    const data = (await db.get(key)) || { active: false, since: null, by: null };

    if (sub === "status") {
      const embed = new EmbedBuilder()
        .setTitle("⭐ | Stato Premium")
        .setColor(data.active ? "Gold" : "Red")
        .addFields(
          { name: "Stato", value: data.active ? "✅ Attivo" : "⛔ Non attivo", inline: true },
          {
            name: "Attivato da",
            value: data.by ? `<@${data.by}>` : "—",
            inline: true,
          },
          {
            name: "Dal",
            value: data.since
              ? `<t:${Math.floor(data.since / 1000)}:F>`
              : "—",
            inline: true,
          }
        )
        .setFooter({ text: "Usa /premium info per acquistare." })
        .setTimestamp();

      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (sub === "enable" || sub === "disable") {
      if (
        !member.permissions.has(PermissionFlagsBits.Administrator) &&
        member.id !== guild.ownerId
      ) {
        return interaction.reply({
          content: "Solo gli amministratori possono gestire il premium.",
          ephemeral: true,
        });
      }
    }

    if (sub === "enable") {
      await db.set(key, {
        active: true,
        since: data.since || Date.now(),
        by: data.by || member.id,
      });

      const embed = new EmbedBuilder()
        .setTitle("✅ | Premium abilitato")
        .setDescription("Il premium è stato **abilitato** su questo server.")
        .setColor("Gold")
        .setTimestamp();

      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (sub === "disable") {
      await db.set(key, { ...data, active: false });

      const embed = new EmbedBuilder()
        .setTitle("⛔ | Premium disabilitato")
        .setDescription("Il premium è stato **disabilitato**.")
        .setColor("Red")
        .setTimestamp();

      return interaction.reply({ embeds: [embed], ephemeral: true });
    }

    if (sub === "info") {
      const embed = new EmbedBuilder()
        .setTitle("💎 | Premium")
        .setColor("Blurple")
        .setDescription("Sblocca funzionalità extra supportando lo sviluppo del bot.")
        .addFields({
          name: "Come acquistare",
          value: config.bot
            ? `[Link shop](${config.bot})`
            : "Link non configurato.",
        })
        .setTimestamp();

      return interaction.reply({ embeds: [embed], ephemeral: true });
    }
  },
};
