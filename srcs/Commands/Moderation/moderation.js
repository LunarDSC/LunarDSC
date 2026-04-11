const {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
  MessageFlags,
} = require("discord.js");
const color = require("../../../config/config");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("moderation")
    .setDescription("Comandi di moderazione avanzati")
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .setDMPermission(false)
    // Sottocomando: KICK
    .addSubcommand((sub) =>
      sub
        .setName("kick")
        .setDescription("Espelle un membro dal server")
        .addUserOption((opt) =>
          opt
            .setName("membro")
            .setDescription("Il membro da espellere")
            .setRequired(true)
        )
        .addStringOption((opt) =>
          opt.setName("motivo").setDescription("Il motivo dell'espulsione")
        )
    )
    // Sottocomando: BAN
    .addSubcommand((sub) =>
      sub
        .setName("ban")
        .setDescription("Banna un membro dal server")
        .addUserOption((opt) =>
          opt
            .setName("membro")
            .setDescription("Il membro da bannare")
            .setRequired(true)
        )
        .addStringOption((opt) =>
          opt.setName("motivo").setDescription("Il motivo del ban")
        )
    )
    // Sottocomando: UNBAN
    .addSubcommand((sub) =>
      sub
        .setName("unban")
        .setDescription("Sbanna un utente dal server")
        .addStringOption((opt) =>
          opt
            .setName("utente_id")
            .setDescription("L'ID dell'utente da sbannare")
            .setRequired(true)
        )
        .addStringOption((opt) =>
          opt.setName("motivo").setDescription("Il motivo dello sban")
        )
    )
    // Sottocomando: CLEAR
    .addSubcommand((sub) =>
      sub
        .setName("clear")
        .setDescription("Elimina un numero specifico di messaggi")
        .addIntegerOption((opt) =>
          opt
            .setName("quantità")
            .setDescription("Numero di messaggi da eliminare (1-100)")
            .setRequired(true)
            .setMinValue(1)
            .setMaxValue(100)
        )
    )
    // Sottocomando: TIMEOUT
    .addSubcommand((sub) =>
      sub
        .setName("timeout")
        .setDescription("Mette un membro in timeout (muto)")
        .addUserOption((opt) =>
          opt
            .setName("membro")
            .setDescription("Il membro da silenziare")
            .setRequired(true)
        )
        .addIntegerOption((opt) =>
          opt
            .setName("durata")
            .setDescription("Durata in minuti")
            .setRequired(true)
        )
        .addStringOption((opt) =>
          opt.setName("motivo").setDescription("Il motivo del timeout")
        )
    )
    // Sottocomando: UNTIMEOUT
    .addSubcommand((sub) =>
      sub
        .setName("untimeout")
        .setDescription("Rimuove il timeout da un membro")
        .addUserOption((opt) =>
          opt
            .setName("membro")
            .setDescription("Il membro a cui rimuovere il timeout")
            .setRequired(true)
        )
        .addStringOption((opt) =>
          opt.setName("motivo").setDescription("Il motivo della rimozione")
        )
    ),

  async execute(interaction) {
    const { options, guild, member } = interaction;
    const sub = options.getSubcommand();

    // Gestione KICK
    if (sub === "kick") {
      const user = options.getUser("membro");
      const reason = options.getString("motivo") || "Nessun motivo specificato";
      const targetMember = await guild.members.fetch(user.id).catch(() => null);

      if (!targetMember) return interaction.reply({ content: "Membro non trovato.", flags: [MessageFlags.Ephemeral] });
      if (!targetMember.kickable) return interaction.reply({ content: "Non posso espellere questo membro.", flags: [MessageFlags.Ephemeral] });

      await targetMember.kick(reason);
      const embed = new EmbedBuilder()
        .setTitle("Moderazione: Kick")
        .setDescription(`**${user.tag}** è stato espulso.\n**Motivo:** ${reason}`)
        .setColor(color.purple)
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    }

    // Gestione BAN
    if (sub === "ban") {
      const user = options.getUser("membro");
      const reason = options.getString("motivo") || "Nessun motivo specificato";
      const targetMember = await guild.members.fetch(user.id).catch(() => null);

      if (!targetMember) return interaction.reply({ content: "Membro non trovato.", flags: [MessageFlags.Ephemeral] });
      if (!targetMember.bannable) return interaction.reply({ content: "Non posso bannare questo membro.", flags: [MessageFlags.Ephemeral] });

      await targetMember.ban({ reason });
      const embed = new EmbedBuilder()
        .setTitle("Moderazione: Ban")
        .setDescription(`**${user.tag}** è stato bannato.\n**Motivo:** ${reason}`)
        .setColor(color.random)
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    }

    // Gestione UNBAN
    if (sub === "unban") {
      const userId = options.getString("utente_id");
      const reason = options.getString("motivo") || "Nessun motivo specificato";

      try {
        await guild.members.unban(userId, reason);
        const embed = new EmbedBuilder()
          .setTitle("Moderazione: Unban")
          .setDescription(`L'utente con ID **${userId}** è stato sbannato.\n**Motivo:** ${reason}`)
          .setColor("Green")
          .setTimestamp();

        return interaction.reply({ embeds: [embed] });
      } catch (error) {
        return interaction.reply({ content: "Impossibile sbannare l'utente. Verifica che l'ID sia corretto e che l'utente sia effettivamente bannato.", flags: [MessageFlags.Ephemeral] });
      }
    }

    // Gestione CLEAR
    if (sub === "clear") {
      const amount = options.getInteger("quantità");
      
      const deleted = await interaction.channel.bulkDelete(amount, true).catch(() => null);
      
      if (!deleted) return interaction.reply({ content: "Errore durante l'eliminazione dei messaggi.", flags: [MessageFlags.Ephemeral] });

      return interaction.reply({ content: `✅ Eliminati ${deleted.size} messaggi.`, flags: [MessageFlags.Ephemeral] });
    }

    // Gestione TIMEOUT
    if (sub === "timeout") {
      const user = options.getUser("membro");
      const duration = options.getInteger("durata");
      const reason = options.getString("motivo") || "Nessun motivo specificato";
      const targetMember = await guild.members.fetch(user.id).catch(() => null);

      if (!targetMember) return interaction.reply({ content: "Membro non trovato.", flags: [MessageFlags.Ephemeral] });
      if (!targetMember.moderatable) return interaction.reply({ content: "Non posso mettere in timeout questo membro.", flags: [MessageFlags.Ephemeral] });

      await targetMember.timeout(duration * 60 * 1000, reason);
      const embed = new EmbedBuilder()
        .setTitle("Moderazione: Timeout")
        .setDescription(`**${user.tag}** è stato messo in timeout per ${duration} minuti.\n**Motivo:** ${reason}`)
        .setColor("Orange")
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    }

    // Gestione UNTIMEOUT
    if (sub === "untimeout") {
      const user = options.getUser("membro");
      const reason = options.getString("motivo") || "Nessun motivo specificato";
      const targetMember = await guild.members.fetch(user.id).catch(() => null);

      if (!targetMember) return interaction.reply({ content: "Membro non trovato.", flags: [MessageFlags.Ephemeral] });
      if (!targetMember.moderatable) return interaction.reply({ content: "Non posso rimuovere il timeout a questo membro.", flags: [MessageFlags.Ephemeral] });

      await targetMember.timeout(null, reason);
      const embed = new EmbedBuilder()
        .setTitle("Moderazione: Untimeout")
        .setDescription(`Il timeout di **${user.tag}** è stato rimosso.\n**Motivo:** ${reason}`)
        .setColor("Blue")
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    }
  },
};
