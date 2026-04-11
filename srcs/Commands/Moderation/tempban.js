const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
  MessageFlags,
} = require("discord.js");
const { ms } = require("tech-tip-cyber");
const color = require("../../../config/config");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("tempban")
    .setDescription("Banna temporaneamente un membro dal server")
    .addUserOption((option) =>
      option
        .setName("membro")
        .setDescription("Il membro da bannare")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("tempo")
        .setDescription("Durata del ban (es: 1d, 1h, 30m)")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option.setName("motivo").setDescription("Il motivo del ban")
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .setDMPermission(false),

  async execute(interaction) {
    const { options, guild, member: moderator } = interaction;
    const user = options.getUser("membro");
    const timeStr = options.getString("tempo");
    const reason = options.getString("motivo") || "Nessun motivo specificato";

    const targetMember = await guild.members.fetch(user.id).catch(() => null);

    // Controlli di sicurezza
    if (!targetMember) {
      return interaction.reply({
        content: "Membro non trovato nel server.",
        flags: [MessageFlags.Ephemeral],
      });
    }

    if (!targetMember.bannable) {
      return interaction.reply({
        content: "Non posso bannare questo membro. Verificare la gerarchia dei ruoli.",
        flags: [MessageFlags.Ephemeral],
      });
    }

    if (targetMember.roles.highest.position >= moderator.roles.highest.position) {
      return interaction.reply({
        content: "Non puoi bannare un membro con un ruolo superiore o uguale al tuo.",
        flags: [MessageFlags.Ephemeral],
      });
    }

    // Parsing del tempo
    const durationMs = ms(timeStr);
    if (!durationMs || durationMs < 1000) {
      return interaction.reply({
        content: "Formato tempo non valido. Usa es: `1d`, `1h`, `30m`.",
        flags: [MessageFlags.Ephemeral],
      });
    }

    // Embed di conferma ban
    const banEmbed = new EmbedBuilder()
      .setTitle("Moderazione: Tempban")
      .setDescription(`**${user.tag}** è stato bannato temporaneamente.`)
      .addFields(
        { name: "Durata", value: `\`${timeStr}\``, inline: true },
        { name: "Motivo", value: reason, inline: true },
        { name: "Scadenza", value: `<t:${Math.floor((Date.now() + durationMs) / 1000)}:R>`, inline: true }
      )
      .setColor(color.red || "Red")
      .setTimestamp();

    await interaction.reply({ embeds: [banEmbed] });

    // Esecuzione del ban
    await targetMember.ban({ reason: `[Tempban: ${timeStr}] ${reason}` });

    // Timeout per lo sban automatico
    setTimeout(async () => {
      try {
        const banList = await guild.bans.fetch();
        if (banList.has(user.id)) {
          await guild.members.unban(user.id, "Scadenza tempban");
          
          // Log opzionale o notifica se necessario (qui stampiamo solo in console per semplicità)
          console.log(`Utente ${user.tag} sbannato automaticamente dopo ${timeStr}.`);
        }
      } catch (error) {
        console.error(`Errore durante lo sban automatico di ${user.tag}:`, error);
      }
    }, durationMs);
  },
};
