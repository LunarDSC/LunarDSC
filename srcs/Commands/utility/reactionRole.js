const {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionsBitField,
  MessageFlags,
} = require("discord.js");
const reaction = require("../../../database/react");
const color = require("../../../config/config");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("reaction-roles")
    .setDescription("Manage your reaction roles system")
    .addSubcommand((s) =>
      s
        .setName("add")
        .setDescription("Add a reaction role")
        .addStringOption((o) =>
          o
            .setName("message-id")
            .setDescription("the message you want to set reaction roles")
            .setRequired(true)
        )
        .addStringOption((o) =>
          o
            .setName("emoji")
            .setDescription("The emoji you want to use")
            .setRequired(true)
        )
        .addRoleOption((o) =>
          o
            .setName("role")
            .setDescription("the role you want to give")
            .setRequired(true)
        )
    )
    .addSubcommand((s) =>
      s
        .setName("remove")
        .setDescription("Remove a reaction roles")
        .addStringOption((o) =>
          o
            .setName("message-id")
            .setDescription("the message you want to set reaction roles")
            .setRequired(true)
        )
        .addStringOption((o) =>
          o
            .setName("emoji")
            .setDescription("The emoji you want to use")
            .setRequired(true)
        )
    ),
  async execute(interaction, client) {
    const { options, guild, channel } = interaction;
    const sub = options.getSubcommand();
    const emoji = options.getString("emoji");
    const role = options.getRole("role");

    let e;

    const message = await channel.messages
      .fetch(options.getString("message-id"))
      .catch((err) => {
        e = err;
      });
    if (
      !interaction.member.permissions.has(
        PermissionsBitField.Flags.Administrator
      )
    )
      return await interaction.reply({ content: "Not have permission" });
    if (e)
      return await interaction.reply({
        content: `Be sure to a get a message from ${channel}!`,
        flags: [MessageFlags.Ephemeral],
      });

    const data = await reaction.findOne({
      Guild: guild.id,
      Message: message.id,
      Emoji: emoji,
    });

    switch (sub) {
      case "add":
        if (data) {
          return await interaction.reply({
            content:
              "It looks like you already have this reaction roles setup.",
          });
        } else {
          await reaction.create({
            Guild: guild.id,
            Message: message.id,
            Emoji: emoji,
            Role: role.id,
          });

          const embed = new EmbedBuilder()
            .setColor(color.acq || "Aqua")
            .setDescription(
              `I have added reaction role to ${message.url} with ${emoji} and the role ${role}`
            );

          await message.react(emoji).catch((err) => {
            return interaction.reply({
              content: "Please add this emoji in this server.",
            });
          });

          await interaction.reply({ embeds: [embed], ephemerak: true });
        }

        break;
      case "remove":
        if (!data) {
          return await interaction.reply({
            content: "Reaction role does not axist.",
          });
        } else {
          await reaction.findOne({
            Guild: guild.id,
            Message: message.id,
            Emoji: emoji,
          });
          const embed = new EmbedBuilder()
            .setColor(color.red)
            .setDescription(
              `I have removed reaction role from ${message.url} with ${emoji}`
            );

          await interaction.reply({ embeds: [embed] });
        }
        break;
    }
  },
};
