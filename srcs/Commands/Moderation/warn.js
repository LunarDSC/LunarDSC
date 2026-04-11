const {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
  MessageFlags,
} = require("discord.js");
const warnSchema = require("../../../database/warnSchema");
const color = require("../../../config/config");
const { v4: uuidv4 } = require("uuid");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("warn")
    .setDescription("Gestione avanzata dei warning")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .setDMPermission(false)
    // Sottocomando: ADD
    .addSubcommand((sub) =>
      sub
        .setName("add")
        .setDescription("Aggiunge un warning a un utente")
        .addUserOption((opt) =>
          opt
            .setName("utente")
            .setDescription("L'utente da ammonire")
            .setRequired(true)
        )
        .addStringOption((opt) =>
          opt
            .setName("motivo")
            .setDescription("Il motivo del warning")
            .setRequired(true)
        )
    )
    // Sottocomando: REMOVE
    .addSubcommand((sub) =>
      sub
        .setName("remove")
        .setDescription("Rimuove un warning specifico tramite ID")
        .addStringOption((opt) =>
          opt
            .setName("warn_id")
            .setDescription("L'ID univoco del warning")
            .setRequired(true)
        )
    )
    // Sottocomando: LIST
    .addSubcommand((sub) =>
      sub
        .setName("list")
        .setDescription("Visualizza tutti i warning di un utente")
        .addUserOption((opt) =>
          opt
            .setName("utente")
            .setDescription("L'utente di cui vedere i warning")
            .setRequired(true)
        )
    )
    // Sottocomando: CLEAR
    .addSubcommand((sub) =>
      sub
        .setName("clear")
        .setDescription("Rimuove tutti i warning di un utente")
        .addUserOption((opt) =>
          opt
            .setName("utente")
            .setDescription("L'utente a cui resettare i warning")
            .setRequired(true)
        )
    ),

  async execute(interaction) {
    const { options, guild, user, member } = interaction;
    const sub = options.getSubcommand();

    // Gestione ADD
    if (sub === "add") {
      const targetUser = options.getUser("utente");
      const reason = options.getString("motivo");
      const warnID = uuidv4().split("-")[0].toUpperCase(); // Genera un ID corto e leggibile

      let data = await warnSchema.findOne({
        GuildID: guild.id,
        UserID: targetUser.id,
      });

      if (!data) {
        data = new warnSchema({
          GuildID: guild.id,
          UserID: targetUser.id,
          Warns: [],
        });
      }

      data.Warns.push({
        WarnID: warnID,
        ModeratorID: user.id,
        Reason: reason,
        Timestamp: new Date(),
      });

      await data.save();

      const embed = new EmbedBuilder()
        .setTitle("Warning Aggiunto")
        .setColor(color.orange || "Orange")
        .addFields(
          { name: "Utente", value: `${targetUser.tag}`, inline: true },
          { name: "Moderatore", value: `${user.tag}`, inline: true },
          { name: "ID Warning", value: `\`${warnID}\``, inline: true },
          { name: "Motivo", value: reason }
        )
        .setTimestamp();

      // Prova a inviare un DM all'utente
      targetUser.send({
        content: `Sei stato ammonito nel server **${guild.name}**.\n**Motivo:** ${reason}\n**ID Warning:** ${warnID}`
      }).catch(() => null);

      return interaction.reply({ embeds: [embed] });
    }

    // Gestione REMOVE
    if (sub === "remove") {
      const warnID = options.getString("warn_id").toUpperCase();

      const data = await warnSchema.findOne({
        GuildID: guild.id,
        "Warns.WarnID": warnID,
      });

      if (!data) {
        return interaction.reply({
          content: "Nessun warning trovato con questo ID in questo server.",
          flags: [MessageFlags.Ephemeral],
        });
      }

      const warnIndex = data.Warns.findIndex((w) => w.WarnID === warnID);
      data.Warns.splice(warnIndex, 1);
      
      if (data.Warns.length === 0) {
        await warnSchema.deleteOne({ GuildID: guild.id, UserID: data.UserID });
      } else {
        await data.save();
      }

      return interaction.reply({
        content: `✅ Warning \`${warnID}\` rimosso con successo.`,
      });
    }

    // Gestione LIST
    if (sub === "list") {
      const targetUser = options.getUser("utente");

      const data = await warnSchema.findOne({
        GuildID: guild.id,
        UserID: targetUser.id,
      });

      if (!data || data.Warns.length === 0) {
        return interaction.reply({
          content: `${targetUser.tag} non ha alcun warning attivo.`,
          flags: [MessageFlags.Ephemeral],
        });
      }

      const embed = new EmbedBuilder()
        .setTitle(`Warning di ${targetUser.tag}`)
        .setColor(color.purple || "Blurple")
        .setDescription(
          data.Warns.map(
            (w, i) =>
              `**${i + 1}.** ID: \`${w.WarnID}\` | Mod: <@${w.ModeratorID}>\n> **Motivo:** ${w.Reason}\n> **Data:** <t:${Math.floor(w.Timestamp.getTime() / 1000)}:R>`
          ).join("\n\n")
        )
        .setFooter({ text: `Totale Warning: ${data.Warns.length}` });

      return interaction.reply({ embeds: [embed] });
    }

    // Gestione CLEAR
    if (sub === "clear") {
      const targetUser = options.getUser("utente");

      const data = await warnSchema.findOne({
        GuildID: guild.id,
        UserID: targetUser.id,
      });

      if (!data) {
        return interaction.reply({
          content: `${targetUser.tag} non ha alcun warning da rimuovere.`,
          flags: [MessageFlags.Ephemeral],
        });
      }

      await warnSchema.deleteOne({ GuildID: guild.id, UserID: targetUser.id });

      return interaction.reply({
        content: `✅ Tutti i warning di ${targetUser.tag} sono stati rimossi.`,
      });
    }
  },
};
