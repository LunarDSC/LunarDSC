const giveawaySchema = require("../../../database/giveawaySchema");
const { EmbedBuilder } = require("discord.js");

async function pickWinners(client, giveaway) {
  const guild = client.guilds.cache.get(giveaway.guildID);
  if (!guild) return;

  const channel = guild.channels.cache.get(giveaway.channelID);
  if (!channel) return;

  const message = await channel.messages.fetch(giveaway.messageID).catch(() => null);
  if (!message) return;

  const participants = giveaway.participants;
  if (participants.length === 0) {
    giveaway.ended = true;
    await giveaway.save();

    const noWinnerEmbed = EmbedBuilder.from(message.embeds[0])
      .setTitle("🎉 | Giveaway Terminato")
      .setDescription("Nessun partecipante, quindi nessun vincitore.")
      .setColor("Red")
      .setTimestamp();

    await message.edit({ embeds: [noWinnerEmbed], components: [] });
    return;
  }

  const winners = [];
  const winnerCount = Math.min(giveaway.winnerCount, participants.length);
  const tempParticipants = [...participants];

  for (let i = 0; i < winnerCount; i++) {
    const winnerIndex = Math.floor(Math.random() * tempParticipants.length);
    winners.push(tempParticipants.splice(winnerIndex, 1)[0]);
  }

  giveaway.winners = winners;
  giveaway.ended = true;
  await giveaway.save();

  const winnerMentions = winners.map(id => `<@${id}>`).join(", ");
  const winEmbed = EmbedBuilder.from(message.embeds[0])
    .setTitle("🎉 | Giveaway Terminato")
    .setDescription(`**Premio:** ${giveaway.prize}\n**Vincitori:** ${winnerMentions}`)
    .setColor("Gold")
    .setTimestamp();

  await message.edit({ embeds: [winEmbed], components: [] });
  await channel.send(`🎉 Complimenti ${winnerMentions}! Hai vinto **${giveaway.prize}**!`);
}

module.exports = (client) => {
  client.checkGiveaways = async () => {
    if (!client.isReady()) return;
    const now = new Date();
    const expiredGiveaways = await giveawaySchema.find({
      ended: false,
      endTime: { $lte: now }
    });

    for (const giveaway of expiredGiveaways) {
      await pickWinners(client, giveaway);
    }
  };

  client.pickWinners = pickWinners;
};
