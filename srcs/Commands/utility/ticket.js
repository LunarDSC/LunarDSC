const {
  SlashCommandBuilder,
  EmbedBuilder,
  ChannelType,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionFlagsBits,
  MessageFlags,
} = require("discord.js");
const tkSetup = require("../../../database/tkSchemaSetup");
const tkSchema = require("../../../database/tkSchema");
const color = require("../../../config/config");
const { QuickDB } = require("quick.db");

const db = new QuickDB();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ticket")
    .setDescription("Sistema completo di gestione ticket")
    .setDMPermission(false)
    // Sottocomando: SETUP
    .addSubcommand((sub) =>
      sub
        .setName("setup")
        .setDescription("Configura il sistema ticket per il server")
        .addChannelOption((o) =>
          o
            .setName("canale")
            .setDescription("Canale dove verrà inviato il messaggio per i ticket")
            .setRequired(true)
            .addChannelTypes(ChannelType.GuildText)
        )
        .addRoleOption((o) =>
          o
            .setName("staff")
            .setDescription("Ruolo che potrà vedere i ticket")
            .setRequired(true)
        )
        .addStringOption((o) =>
          o
            .setName("tipo")
            .setDescription("Modalità di apertura ticket")
            .addChoices(
              { name: "Modal", value: "modal" },
              { name: "Button", value: "button" }
            )
            .setRequired(true)
        )
    )
    // Sottocomando: ADD
    .addSubcommand((sub) =>
      sub
        .setName("add")
        .setDescription("Aggiunge un membro al ticket attuale")
        .addUserOption((o) =>
          o
            .setName("utente")
            .setDescription("L'utente da aggiungere")
            .setRequired(true)
        )
    )
    // Sottocomando: REMOVE
    .addSubcommand((sub) =>
      sub
        .setName("remove")
        .setDescription("Rimuove un membro dal ticket attuale")
        .addUserOption((o) =>
          o
            .setName("utente")
            .setDescription("L'utente da rimuovere")
            .setRequired(true)
        )
    )
    // Sottocomando: ADVANCED
    .addSubcommand((sub) =>
      sub
        .setName("advanced")
        .setDescription("Configura opzioni avanzate per i ticket")
        .addStringOption((o) =>
          o
            .setName("opzione")
            .setDescription("Scegli cosa configurare")
            .addChoices(
              { name: "Logs", value: "logs" },
              { name: "Max Tickets", value: "max" },
              { name: "Reset", value: "reset" },
              { name: "Status", value: "status" }
            )
            .setRequired(true)
        )
        .addChannelOption((o) =>
          o
            .setName("canale_log")
            .setDescription("Canale per i log (solo per Logs)")
            .addChannelTypes(ChannelType.GuildText)
        )
        .addIntegerOption((o) =>
          o
            .setName("limite")
            .setDescription("Massimo ticket per utente (solo per Max Tickets)")
            .setMinValue(1)
            .setMaxValue(10)
        )
    )
    // Sottocomando: RATE
    .addSubcommand((sub) =>
      sub
        .setName("rate")
        .setDescription("Valuta il supporto ricevuto nel ticket (1-5)")
        .addIntegerOption((o) =>
          o
            .setName("voto")
            .setDescription("Voto da 1 a 5")
            .setRequired(true)
            .setMinValue(1)
            .setMaxValue(5)
        )
    ),

  async execute(interaction) {
    const { options, guild, channel, member, user } = interaction;
    const sub = options.getSubcommand();

    // --- SETUP ---
    if (sub === "setup") {
      if (!member.permissions.has(PermissionFlagsBits.Administrator)) {
        return interaction.reply({
          content: "❌ Solo gli amministratori possono usare questo comando.",
          flags: [MessageFlags.Ephemeral],
        });
      }

      const staff = options.getRole("staff");
      const tkchannel = options.getChannel("canale");
      const tktype = options.getString("tipo");

      await interaction.deferReply({ flags: [MessageFlags.Ephemeral] });

      const buttonCreateEmbed = new EmbedBuilder()
        .setTitle("Sistema Ticket")
        .setDescription("Clicca il bottone qui sotto per aprire un ticket.")
        .setColor(color.green || "Green")
        .setFooter({ text: "Supporto Ticket" })
        .setTimestamp();

      const ticketSetupEmbed = new EmbedBuilder()
        .setTitle("Configurazione Ticket Completata")
        .setColor(color.darkgreen || "DarkGreen")
        .setDescription("Il sistema ticket è stato configurato con successo:")
        .addFields(
          { name: "Canale", value: `${tkchannel}`, inline: true },
          { name: "Staff", value: `${staff}`, inline: true },
          { name: "Tipo", value: `${tktype}`, inline: true }
        )
        .setTimestamp();

      const openButton = new ActionRowBuilder().addComponents([
        new ButtonBuilder()
          .setCustomId("TicketBtn")
          .setLabel("Apri un ticket")
          .setStyle(ButtonStyle.Secondary),
      ]);

      let setupTk = await tkSetup.findOne({ ticketChannelID: tkchannel.id });

      if (setupTk) {
        return await interaction.editReply({
          content: "Questo canale è già configurato per i ticket.",
        });
      }

      await tkSetup.create({
        guildID: guild.id,
        ticketChannelID: tkchannel.id,
        staffRoleID: staff.id,
        ticketType: tktype,
      });

      if (tktype === "button") {
        await tkchannel.send({
          embeds: [buttonCreateEmbed],
          components: [openButton],
        });
      }

      return await interaction.editReply({ embeds: [ticketSetupEmbed] });
    }

    // --- ADD MEMBER ---
    if (sub === "add") {
      if (!member.permissions.has(PermissionFlagsBits.ManageThreads)) {
        return interaction.reply({
          content: "❌ Non hai i permessi per gestire i ticket.",
          flags: [MessageFlags.Ephemeral],
        });
      }

      const targetUser = options.getUser("utente");
      await interaction.deferReply();

      const ticket = await tkSchema.findOne({
        guildID: guild.id,
        ticketChannelID: channel.id,
        closed: false,
      });

      if (!ticket) {
        return await interaction.editReply({
          content: "Questo canale non è un ticket attivo.",
        });
      }

      try {
        await channel.members.add(targetUser.id);
        if (!ticket.membersAdded.includes(targetUser.id)) {
          ticket.membersAdded.push(targetUser.id);
          await ticket.save();
        }
        return await interaction.editReply({
          content: `✅ ${targetUser} è stato aggiunto al ticket.`,
        });
      } catch (error) {
        return await interaction.editReply({
          content: "❌ Impossibile aggiungere l'utente. Verifica i permessi.",
        });
      }
    }

    // --- REMOVE MEMBER ---
    if (sub === "remove") {
      if (!member.permissions.has(PermissionFlagsBits.ManageThreads)) {
        return interaction.reply({
          content: "❌ Non hai i permessi per gestire i ticket.",
          flags: [MessageFlags.Ephemeral],
        });
      }

      const targetUser = options.getUser("utente");
      await interaction.deferReply();

      const ticket = await tkSchema.findOne({
        guildID: guild.id,
        ticketChannelID: channel.id,
        closed: false,
      });

      if (!ticket) {
        return await interaction.editReply({
          content: "Questo canale non è un ticket attivo.",
        });
      }

      try {
        await channel.members.remove(targetUser.id);
        ticket.membersAdded = ticket.membersAdded.filter(
          (id) => id !== targetUser.id
        );
        await ticket.save();
        return await interaction.editReply({
          content: `✅ ${targetUser} è stato rimosso dal ticket.`,
        });
      } catch (error) {
        return await interaction.editReply({
          content: "❌ Impossibile rimuovere l'utente. Verifica i permessi.",
        });
      }
    }

    // --- ADVANCED ---
    if (sub === "advanced") {
      if (!member.permissions.has(PermissionFlagsBits.Administrator)) {
        return interaction.reply({
          content: "❌ Solo gli amministratori possono configurare le opzioni avanzate.",
          flags: [MessageFlags.Ephemeral],
        });
      }

      const opzione = options.getString("opzione");
      const logsKey = `ticket_adv_logs_${guild.id}`;
      const maxKey = `ticket_adv_max_${guild.id}`;

      if (opzione === "logs") {
        const logChannel = options.getChannel("canale_log");
        if (!logChannel) {
          return interaction.reply({
            content: "Specifica un canale per i log.",
            flags: [MessageFlags.Ephemeral],
          });
        }
        await db.set(logsKey, logChannel.id);
        return interaction.reply({
          content: `✅ Canale log impostato in ${logChannel}.`,
          flags: [MessageFlags.Ephemeral],
        });
      }

      if (opzione === "max") {
        const limite = options.getInteger("limite");
        if (!limite) {
          return interaction.reply({
            content: "Specifica un limite numerico.",
            flags: [MessageFlags.Ephemeral],
          });
        }
        await db.set(maxKey, limite);
        return interaction.reply({
          content: `✅ Limite massimo ticket per utente impostato a **${limite}**.`,
          flags: [MessageFlags.Ephemeral],
        });
      }

      if (opzione === "reset") {
        await db.delete(logsKey);
        await db.delete(maxKey);
        return interaction.reply({
          content: "🧹 Impostazioni avanzate resettate.",
          flags: [MessageFlags.Ephemeral],
        });
      }

      if (opzione === "status") {
        const logsId = await db.get(logsKey);
        const max = await db.get(maxKey);
        const logsCh = logsId ? `<#${logsId}>` : "Non configurato";

        const statusEmbed = new EmbedBuilder()
          .setTitle("Stato Ticket Avanzati")
          .addFields(
            { name: "Canale Log", value: logsCh, inline: true },
            {
              name: "Max Ticket/Utente",
              value: max ? `${max}` : "Nessun limite",
              inline: true,
            }
          )
          .setColor("Blurple")
          .setTimestamp();

        return interaction.reply({
          embeds: [statusEmbed],
          flags: [MessageFlags.Ephemeral],
        });
      }
    }

    // --- RATE ---
    if (sub === "rate") {
      const voto = options.getInteger("voto");
      const ticket = await tkSchema.findOne({
        guildID: guild.id,
        ticketChannelID: channel.id,
      });

      if (!ticket) {
        return interaction.reply({
          content: "Questo canale non è un ticket.",
          flags: [MessageFlags.Ephemeral],
        });
      }

      const isOwner = ticket.ticketMemberID === user.id;
      const isStaff = member.permissions.has(PermissionFlagsBits.ManageThreads);

      if (!isOwner && !isStaff) {
        return interaction.reply({
          content: "Solo il creatore del ticket o lo staff possono valutare.",
          flags: [MessageFlags.Ephemeral],
        });
      }

      ticket.rating = voto;
      await ticket.save().catch(() => {});

      const logsId = await db.get(`ticket_adv_logs_${guild.id}`);
      const logsCh = logsId ? guild.channels.cache.get(logsId) : null;

      if (logsCh) {
        const logEmbed = new EmbedBuilder()
          .setTitle("⭐ | Ticket Valutato")
          .setColor("Gold")
          .addFields(
            { name: "Ticket", value: `${channel}`, inline: true },
            { name: "Voto", value: `${voto}/5`, inline: true },
            { name: "Da", value: `${user.tag}`, inline: true }
          )
          .setTimestamp();
        await logsCh.send({ embeds: [logEmbed] }).catch(() => {});
      }

      return interaction.reply({
        content: `✅ Valutazione **${voto}/5** registrata con successo.`,
        flags: [MessageFlags.Ephemeral],
      });
    }
  },
};
