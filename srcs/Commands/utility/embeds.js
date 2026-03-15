const {
  CommandInteraction,
  ModalBuilder,
  ActionRowBuilder,
  TextInputBuilder,
  TextInputStyle,
  EmbedBuilder,
  SlashCommandBuilder
} = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("embed")
    .setDescription("create embed")
    .addChannelOption((o) =>
      o.setName("canale").setDescription("where do you want to send it?").setRequired(true)
    )
    .addBooleanOption((o) =>
      o.setName("webhooks").setDescription("you want to use webhooks?")
    )
    .addStringOption((o) =>
      o.setName("webhook-link").setDescription("put the webhooks link")
    ),
  /**
   *
   * @param {CommandInteraction} interaction
   */
  async execute(interaction) {
    const modal = new ModalBuilder()
      .setTitle("Embed menu builder")
      .setCustomId("embed-menu")
      .setComponents([
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setRequired(false)
            .setCustomId("title")
            .setLabel("Title")
            .setMaxLength(1023)
            .setStyle(TextInputStyle.Paragraph)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setRequired(false)
            .setCustomId("desc")
            .setLabel("Description")
            .setMaxLength(3999)
            .setStyle(TextInputStyle.Paragraph)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setRequired(false)
            .setCustomId("color")
            .setLabel("color hex")
            .setValue("#ff0000")
            .setMaxLength(8)
            .setStyle(TextInputStyle.Short)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setRequired(false)
            .setCustomId("image")
            .setLabel("image")
            .setStyle(TextInputStyle.Short)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setRequired(false)
            .setCustomId("thumbnail")
            .setLabel("thumbnail")
            .setStyle(TextInputStyle.Short)
        ),
      ]);

    interaction.showModal(modal);

    interaction
      .awaitModalSubmit({
        filter: (i) =>
          i.user.id === interaction.user.id && i.customId === "embed-menu",
        time: 900 * 1000,
      })
      .catch((e) => {})
      .then(async (i) => {
        if (!i) return;

        const embed = new EmbedBuilder()
          .setTitle(i.fields.getTextInputValue("title") || null)
          .setDescription(i.fields.getTextInputValue("desc") || null)
          .setColor(i.fields.getTextInputValue("color"))
          .setImage(i.fields.getTextInputValue("image") || null)
          .setThumbnail(i.fields.getTextInputValue("thumbnail") || null);

        await i.reply({ content: "Sending in progress...", ephemeral: true });

        if (!interaction.options.getBoolean("webhook"))
          interaction.options
            .getChannel("canale")
            ?.send({ embeds: [embed] })
            .then((e) => i.editReply("Embed sent!"))
            .catch((e) => {
              interaction.options
                .getChannel("canale")
                ?.send({
                  embeds: [embed.setDescription("__").setColor("Aqua")],
                })
                .then((e) => i.editReply("Embed sent!"))
                .catch((e) => {
                  i.editReply("There was an issue while seding the embed");
                  console.log(e);
                });
            });
        else {
          if (!interaction.guild.members.me.permissions.has("ManageWebhooks"))
            i.editReply("You do not have permission to use webhooks");
          else {
            let web = await interaction.guild.fetchWebhooks();
            let cweb = web.find(
              (i) => i.url == interaction.options.getString("webhook-link")
            );
            if (cweb) {
              (await cweb.send({ embeds: [embed] }))
                .attachment((e) => i.editReply("Embed sent!"))
                .catch((e) => {
                  cweb
                    .send({
                      embeds: [embed.setDescription("__").setColor("Aqua")],
                    })
                    .then((E) => i.editReply("Embed was invited!"))
                    .catch((e) => {
                      i.editReply(
                        "There was an issue while sending this embed"
                      );
                      console.log(e);
                    });
                });
            } else {
              i.editReply("webhook missed");
            }
          }
        }
      });
  },
};
