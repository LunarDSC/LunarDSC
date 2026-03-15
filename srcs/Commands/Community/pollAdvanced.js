const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const color = require("../../../config/config");
const image = require("../../../config/config");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("poll-advanced")
    .setDescription("Crea un sondaggio avanzato con più opzioni.")
    .addStringOption((option) =>
      option
        .setName("title")
        .setDescription("Set the poll title.")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("description")
        .setDescription("Set the poll description.")
        .setRequired(true)
    )
    .addIntegerOption((option) =>
      option
        .setName("duration")
        .setDescription("Duration of the poll in minutes (max 1440 minutes / 24 hours).")
        .setMinValue(1)
        .setMaxValue(1440)
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("option1")
        .setDescription("First option")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("option2")
        .setDescription("Second option")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("option3")
        .setDescription("Third option")
    )
    .addStringOption((option) =>
      option
        .setName("option4")
        .setDescription("Fourth option")
    )
    .addStringOption((option) =>
      option
        .setName("option5")
        .setDescription("Fifth option")
    ),

  async execute(interaction) {
    const title = interaction.options.getString("title");
    const description = interaction.options.getString("description");
    const duration = interaction.options.getInteger("duration");
    const options = [];
    
    const emojis = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣"];
    
    // Collect all provided options
    for (let i = 1; i <= 5; i++) {
      const option = interaction.options.getString(`option${i}`);
      if (option) options.push(option);
    }

    // Create options string with emojis
    const optionsText = options
      .map((opt, index) => `${emojis[index]}: ${opt}`)
      .join("\n");

    const endTime = new Date(Date.now() + duration * 60000);
    
    const pollEmbed = new EmbedBuilder()
      .setColor(color.red)
      .setTitle(`📊 ${title}`)
      .setThumbnail(image.polls)
      .setDescription(`${description}\n\n${optionsText}\n\n⏰ Poll ends: <t:${Math.floor(endTime.getTime() / 1000)}:R>`)
      .setFooter({ text: "React with the corresponding emoji to vote!" });

    const pollMessage = await interaction.reply({ 
      embeds: [pollEmbed],
      fetchReply: true 
    });

    // Add reactions
    for (let i = 0; i < options.length; i++) {
      await pollMessage.react(emojis[i]);
    }

    // Set timeout to end the poll
    setTimeout(async () => {
      const message = await interaction.channel.messages.fetch(pollMessage.id);
      const reactions = message.reactions.cache;
      
      let results = [];
      for (let i = 0; i < options.length; i++) {
        const count = reactions.get(emojis[i]).count - 1; // Subtract 1 to exclude bot's reaction
        results.push({ option: options[i], votes: count, emoji: emojis[i] });
      }

      // Sort results by votes
      results.sort((a, b) => b.votes - a.votes);

      const resultsText = results
        .map((result, index) => `${result.emoji} ${result.option}: ${result.votes} votes`)
        .join("\n");

      const resultsEmbed = new EmbedBuilder()
        .setColor(color.red)
        .setTitle(`📊 Poll Results: ${title}`)
        .setDescription(`${description}\n\n${resultsText}\n\n🏆 Winner: ${results[0].option} with ${results[0].votes} votes!`)
        .setFooter({ text: "Poll has ended" });

      await interaction.followUp({ embeds: [resultsEmbed] });
    }, duration * 60000);
  },
};
