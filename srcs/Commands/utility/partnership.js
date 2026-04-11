const {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
  ChannelType,
  MessageFlags,
} = require("discord.js");
const partnershipSchema = require("../../../database/partnershipSchema");
const color = require("../../../config/config");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("partnership")
    .setDescription("Sistema di gestione delle partnership")
    .setDMPermission(false)
    // Sottocomando: SETUP
    .addSubcommand((sub) =>
      sub
        .setName("setup")
        .setDescription("Configura il sistema di partnership")
        .addChannelOption((opt) =>
          opt
            .setName("canale")
            .setDescription("Il canale dove verranno loggate le partnership")
            .setRequired(true)
            .addChannelTypes(ChannelType.GuildText)
        )
        .addRoleOption((opt) =>
          opt
            .setName("ruolo_manager")
            .setDescription("Il ruolo che può gestire le partnership")
            .setRequired(true)
        )
    )
    // Sottocomando: ADD
    .addSubcommand((sub) =>
      sub
        .setName("add")
        .setDescription("Aggiunge una nuova partnership")
        .addStringOption((opt) =>
          opt
            .setName("nome_partner")
            .setDescription("Il nome del server partner")
            .setRequired(true)
        )
        .addStringOption((opt) =>
          opt
            .setName("link_invito")
            .setDescription("Il link d'invito del server partner")
            .setRequired(true)
        )
        .addStringOption((opt) =>
          opt
            .setName("descrizione")
            .setDescription("Una breve descrizione della partnership")
            .setRequired(false)
        )
    )
    // Sottocomando: LIST
    .addSubcommand((sub) =>
      sub
        .setName("list")
        .setDescription("Mostra le ultime partnership effettuate")
    )
    // Sottocomando: LEADERBOARD
    .addSubcommand((sub) =>
      sub
        .setName("leaderboard")
        .setDescription("Mostra i manager con più partnership")
    )
    // Sottocomando: STATUS
    .addSubcommand((sub) =>
      sub
        .setName("status")
        .setDescription("Mostra le statistiche globali delle partnership")
    ),

  async execute(interaction) {
    const { options, guild, member, user } = interaction;
    const sub = options.getSubcommand();

    let data = await partnershipSchema.findOne({ GuildID: guild.id });

    // Gestione SETUP
    if (sub === "setup") {
      if (!member.permissions.has(PermissionFlagsBits.Administrator)) {
        return interaction.reply({
          content: "❌ Solo gli amministratori possono configurare il sistema.",
          flags: [MessageFlags.Ephemeral],
        });
      }

      const channel = options.getChannel("canale");
      const role = options.getRole("ruolo_manager");

      if (!data) {
        data = new partnershipSchema({
          GuildID: guild.id,
          LogChannelID: channel.id,
          ManagerRoleID: role.id,
        });
      } else {
        data.LogChannelID = channel.id;
        data.ManagerRoleID = role.id;
      }

      await data.save();

      const setupEmbed = new EmbedBuilder()
        .setTitle("✅ Sistema Partnership Configurato")
        .setColor(color.green || "Green")
        .addFields(
          { name: "Canale Log", value: `${channel}`, inline: true },
          { name: "Ruolo Manager", value: `${role}`, inline: true }
        )
        .setTimestamp();

      return interaction.reply({ embeds: [setupEmbed] });
    }

    // Verifica se il sistema è configurato per gli altri comandi
    if (!data || !data.LogChannelID) {
      return interaction.reply({
        content: "❌ Il sistema di partnership non è ancora stato configurato. Usa `/partnership setup`.",
        flags: [MessageFlags.Ephemeral],
      });
    }

    // Gestione ADD
    if (sub === "add") {
      const hasRole = member.roles.cache.has(data.ManagerRoleID);
      const isAdmin = member.permissions.has(PermissionFlagsBits.Administrator);

      if (!hasRole && !isAdmin) {
        return interaction.reply({
          content: `❌ Solo gli utenti con il ruolo <@&${data.ManagerRoleID}> possono aggiungere partnership.`,
          flags: [MessageFlags.Ephemeral],
        });
      }

      const partnerName = options.getString("nome_partner");
      const inviteLink = options.getString("link_invito");
      const description = options.getString("descrizione") || "Nessuna descrizione.";

      data.Partnerships.push({
        PartnerName: partnerName,
        InviteLink: inviteLink,
        ManagerID: user.id,
        Description: description,
        Timestamp: new Date(),
      });
      data.TotalPartnerships += 1;

      await data.save();

      const logChannel = guild.channels.cache.get(data.LogChannelID);
      const partnerEmbed = new EmbedBuilder()
        .setTitle("🤝 Nuova Partnership Effettuata")
        .setColor(color.purple || "Blurple")
        .setThumbnail(guild.iconURL())
        .addFields(
          { name: "Partner", value: `**${partnerName}**`, inline: true },
          { name: "Manager", value: `${user}`, inline: true },
          { name: "Link Invito", value: `[Clicca qui](${inviteLink})`, inline: true },
          { name: "Descrizione", value: description }
        )
        .setFooter({ text: `Partnership Totali: ${data.TotalPartnerships}` })
        .setTimestamp();

      if (logChannel) {
        await logChannel.send({ embeds: [partnerEmbed] });
      }

      return interaction.reply({
        content: `✅ Partnership con **${partnerName}** registrata con successo!`,
        embeds: [partnerEmbed],
      });
    }

    // Gestione LIST
    if (sub === "list") {
      if (data.Partnerships.length === 0) {
        return interaction.reply({
          content: "❌ Non ci sono ancora partnership registrate.",
          flags: [MessageFlags.Ephemeral],
        });
      }

      const latest = data.Partnerships.slice(-10).reverse();
      const listEmbed = new EmbedBuilder()
        .setTitle("🤝 Ultime Partnership")
        .setColor(color.blue || "Blue")
        .setDescription(
          latest
            .map(
              (p, i) =>
                `**${i + 1}.** [${p.PartnerName}](${p.InviteLink}) - Manager: <@${p.ManagerID}>`
            )
            .join("\n")
        )
        .setFooter({ text: `Mostrando le ultime ${latest.length} di ${data.TotalPartnerships}` });

      return interaction.reply({ embeds: [listEmbed] });
    }

    // Gestione LEADERBOARD
    if (sub === "leaderboard") {
      if (data.Partnerships.length === 0) {
        return interaction.reply({
          content: "❌ Nessuna partnership registrata per la classifica.",
          flags: [MessageFlags.Ephemeral],
        });
      }

      const counts = {};
      data.Partnerships.forEach((p) => {
        counts[p.ManagerID] = (counts[p.ManagerID] || 0) + 1;
      });

      const sorted = Object.entries(counts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 10);

      const lbEmbed = new EmbedBuilder()
        .setTitle("🏆 Leaderboard Partnership Manager")
        .setColor("Gold")
        .setDescription(
          sorted
            .map(
              ([id, count], i) =>
                `**${i + 1}.** <@${id}> - **${count}** partnership`
            )
            .join("\n") || "Nessun dato disponibile."
        );

      return interaction.reply({ embeds: [lbEmbed] });
    }

    // Gestione STATUS
    if (sub === "status") {
      const statusEmbed = new EmbedBuilder()
        .setTitle("📊 Statistiche Partnership")
        .setColor("Random")
        .addFields(
          { name: "Totali", value: `**${data.TotalPartnerships}**`, inline: true },
          { name: "Configurazione", value: `Canale: <#${data.LogChannelID}>\nRuolo: <@&${data.ManagerRoleID}>`, inline: true }
        )
        .setTimestamp();

      return interaction.reply({ embeds: [statusEmbed] });
    }
  },
};
