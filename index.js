require("dotenv").config();
const {
  Client,
  GatewayIntentBits,
  Partials,
  Collection,
  EmbedBuilder,
  Events,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  PermissionsBitField,
} = require("discord.js");

// --- CONTROLLO VARIABILI D'AMBIENTE ---
const requiredEnv = ["DISCORD_TOKEN", "MONGODB_URI"];
const missingEnv = requiredEnv.filter(env => !process.env[env]);

if (missingEnv.length > 0) {
  console.error("[\x1b[31mCRITICAL\x1b[0m] Mancano le seguenti variabili nel file .env:");
  missingEnv.forEach(env => console.error(` - ${env}`));
  console.error("\nAssicurati che il file .env esista sul server e contenga queste chiavi.");
  process.exit(1);
}

const mongoose = require("mongoose");
const fs = require("fs");
const { QuickDB } = require("quick.db");
const db = new QuickDB();
const log = require("discord-logs");
const color = require("./config/config");
const image = require("./config/config");
const tkSchema = require("./database/tkSchema");
const tkSetup = require("./database/tkSchemaSetup");
const afkschema = require("./database/afk");
const react = require("./database/react");

// Inizializzazione Client
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.GuildVoiceStates,
  ],
  partials: [Partials.Message, Partials.Channel, Partials.Reaction, Partials.User],
});

// --- GESTIONE ERRORI GLOBALI (PREVIENE CRASH) ---
process.on("unhandledRejection", (reason, promise) => {
  if (reason?.code === 10062 || reason?.code === 40060) return; // Ignora Unknown Interaction e Already Acknowledged
  console.error("[\x1b[31mUNHANDLED REJECTION\x1b[0m]", reason);
});

process.on("uncaughtException", (err, origin) => {
  console.error("[\x1b[31mUNCAUGHT EXCEPTION\x1b[0m]", err);
});

client.on("error", (err) => {
  if (err?.code === 10062 || err?.code === 40060) return;
  console.error("[\x1b[31mCLIENT ERROR\x1b[0m]", err);
});

// Collezioni e Mappe
client.commands = new Collection();
client.commandArry = [];
client.prefix = new Map();
client.snipes = new Map();

// Caricamento Funzioni (Handlers)
const funtionFolders = fs.readdirSync("./src/functions");
for (const folder of funtionFolders) {
  const functionFiles = fs
    .readdirSync(`./src/functions/${folder}`)
    .filter((file) => file.endsWith(".js"));
  for (const file of functionFiles)
    require(`./src/functions/${folder}/${file}`)(client);
}

// Inizializzazione Sistemi Esterni
log(client);
client.HandlerCommand();
client.HandlerEvent();

// Connessione Database
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log("✅ Connesso al database MongoDB"))
  .catch((err) => {
    console.error("❌ Errore critico connessione MongoDB:");
    console.error(err.message);
    process.exit(1);
  });

mongoose.connection.on("disconnected", () => console.log("⚠️ Disconnesso dal database MongoDB"));

// --- GESTIONE SNIPE ---
client.on(Events.MessageDelete, (message) => {
  client.snipes.set(message.channel.id, {
    content: message.content,
    author: message.author,
    image: message.attachments.first() ? message.attachments.first().proxyURL : null,
  });
});

// --- GESTIONE INTERAZIONI (BUTTONS, MODALS, MENUS) ---
client.on(Events.InteractionCreate, async (interaction) => {
  try {
    // 1. String Select Menus
    if (interaction.isStringSelectMenu()) {
      if (interaction.customId === "m") {
        const choices = interaction.values.join(", ");
        return interaction.reply({ content: choices });
      }

      if (interaction.customId === "help-menu") {
        try {
          const category = interaction.values[0];
          const allCommands = [...client.commands.values()];
          const categoryCommands = allCommands.filter(
            (cmd) => (cmd.folder || "Altro").toLowerCase() === category.toLowerCase()
          );
          const color = require("./config/config");

          const embed = new EmbedBuilder()
            .setTitle(`📖 Categoria: ${category.charAt(0).toUpperCase() + category.slice(1)}`)
            .setColor(color.blue || "Blue")
            .setDescription(
              categoryCommands.length > 0
                ? categoryCommands.map((cmd) => `**/${cmd.data.name}** - ${cmd.data.description}`).join("\n")
                : "Nessun comando in questa categoria."
            )
            .setTimestamp()
            .setFooter({
              text: `LunarDSC Help System`,
              iconURL: client.user.displayAvatarURL(),
            });

          // Gestione sicura dell'aggiornamento dell'interazione
          if (!interaction.deferred && !interaction.replied) {
            await interaction.update({ embeds: [embed] }).catch(() => {});
          } else {
            await interaction.editReply({ embeds: [embed] }).catch(() => {});
          }
        } catch (err) {
          if (err.code !== 10062 && err.code !== 40060) {
            console.error("Errore Help Menu Interaction:", err);
          }
        }
      }
    }

    // 2. Modals Submit
    if (interaction.isModalSubmit()) {
      // Candidature
      if (interaction.customId === "cd") {
        const f = interaction.fields.getTextInputValue("p");
        const d = interaction.fields.getTextInputValue("p2");
        const e = interaction.fields.getTextInputValue("n");

        const embed = new EmbedBuilder()
          .setTitle("Nuova candidatura")
          .setDescription(`Candidato: <@${f}>\nEtà: **${d}**\nNazionalità: **${e}**`)
          .setColor(color.random)
          .setThumbnail(image.logo)
          .setTimestamp();

        return interaction.reply({
          content: `**__SI PREGA DI ASPETTARE UNO STAFF CHE PRENDA LA VOSTRA RICHIESTA__**`,
          embeds: [embed],
        });
      }

      // Segnalazioni/Avvisi
      if (interaction.customId === "av") {
        const memberId = interaction.fields.getTextInputValue("user");
        const msg = interaction.fields.getTextInputValue("message");
        const number = interaction.fields.getTextInputValue("number");

        const embed = new EmbedBuilder()
          .setTitle("Segnalazioni")
          .setColor(color.red)
          .setDescription(`Se vuoi fare ricorso ti basta aprire il ticket.`)
          .addFields(
            { name: "Motivo", value: msg },
            { name: "Avvisi", value: `**${number}/5**` }
          )
          .setTimestamp();

        return interaction.reply({ content: `<@${memberId}>`, embeds: [embed] });
      }

      // Creazione Ticket via Modal
      if (interaction.customId === "ticketMdl") {
        const { channel, guild, member } = interaction;
        const subject = interaction.fields.getTextInputValue("ticketSubject");
        const description = interaction.fields.getTextInputValue("ticketDesc");

        await interaction.deferReply({ ephemeral: true });

        // Controllo Max Tickets
        const maxTickets = await db.get(`ticket_adv_max_${guild.id}`);
        if (maxTickets > 0) {
          const openCount = await tkSchema.countDocuments({ guildID: guild.id, ticketMemberID: member.id, closed: false });
          if (openCount >= maxTickets) return interaction.editReply({ content: `Hai già raggiunto il limite di **${maxTickets}** ticket aperti.` });
        }

        // Controllo Ticket Esistente
        const existingTicket = await tkSchema.findOne({ guildID: guild.id, ticketMemberID: member.id, parentTicketChannelID: channel.id, closed: false });
        if (existingTicket) return interaction.editReply({ content: "Hai già un ticket aperto in questa categoria." });

        const ticketSetup = await tkSetup.findOne({ guildID: guild.id, ticketChannelID: channel.id });
        const staffRole = guild.roles.cache.get(ticketSetup?.staffRoleID);
        
        const thread = await channel.threads.create({
          name: `${member.user.username}-ticket`,
          type: ChannelType.PrivateThread,
        });

        const ticketEmbed = new EmbedBuilder()
          .setColor("DarkGreen")
          .setTitle(`Support Ticket: ${subject}`)
          .setDescription(`**Descrizione:**\n${description}\n\nLo staff sarà presto con te.`)
          .setTimestamp();

        const ticketButtons = new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId("closeTicketBtn").setLabel("Chiudi Ticket").setStyle(ButtonStyle.Danger)
        );

        await thread.send({ content: `${staffRole ? staffRole : "@everyone"} - Ticket creato da ${member}`, embeds: [ticketEmbed], components: [ticketButtons] });

        await tkSchema.create({
          guildID: guild.id,
          ticketMemberID: member.id,
          parentTicketChannelID: channel.id,
          ticketChannelID: thread.id,
          closed: false,
          membersAdded: [],
        });

        // Log Apertura
        const logsId = await db.get(`ticket_adv_logs_${guild.id}`);
        const logsCh = logsId ? guild.channels.cache.get(logsId) : null;
        if (logsCh) {
          const logEmbed = new EmbedBuilder().setTitle("🟩 | Ticket aperto (Modal)").setColor("DarkGreen").addFields({ name: "Ticket", value: thread.name }, { name: "Utente", value: `${member}` }, { name: "Oggetto", value: subject }).setTimestamp();
          await logsCh.send({ embeds: [logEmbed] }).catch(() => {});
        }

        return interaction.editReply({ content: `Il tuo ticket è stato creato: ${thread}` });
      }
    }

    // 3. Buttons
    if (interaction.isButton()) {
      // Apertura Ticket (Bottone nel canale setup)
      if (interaction.customId === "TicketBtn") {
        const { channel, guild, member } = interaction;
        const ticketSetup = await tkSetup.findOne({ guildID: guild.id, ticketChannelID: channel.id });

        if (!ticketSetup) return interaction.reply({ content: "Sistema ticket non configurato.", ephemeral: true });

        // Se il tipo è modal, mostra il modal PRIMA del deferReply
        if (ticketSetup.ticketType === "modal") {
          const ticketModal = new ModalBuilder()
            .setTitle("Sistema Ticket")
            .setCustomId("ticketMdl")
            .setComponents(
              new ActionRowBuilder().setComponents(
                new TextInputBuilder()
                  .setLabel("Oggetto del ticket")
                  .setCustomId("ticketSubject")
                  .setPlaceholder("Inserisci l'oggetto...")
                  .setStyle(TextInputStyle.Short)
                  .setRequired(true)
              ),
              new ActionRowBuilder().setComponents(
                new TextInputBuilder()
                  .setLabel("Descrizione")
                  .setCustomId("ticketDesc")
                  .setPlaceholder("Spiega il tuo problema...")
                  .setStyle(TextInputStyle.Paragraph)
                  .setRequired(true)
              )
            );
          return interaction.showModal(ticketModal);
        }

        await interaction.deferReply({ ephemeral: true });

        // Controllo Max Tickets
        const maxTickets = await db.get(`ticket_adv_max_${guild.id}`);
        if (maxTickets > 0) {
          const openCount = await tkSchema.countDocuments({ guildID: guild.id, ticketMemberID: member.id, closed: false });
          if (openCount >= maxTickets) return interaction.editReply({ content: `Hai già raggiunto il limite di **${maxTickets}** ticket aperti.` });
        }

        // Controllo Ticket Esistente
        const existingTicket = await tkSchema.findOne({ guildID: guild.id, ticketMemberID: member.id, parentTicketChannelID: channel.id, closed: false });
        if (existingTicket) return interaction.editReply({ content: "Hai già un ticket aperto in questa categoria." });

        const staffRole = guild.roles.cache.get(ticketSetup.staffRoleID);
        const thread = await channel.threads.create({
          name: `${member.user.username}-ticket`,
          type: ChannelType.PrivateThread,
        });

        const ticketEmbed = new EmbedBuilder()
          .setColor("DarkGreen")
          .setTitle("Support Ticket")
          .setDescription("Lo staff sarà presto con te. Spiega il tuo problema in dettaglio.")
          .setTimestamp();

        const ticketButtons = new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId("closeTicketBtn").setLabel("Chiudi Ticket").setStyle(ButtonStyle.Danger)
        );

        await thread.send({ content: `${staffRole ? staffRole : "@everyone"} - Ticket creato da ${member}`, embeds: [ticketEmbed], components: [ticketButtons] });

        await tkSchema.create({
          guildID: guild.id,
          ticketMemberID: member.id,
          parentTicketChannelID: channel.id,
          ticketChannelID: thread.id,
          closed: false,
          membersAdded: [],
        });

        // Log Apertura
        const logsId = await db.get(`ticket_adv_logs_${guild.id}`);
        const logsCh = logsId ? guild.channels.cache.get(logsId) : null;
        if (logsCh) {
          const logEmbed = new EmbedBuilder().setTitle("🟩 | Ticket aperto").setColor("DarkGreen").addFields({ name: "Ticket", value: thread.name }, { name: "Utente", value: `${member}` }).setTimestamp();
          await logsCh.send({ embeds: [logEmbed] }).catch(() => {});
        }

        return interaction.editReply({ content: `Il tuo ticket è stato creato: ${thread}` });
      }

      // Richiesta Chiusura Ticket
      if (interaction.customId === "closeTicketBtn") {
        const { channel, guild, member } = interaction;
        const ticket = await tkSchema.findOne({ guildID: guild.id, ticketChannelID: channel.id, closed: false });

        const isOwner = ticket && ticket.ticketMemberID === member.id;
        const isStaff = member.permissions.has(PermissionsBitField.Flags.ManageThreads);

        if (!isOwner && !isStaff)
          return interaction.reply({ content: "Solo il proprietario del ticket o lo staff possono chiuderlo.", ephemeral: true });

        const confirmEmbed = new EmbedBuilder().setColor("DarkRed").setTitle("Chiusura Ticket").setDescription("Sei sicuro di voler chiudere questo ticket?");
        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId("confirmCloseBtn").setLabel("Conferma").setStyle(ButtonStyle.Danger),
          new ButtonBuilder().setCustomId("cancelCloseBtn").setLabel("Annulla").setStyle(ButtonStyle.Secondary)
        );

        return interaction.reply({ embeds: [confirmEmbed], components: [row], ephemeral: true });
      }

      // Annulla Chiusura
      if (interaction.customId === "cancelCloseBtn") return interaction.reply({ content: "Chiusura annullata.", ephemeral: true });

      // Conferma Chiusura
      if (interaction.customId === "confirmCloseBtn") {
        const { channel, guild, member } = interaction;
        const ticket = await tkSchema.findOne({ guildID: guild.id, ticketChannelID: channel.id, closed: false });

        const isOwner = ticket && ticket.ticketMemberID === member.id;
        const isStaff = member.permissions.has(PermissionsBitField.Flags.ManageThreads);

        if (!isOwner && !isStaff)
          return interaction.reply({ content: "Non hai i permessi per chiudere questo ticket.", ephemeral: true });

        await interaction.deferUpdate();

        if (!ticket) return;

        await tkSchema.updateOne({ _id: ticket._id }, { closed: true });
        
        const closingEmbed = new EmbedBuilder()
          .setColor("Red")
          .setTitle("Ticket Chiuso")
          .setDescription(`Questo ticket è stato chiuso da ${member.user.tag}.\nArchiviazione in corso...`)
          .setTimestamp();

        await channel.send({ embeds: [closingEmbed] });

        // Log Chiusura
        const logsId = await db.get(`ticket_adv_logs_${guild.id}`);
        const logsCh = logsId ? guild.channels.cache.get(logsId) : null;
        if (logsCh) {
          const logEmbed = new EmbedBuilder()
            .setTitle("🟥 | Ticket chiuso")
            .setColor("DarkRed")
            .addFields(
              { name: "Ticket", value: channel.name, inline: true },
              { name: "Utente", value: `<@${ticket.ticketMemberID}>`, inline: true },
              { name: "Chiuso da", value: `${interaction.user.tag}`, inline: true },
              { name: "Voto", value: ticket.rating ? `${ticket.rating}/5` : "—", inline: true }
            )
            .setTimestamp();
          await logsCh.send({ embeds: [logEmbed] }).catch(() => {});
        }

        // Archivia il thread dopo un breve delay per permettere l'invio dell'embed
        setTimeout(() => channel.setArchived(true).catch(() => {}), 5000);
      }
    }
  } catch (err) {
    if (err?.code === 10062 || err?.code === 40060) return;
    console.error("[\x1b[31mINTERACTION ERROR\x1b[0m]", err);
  }
});

// --- GESTIONE AFK ---
client.on(Events.MessageCreate, async (message) => {
  if (message.author.bot || !message.guild) return;

  // Rimuovi AFK se l'utente scrive
  const afkData = await afkschema.findOne({ Guild: message.guild.id, User: message.author.id });
  if (afkData) {
    await afkschema.deleteOne({ _id: afkData._id });
    return message.reply({ content: `Bentornato ${message.author}! Ho rimosso il tuo stato AFK.` }).then(m => setTimeout(() => m.delete(), 5000));
  }

  // Controlla se l'utente menzionato è AFK
  const mentioned = message.mentions.users.first();
  if (mentioned) {
    const data = await afkschema.findOne({ Guild: message.guild.id, User: mentioned.id });
    if (data) {
      return message.reply({ content: `**${mentioned.tag}** è AFK: ${data.Message || "Nessun motivo specificato"}` });
    }
  }
});

// --- REACTION ROLES ---
const handleReaction = async (reaction, user, add = true) => {
  if (user.bot || !reaction.message.guild) return;
  const emojiId = reaction.emoji.id ? `<${reaction.emoji.animated ? "a" : ""}:${reaction.emoji.name}:${reaction.emoji.id}>` : reaction.emoji.name;
  
  const data = await react.findOne({ Guild: reaction.message.guild.id, Message: reaction.message.id, Emoji: emojiId });
  if (!data) return;

  const member = await reaction.message.guild.members.fetch(user.id).catch(() => null);
  if (!member) return;

  try {
    if (add) await member.roles.add(data.Role);
    else await member.roles.remove(data.Role);
  } catch (err) {
    console.error("Errore Reaction Role:", err);
  }
};

client.on(Events.MessageReactionAdd, (r, u) => handleReaction(r, u, true));
client.on(Events.MessageReactionRemove, (r, u) => handleReaction(r, u, false));

// --- AUTOROLE ---
client.on(Events.GuildMemberAdd, async (member) => {
  const guildId = member.guild.id;
  const advEnabled = await db.get(`autorole_adv_enabled_${guildId}`);

  try {
    if (advEnabled) {
      const key = member.user.bot ? `autorole_adv_bot_roles_${guildId}` : `autorole_adv_member_roles_${guildId}`;
      const roles = (await db.get(key)) || [];
      if (roles.length) await member.roles.add(roles).catch(() => {});
    } else {
      const roleId = await db.get(`autorole_${guildId}`);
      if (roleId) await member.roles.add(roleId).catch(() => {});
    }
  } catch (err) {
    console.error("Errore AutoRole:", err);
  }
});

client.login(process.env.DISCORD_TOKEN).catch((err) => {
  console.error("❌ Errore critico login Discord:");
  console.error(err.message);
  process.exit(1);
});
