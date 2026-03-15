const { SlashCommandBuilder, EmbedBuilder, AttachmentBuilder } = require("discord.js");
const levelSchema = require("../../../database/levelSchema");
const { Rank } = require("canvafy");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("rank")
    .setDescription("Visualizza il tuo livello o quello di un altro utente.")
    .addUserOption((option) =>
      option
        .setName("membro")
        .setDescription("L'utente di cui vuoi vedere il livello.")
        .setRequired(false)
    ),

  async execute(interaction) {
    await interaction.deferReply();
    const user = interaction.options.getUser("membro") || interaction.user;
    const guildId = interaction.guild.id;

    let data = await levelSchema.findOne({ guildID: guildId, userID: user.id });

    if (!data) {
      data = await levelSchema.create({
        guildID: guildId,
        userID: user.id,
        xp: 0,
        level: 0,
        lastMessage: 0,
      });
    }

    const xpToNextLevel = (data.level * 100) + 100;

    // Calculate actual rank
    const allUsers = await levelSchema.find({ guildID: guildId }).sort({ level: -1, xp: -1 });
    const userRank = allUsers.findIndex(u => u.userID === user.id) + 1;

    const rank = new Rank()
      .setAvatar(user.displayAvatarURL({ dynamic: true, forceStatic: true, extension: "png" }))
      .setBackground("color", "#23272a") // Solid color background
      .setUsername(user.username)
      .setCurrentXp(data.xp)
      .setRequiredXp(xpToNextLevel)
      .setLevel(data.level)
      .setRank(userRank)
      .setStatus(interaction.guild.members.cache.get(user.id)?.presence?.status || "offline")
      .setBorder("#f0f0f0")
      .setOverlayOpacity(0.4);

    const card = await rank.build();
    const attachment = new AttachmentBuilder(card, { name: "rank-card.png" });

    await interaction.editReply({ files: [attachment] });
  },
};
