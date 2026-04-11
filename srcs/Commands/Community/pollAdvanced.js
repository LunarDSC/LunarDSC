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
    const { options: interactionOptions } = interaction;

    const title = interactionOptions.getString("title");
    const description = interactionOptions.getString("description");
    const duration = interactionOptions.getInteger("duration");
    const pollOptions = [];
    
    const emojis = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣"];
    
    // Collect all provided options
    for (let i = 1; i <= 5; i++) {
      const option = interactionOptions.getString(`option${i}`);
      if (option) pollOptions.push(option);
    }

    // Create options string with emojis
    const optionsText = pollOptions
      .map((opt, index) => `${emojis[index]}: ${opt}`)
      .join("\n");

    const endTime = new Date(Date.now() + duration * 60000);
    
    const pollEmbed = new EmbedBuilder()
      .setColor(color.red)
      .setTitle(`📊 ${title}`)
      .setThumbnail(image.polls)
      .setDescription(`${description}\n\n${optionsText}\n\n⏰ Poll ends: <t:${Math.floor(endTime.getTime() / 1000)}:R>`)
      .setFooter({ text: "React with the corresponding emoji to vote!" });

    const response = await interaction.reply({ 
      embeds: [pollEmbed],
      withResponse: true 
    });
    const pollMessage = response.resource;

    // Add reactions
    for (let i = 0; i < pollOptions.length; i++) {
      await pollMessage.react(emojis[i]);
    }

    // Set timeout to end the poll
    setTimeout(async () => {
      try {
        const message = await interaction.channel.messages.fetch(pollMessage.id);
        const reactions = message.reactions.cache;
        
        let results = [];
        for (let i = 0; i < pollOptions.length; i++) {
          const reaction = reactions.get(emojis[i]);
          const count = reaction ? reaction.count - 1 : 0; // Subtract 1 to exclude bot's reaction
          results.push({ option: pollOptions[i], votes: count, emoji: emojis[i] });
        }

        // Sort results by votes
        results.sort((a, b) => b.votes - a.votes);

        const resultsText = results
          .map((result) => `${result.emoji} ${result.option}: ${result.votes} votes`)
          .join("\n");

        const resultsEmbed = new EmbedBuilder()
          .setColor(color.red)
          .setTitle(`📊 Poll Results: ${title}`)
          .setDescription(`${description}\n\n${resultsText}\n\n🏆 Winner: ${results[0].option} con ${results[0].votes} voti!`)
          .setFooter({ text: "Il sondaggio è terminato" });

        await interaction.followUp({ embeds: [resultsEmbed] });
      } catch (error) {
        console.error("Errore durante la chiusura del sondaggio:", error);
      }
    }, duration * 60000);
  },
};
