const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } = require("discord.js");
const levelSchema = require("../../../database/levelSchema");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("xp")
    .setDescription("Gestisci l'XP degli utenti.")
    .addSubcommand((sub) =>
      sub
        .setName("user")
        .setDescription("Visualizza l'XP di un utente.")
        .addUserOption((option) =>
          option
            .setName("membro")
            .setDescription("L'utente di cui vuoi vedere l'XP.")
            .setRequired(false)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("add")
        .setDescription("Aggiungi XP a un utente.")
        .addUserOption((option) =>
          option
            .setName("membro")
            .setDescription("L'utente a cui aggiungere XP.")
            .setRequired(true)
        )
        .addIntegerOption((option) =>
          option
            .setName("quantità")
            .setDescription("La quantità di XP da aggiungere.")
            .setRequired(true)
            .setMinValue(1)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("remove")
        .setDescription("Rimuovi XP da un utente.")
        .addUserOption((option) =>
          option
            .setName("membro")
            .setDescription("L'utente a cui rimuovere XP.")
            .setRequired(true)
        )
        .addIntegerOption((option) =>
          option
            .setName("quantità")
            .setDescription("La quantità di XP da rimuovere.")
            .setRequired(true)
            .setMinValue(1)
        )
    )
    .addSubcommand((sub) =>
      sub
        .setName("reset")
        .setDescription("Resetta l'XP di un utente.")
        .addUserOption((option) =>
          option
            .setName("membro")
            .setDescription("L'utente di cui resettare l'XP.")
            .setRequired(true)
        )
    ),

  async execute(interaction) {
    const { options, guild, member } = interaction;
    const sub = options.getSubcommand();
    const targetUser = options.getUser("membro") || interaction.user;
    const guildId = guild.id;

    // Permissions check for administrative subcommands
    if (sub !== "user" && !member.permissions.has(PermissionFlagsBits.Administrator)) {
      return interaction.reply({
        content: "❌ | Non hai i permessi necessari per usare questo comando.",
        ephemeral: true,
      });
    }

    let data = await levelSchema.findOne({ guildID: guildId, userID: targetUser.id });

    if (!data) {
      data = await levelSchema.create({
        guildID: guildId,
        userID: targetUser.id,
        xp: 0,
        level: 0,
        lastMessage: 0,
      });
    }

    const embed = new EmbedBuilder().setTimestamp();

    if (sub === "user") {
      const xpToNextLevel = (data.level * 100) + 100;
      embed
        .setTitle(`XP di ${targetUser.username}`)
        .setColor("Blue")
        .setThumbnail(targetUser.displayAvatarURL({ dynamic: true }))
        .addFields(
          { name: "Livello", value: `\`${data.level}\``, inline: true },
          { name: "XP Attuale", value: `\`${data.xp}\` / \`${xpToNextLevel}\``, inline: true }
        );

      return interaction.reply({ embeds: [embed] });
    }

    if (sub === "add") {
      const amount = options.getInteger("quantità");
      data.xp += amount;

      let leveledUp = false;
      while (data.xp >= (data.level * 100) + 100) {
        data.xp -= (data.level * 100) + 100;
        data.level += 1;
        leveledUp = true;
      }

      await data.save();

      embed
        .setTitle("XP Aggiunto")
        .setDescription(`Aggiunti **${amount}** XP a ${targetUser}.`)
        .setColor("Green")
        .addFields(
          { name: "Nuovo Livello", value: `\`${data.level}\``, inline: true },
          { name: "Nuovo XP", value: `\`${data.xp}\``, inline: true }
        );

      return interaction.reply({ embeds: [embed] });
    }

    if (sub === "remove") {
      const amount = options.getInteger("quantità");
      data.xp -= amount;

      while (data.xp < 0 && data.level > 0) {
        data.level -= 1;
        data.xp += (data.level * 100) + 100;
      }

      if (data.xp < 0) data.xp = 0;

      await data.save();

      embed
        .setTitle("XP Rimosso")
        .setDescription(`Rimossi **${amount}** XP da ${targetUser}.`)
        .setColor("Red")
        .addFields(
          { name: "Nuovo Livello", value: `\`${data.level}\``, inline: true },
          { name: "Nuovo XP", value: `\`${data.xp}\``, inline: true }
        );

      return interaction.reply({ embeds: [embed] });
    }

    if (sub === "reset") {
      data.xp = 0;
      data.level = 0;
      await data.save();

      embed
        .setTitle("XP Resettato")
        .setDescription(`L'XP di ${targetUser} è stato resettato.`)
        .setColor("Yellow")
        .addFields(
          { name: "Livello", value: "`0`", inline: true },
          { name: "XP", value: "`0`", inline: true }
        );

      return interaction.reply({ embeds: [embed] });
    }
  },
};
