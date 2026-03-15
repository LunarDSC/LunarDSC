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
  PermissionsBitField
} = require("discord.js");



const mongoose = require("mongoose");
const mong = require('./config/bot')
const info = require("./config/config.json");
const { token} = require("./config/bot");
const fs = require("fs");
const { QuickDB } = require('quick.db')
const db = new QuickDB()
const log = require("discord-logs");
const color = require("./config/config");
const image = require("./config/config");
const path = require("path");
const tkSchema = require("./database/tkSchema");
const tkSetup = require("./database/tkSchemaSetup");
const channelss = require('./config/channel.json')


const client = new Client({
  intents: [Object.keys(GatewayIntentBits)],
  partials: [Object.keys(Partials)],
});


client.commands = new Collection();
client.commandArry = [];
client.prefix = new Map();
client.snipes = new Map();

const funtionFolders = fs.readdirSync("./src/functions");
for (const folder of funtionFolders) {
  const functionFiles = fs
    .readdirSync(`./src/functions/${folder}`)
    .filter((file) => file.endsWith(".js"));
  for (const file of functionFiles)
    require(`./src/functions/${folder}/${file}`)(client);
}



log(client);

client.HandlerCommand();
client.HandlerEvent();

mongoose.connect(mong.dev);

mongoose.connection.on("connected", () => {
  console.log("connesso al database");
});
mongoose.connection.on("disconnected", () => {
  console.log("si è disconesso dal database");
});
mongoose.connection.on("err", (err) => {
  console.log(`Si è verificato un error:\n${err}`);
});

client.on("messageDelete", function (message, channel) {
  client.snipes.set(message.channel.id, {
    content: message.content,
    author: message.author,
    image: message.attachments.first()
      ? message.attachments.first().proxyURL
      : null,
  });
});

client.login(token);


client.on(Events.InteractionCreate, async (interaction) =>{
  if (interaction.isStringSelectMenu() && interaction.customId === "m") {

    let choices = "";

    await interaction.values.forEach(async value => {
      choices += `${value}`
    })

    await interaction.reply({content: `${choices}`})
  }
})


client.on(Events.InteractionCreate, async (interaction) => {
  if (interaction.isButton() && interaction.customId === "patreon") {
    const embed = new EmbedBuilder()
    .setTitle("🛒 | **__Shop__**")
    .setColor(color.random)
    .setThumbnail(image.buy)
    .setDescription(
        "Se trovate difficoltà come funziona basta aprire un ticket"
      )
    .setFields(
      {
        name: "Creazione server discord",
        value: "- Creazione dei canali\n- Bot + Configurazione\n- Configurazione permessi canali e ruoli\n- Attivazione community + canale di verifica\n\n💵: __30__",
        inline: true
      },
      {
        name: "Modificazione server discord",
        value: "- Permessi dei ruoli e canali\n- Bot presenti\n\n💵: __25__",
        inline: true
      },
      {
        name: "Manutenzione server discord",
        value: "- Aggiornamento il server intero per la sicurezza\n\n💵: __120__",
        inline: true
      },
      {
        name: "Abbonamento",
        value: "- Mensile\n\n💵: __9.99__"
      },
      {
        name: "Maglietta/felpa",
        value: "- Qualiasi taglia e colore (maglietta)\n💵: __16.88__\n\n- Qualsiasi taglia e colore (felpa)\n💵: __25.90__"
      },
      {
        name: "WebSite",
        value: `${image.bot}`
      }
    )
    .setTimestamp()

    await interaction.reply({ embeds: [embed]})
  }
})

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isModalSubmit()) return;

  if (interaction.customId === "cd") {
    const f = interaction.fields.getTextInputValue("p");
    const d = interaction.fields.getTextInputValue("p2");
    const e = interaction.fields.getTextInputValue("n");

    const embed = new EmbedBuilder()
      .setTitle("Nuova candidatura")
      .setDescription(
        `Il sottoscritto/a: <@${f}> si è candidata per il provino.\nEtà: **${d}**\nNazionalità: **${e}**\n\nSi prega di aprire il ticket\n- <#${info.channel}>`
      )
      .setColor(color.random)
      .setThumbnail(image.logo)
      .setFooter({ text: interaction.guild.name })
      .setTimestamp()
      .addFields({
        name: "Support:",
        value: `||${info.email}||`,
      });
    await interaction.reply({
      content: `**__SI PREGA DI ASPETTARE UN STAFF CHE PRENDE AL VOSTRA RICHIESTA__**`,
      embeds: [embed],
      ephemeral: false,
    });
  }
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isModalSubmit()) return;

  if (interaction.customId === "av") {
    const member = interaction.fields.getTextInputValue("user");
    const msg = interaction.fields.getTextInputValue("message");
    const number = interaction.fields.getTextInputValue("number");

    const embed = new EmbedBuilder()
      .setTitle("Segnalazioni")
      .setColor(color.red)
      .setDescription(`Se vuoi fare ricorso ti basta aprire il ticket.`)
      .setFields(
        { name: "*__Motivo__*:", value: `${msg}` },
        { name: "*__Avvisi__*:", value: `**${number}/5**` }
      )
      .setFooter({ text: interaction.guild.name })
      .setTimestamp();

    await interaction.reply({ content: `<@${member}>`, embeds: [embed] });
  }
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isButton()) return

  if (interaction.customId === "cancelCloseBtn") {
    if (
      !interaction.member.permissions.has(
        PermissionsBitField.Flags.ManageThreads
      )
    )
      return await interaction.reply({
        content: "Non hai il permesso di chiudere il ticket",
        ephemeral: true,
      });

    try {
      
      return await interaction.reply({
        content: 'Cancelled closing ticket',
        ephemeral: true
      })
    } catch (error) {
      console.log(error)
    }
  }
})

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isButton()) return

  if (interaction.customId === 'confirmCloseBtn') {
    if (
      !interaction.member.permissions.has(
        PermissionsBitField.Flags.Administrator
      )
    )
      return await interaction.reply({
        content: "Non hai il permesso di chiudere il ticket",
        ephemeral: true,
      });

      try {
        const {guild, channel} = interaction

        const closingEmbed = new EmbedBuilder()
          .setColor(color.red)
          .setTitle('Closing Ticket')
          .setDescription('Closing ticket...')

        await channel.send({ embeds: [closingEmbed]})

        await interaction.deferReply();

        const closed = new EmbedBuilder()
          .setColor(color.red)
          .setTitle('Ticket closed')
          .setDescription('This ticket has been closed.')

        const setupTicket = await tkSetup.findOne({
          guildID: guild.id,
          ticketChannelID: channel.parentId
        })

        const ticket = await tkSchema.findOne({
          guildID: guild.id,
          ticketChannelID: channel.id,
          closed: false
        })
      
        const staffRole = guild.roles.cache.get(setupTicket.staffRoleID);
        const hasRole = staffRole.members.has(ticket.ticketMemberID)

        if (!hasRole) {
          ticket.membersAdded.map(async (member) => {
            await channel.members.remove(member)
          })
          await channel.members.remove(ticket.ticketMemberID)
        }

        await tkSchema.findOneAndUpdate({
          guildID: guild.id,
          ticketChannelID: channel.id,
          closed: false
        }, {
          closed: true
        })

        await channel.setArchived(true)

        const logsId = await db.get(`ticket_adv_logs_${guild.id}`);
        const logsCh = logsId ? guild.channels.cache.get(logsId) : null;
        if (logsCh && ticket) {
          const logEmbed = new EmbedBuilder()
            .setTitle("🟥 | Ticket chiuso")
            .setColor("DarkRed")
            .addFields(
              { name: "Ticket", value: channel.name, inline: true },
              { name: "Utente", value: `<@${ticket.ticketMemberID}>`, inline: true },
              { name: "Chiuso da", value: `${interaction.user}`, inline: true },
              {
                name: "Valutazione",
                value: ticket.rating ? `${ticket.rating}/5` : "—",
                inline: true,
              }
            )
            .setTimestamp();
          await logsCh.send({ embeds: [logEmbed] }).catch(() => {});
        }

        return await interaction.editReply({
          embeds: [closed]
        })
      } catch (error) {
        console.log(error)
      }
  }
})

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isButton()) return;

  if (interaction.customId === "closeTicketBtn") {
    if (
      !interaction.member.permissions.has(
        PermissionsBitField.Flags.ManageThreads
      )
    )
      return await interaction.reply({
        content: "Non hai il permesso di chiudere il ticket",
        ephemeral: true,
      });

    try {
      await interaction.deferReply();

      const confirmClose = new EmbedBuilder()
        .setColor("DarkRed")
        .setTitle('Close Title')
        .setDescription('Are you sure you want to close this ticket?')

      const confirmBtn = new ActionRowBuilder().setComponents([
        new ButtonBuilder()
          .setCustomId('confirmCloseBtn')
          .setLabel('Confirm')
          .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
          .setCustomId('cancelCloseBtn')
          .setLabel('Cancel')
          .setStyle(ButtonStyle.Success)
      ])

      return interaction.editReply({
        embeds: [confirmClose],
        components: [confirmBtn],
        ephemeral: true
      })
    } catch (error) {
      console.log(error);
    }
  }
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isButton()) return;

  if (interaction.customId === "TicketBtn") {
    try {
      const { channel, guild, member } = interaction;

      const ticketSetup = await tkSetup.findOne({
        guildID: guild.id,
        ticketChannelID: channel.id,
      });

      if (!ticketSetup) {
        return await interaction.editReply({
          content:
            "The ticket system has not been setup yet. Please contact an Administrator to set it up.",
        });
      }

      if (ticketSetup.ticketType === "modal") {
        const ticketModal = new ModalBuilder()
          .setTitle("Ticket System")
          .setCustomId("ticketMdl")
          .setComponents(
            new ActionRowBuilder().setComponents(
              new TextInputBuilder()
                .setLabel("Ticket subject")
                .setCustomId("ticketSubject")
                .setPlaceholder("Enter a subject for your ticket")
                .setStyle(TextInputStyle.Short)
            ),
            new ActionRowBuilder().setComponents(
              new TextInputBuilder()
                .setLabel("Ticket description")
                .setCustomId("ticketDesc")
                .setPlaceholder("Enter a description for your ticket")
                .setStyle(TextInputStyle.Long)
            )
          );

        return interaction.showModal(ticketModal);
      } else {
        await interaction.deferReply({ ephemeral: true });

        const ticketChannel = guild.channels.cache.find(
          (ch) => ch.id === ticketSetup.ticketChannelID
        );
        const staffRole = guild.roles.cache.get(ticketSetup.staffRoleID);
        const username = member.user.username;

        const ticketEmbed = new EmbedBuilder()
          .setColor("DarkGreen")
          .setAuthor({
            name: username,
            iconURL: member.user.displayAvatarURL(),
          })
          .setTitle("Support Ticket")
          .setDescription(
            "Staff will be with you shortly. \nplease explain your issue in as much detail as possible."
          )
          .setFooter({
            text: `${guild.name} - Ticket`,
            iconURL: guild.iconURL(),
          })
          .setTimestamp();

        const ticketButtons = new ActionRowBuilder().setComponents([
          new ButtonBuilder()
            .setCustomId("closeTicketBtn")
            .setLabel("Close Ticket")
            .setStyle(ButtonStyle.Danger)
        ]);

        const maxTickets = await db.get(`ticket_adv_max_${guild.id}`);
        if (maxTickets && maxTickets > 0) {
          const openCount = await tkSchema.countDocuments({
            guildID: guild.id,
            ticketMemberID: member.id,
            closed: false,
          });
          if (openCount >= maxTickets) {
            return await interaction.editReply({
              content: `Hai già **${openCount}** ticket aperti. Limite: **${maxTickets}**.`,
            });
          }
        }

        let ticket = await tkSchema.findOne({
          guildID: guild.id,
          ticketMemberID: member.id,
          parentTicketChannelID: channel.id,
          closed: false,
        });

        if (ticket) {
          return await interaction.editReply({
            content: "You already have an open ticket",
          });
        }

        const thread = await ticketChannel.threads.create({
          name: `${username}'s ticket`,
          type: ChannelType.PrivateThread,
        });

        await thread.send({
          content: `${staffRole} - Ticket create by ${member}`,
          embeds: [ticketEmbed],
          components: [ticketButtons],
        });

        if (!ticket) {
          ticket = await tkSchema.create({
            guildID: guild.id,
            ticketMemberID: member.id,
            parentTicketChannelID: channel.id,
            ticketChannelID: thread.id,
            closed: false,
            membersAdded: [],
          });

          await ticket.save().catch((err) => console.log(err));
        }

        const logsId = await db.get(`ticket_adv_logs_${guild.id}`);
        const logsCh = logsId ? guild.channels.cache.get(logsId) : null;
        if (logsCh) {
          const logEmbed = new EmbedBuilder()
            .setTitle("🟩 | Ticket aperto")
            .setColor("DarkGreen")
            .addFields(
              { name: "Ticket", value: `${thread.name}`, inline: true },
              { name: "Utente", value: `${member}`, inline: true }
            )
            .setTimestamp();
          await logsCh.send({ embeds: [logEmbed] }).catch(() => {});
        }

        return await interaction.editReply({
          content: `Your ticket has been created in ${thread}`,
        });
      }
    } catch (error) {
      console.log(error);
    }
  }
});

const afkschema = require("./database/afk");

client.on(Events.MessageCreate, async (message) => {
  if (message.author.bot) return;
  const check = await afkschema.findOne({
    Guild: message.guild.id,
    User: message.author.id,
  });

  if (check) {
    await afkschema.deleteMany({
      Guild: message.guild.id,
      User: message.author.id,
    });
    const m1 = await message.reply({
      content: `Bentornato, ${message.author}! Ho rimosso il tuo AFK!`,
    });
  } else {
    const members = message.mentions.users.first();
    if (!members) return;

    const Data = await afkschema.findOne({
      Guild: message.guild.id,
      User: members.id,
    });
    if (!Data) return;

    const member = message.guild.members.cache.get(members.id);
    const msg = Data.Message || "Sono in afk!";
    if (message.content.includes(members)) {
      const m = await message.reply({
        content: `${member.user.tag} è attualmente AFK - Motivo: **${msg}**`,
      });
    }
  }
});

const react = require("./database/react");

client.on(Events.MessageReactionAdd, async (reaction, user) => {
  if (!reaction.message.guildId) return;
  if (user.bot) return;

  let ID = `<a:${reaction.emoji.name}:${reaction.emoji.id}>`;

  if (!reaction.emoji.id) ID = reaction.emoji.name;

  const data = await react.findOne({
    Guild: reaction.message.guildId,
    Message: reaction.message.id,
    Emoji: ID,
  });

  if (!data) return;

  const guild = client.guilds.cache.get(reaction.message.guildId);
  const member = guild.members.cache.get(user.id);

  try {
    await member.roles.add(data.Role);
  } catch (e) {
    console.log("Error!");
  }
});

client.on(Events.MessageReactionRemove, async (reaction, user) => {
  if (!reaction.message.guildId) return;
  if (user.bot) return;

  let ID = `<a:${reaction.emoji.name}:${reaction.emoji.id}>`;

  if (!reaction.emoji.id) ID = reaction.emoji.name;

  const data = await react.findOne({
    Guild: reaction.message.guildId,
    Message: reaction.message.id,
    Emoji: ID,
  });

  if (!data) return;

  const guild = client.guilds.cache.get(reaction.message.guildId);
  const member = guild.members.cache.get(user.id);

  try {
    await member.roles.remove(data.Role);
  } catch (e) {
    console.log("Error!");
  }
});

client.on(Events.MessageReactionAdd, async (reaction, user) => {
  if (!reaction.message.guildId) return;
  if (user.bot) return;

  let ID = `<:${reaction.emoji.name}:${reaction.emoji.id}>`;

  if (!reaction.emoji.id) ID = reaction.emoji.name;

  const data = await react.findOne({
    Guild: reaction.message.guildId,
    Message: reaction.message.id,
    Emoji: ID,
  });

  if (!data) return;

  const guild = client.guilds.cache.get(reaction.message.guildId);
  const member = guild.members.cache.get(user.id);

  try {
    await member.roles.add(data.Role);
  } catch (e) {
    console.log("Error!");
  }
});

client.on(Events.MessageReactionRemove, async (reaction, user) => {
  if (!reaction.message.guildId) return;
  if (user.bot) return;

  let ID = `<:${reaction.emoji.name}:${reaction.emoji.id}>`;

  if (!reaction.emoji.id) ID = reaction.emoji.name;

  const data = await react.findOne({
    Guild: reaction.message.guildId,
    Message: reaction.message.id,
    Emoji: ID,
  });

  if (!data) return;

  const guild = client.guilds.cache.get(reaction.message.guildId);
  const member = guild.members.cache.get(user.id);

  try {
    await member.roles.remove(data.Role);
  } catch (e) {
    console.log("Error!");
  }
});


client.on(Events.GuildMemberAdd, async (member) => {
  try {
    const guildId = member.guild.id;
    const advEnabled = (await db.get(`autorole_adv_enabled_${guildId}`)) ?? false;

    if (advEnabled) {
      const key = member.user.bot
        ? `autorole_adv_bot_roles_${guildId}`
        : `autorole_adv_member_roles_${guildId}`;
      const roleIds = (await db.get(key)) || [];
      if (Array.isArray(roleIds) && roleIds.length) {
        for (const roleId of roleIds) {
          const role = member.guild.roles.cache.get(roleId);
          if (role) await member.roles.add(role).catch(() => {});
        }
      }
      return;
    }

    const simpleRoleId = await db.get(`autorole_${guildId}`);
    if (!simpleRoleId) return;
    const role = member.guild.roles.cache.get(simpleRoleId);
    if (role) await member.roles.add(role).catch(() => {});
  } catch (error) {
    console.log("Errore autorole:", error);
  }
});






