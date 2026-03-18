const {
  SlashCommandBuilder,
  EmbedBuilder,
  time,
} = require("discord.js");
const color = require("../../../config/config");
const packageJSON = require("../../../package.json");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("infouser")
    .setDescription("Informazioni utente con ruoli, più info server e bot")
    .setDMPermission(false)
    .addSubcommand((s) =>
      s
        .setName("user")
        .setDescription("Mostra informazioni su un utente, inclusi i ruoli")
        .addUserOption((o) =>
          o.setName("membro").setDescription("Seleziona l'utente").setRequired(false)
        )
    )
    .addSubcommand((s) =>
      s.setName("server").setDescription("Informazioni del server")
    )
    .addSubcommand((s) =>
      s.setName("bot").setDescription("Informazioni del bot")
    ),

  async execute(interaction, client) {
    const { guild } = interaction;
    const sub = interaction.options.getSubcommand();
    const embed = new EmbedBuilder().setColor(color.white);

    if (sub === "user") {
      await interaction.deferReply({ fetchReply: true });
      const user =
        interaction.options.getUser("membro", false) || interaction.user;

      let member = null;
      if (guild) {
        member =
          guild.members.cache.get(user.id) ||
          (await guild.members.fetch(user.id).catch(() => null));
      }

      const roles =
        member?.roles.cache
          ?.filter((r) => r.id !== guild.id)
          .sort((a, b) => b.position - a.position)
          .map((r) => r.toString()) || [];

      const MAX_ROLES_SHOWN = 20;
      const rolesShown = roles.slice(0, MAX_ROLES_SHOWN);
      const extra = roles.length > MAX_ROLES_SHOWN ? ` (+${roles.length - MAX_ROLES_SHOWN})` : "";
      const rolesText = rolesShown.length > 0 ? rolesShown.join(", ") + extra : "Nessuno";

      embed
        .setAuthor({
          name: user.tag,
          iconURL: user.displayAvatarURL({ dynamic: true }),
        })
        .setThumbnail(user.displayAvatarURL({ dynamic: true, size: 256 }))
        .addFields(
          { name: "ID", value: user.id, inline: true },
          { name: "Bot", value: user.bot ? "Sì" : "No", inline: true },
          {
            name: "Creato",
            value: time(user.createdAt, "R"),
            inline: true,
          }
        );

      if (member) {
        embed.addFields(
          {
            name: "Entrato nel server",
            value: member.joinedAt ? time(member.joinedAt, "R") : "—",
            inline: true,
          },
          {
            name: "Ruolo più alto",
            value: member.roles?.highest ? member.roles.highest.toString() : "—",
            inline: true,
          },
          {
            name: `Ruoli (${roles.length})`,
            value: rolesText,
          }
        );
      }

      return interaction.editReply({ embeds: [embed] });
    }

    if (sub === "server") {
      await interaction.deferReply({ fetchReply: true });
      embed
        .setAuthor({
          name: guild.name,
          iconURL: guild.iconURL({ dynamic: true }) || undefined,
        })
        .setThumbnail(guild.iconURL({ dynamic: true }) || null)
        .addFields(
          { name: "Capo", value: `<@${guild.ownerId}>`, inline: true },
          { name: "Membri", value: `${guild.memberCount}`, inline: true },
          { name: "Ruoli", value: `${guild.roles.cache.size}`, inline: true },
          { name: "Canali", value: `${guild.channels.cache.size}`, inline: true },
          { name: "Creato", value: time(guild.createdAt, "R"), inline: true },
          {
            name: "Boost",
            value: `${guild.premiumSubscriptionCount ?? 0}`,
            inline: true,
          }
        );

      return interaction.editReply({ embeds: [embed] });
    }

    if (sub === "bot") {
      await interaction.deferReply({ fetchReply: true });
      const uptimeStart = new Date(Date.now() - client.uptime);
      const config = require("../../../config/config.json");

      embed
        .setAuthor({
          name: client.user.tag,
          iconURL: client.user.displayAvatarURL({ dynamic: true }),
        })
        .setThumbnail(client.user.displayAvatarURL({ dynamic: true }) || null)
        .setDescription(config.description || "Nessuna descrizione impostata.")
        .addFields(
          { name: "Ping", value: "/ping", inline: true },
          { name: "Uptime", value: time(uptimeStart, "R"), inline: true },
          {
            name: "Memoria usata",
            value: `${(process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2)} MB`,
            inline: true,
          },
          {
            name: "CPU usata",
            value: `${(process.cpuUsage().system / 1024 / 1024).toFixed(2)}%`,
            inline: true,
          },
          { name: "Node.js", value: process.version, inline: true },
          {
            name: "discord.js",
            value: packageJSON.dependencies["discord.js"],
            inline: true,
          }
        );

      return interaction.editReply({ embeds: [embed] });
    }
  },
};
