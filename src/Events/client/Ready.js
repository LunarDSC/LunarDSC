const { ActivityType } = require("discord.js");
const { QuickDB } = require("quick.db");
const db = new QuickDB();

const ACTIVITY_TYPES = {
  playing: ActivityType.Playing,
  watching: ActivityType.Watching,
  listening: ActivityType.Listening,
  competing: ActivityType.Competing,
  custom: ActivityType.Custom,
};

module.exports = {
  name: "clientReady",
  once: true,
  async execute(client) {
    console.log(`${client.user.tag} è pronto`);

    // Inizia il controllo dei giveaway
    if (client.checkGiveaways) {
      setInterval(client.checkGiveaways, 30000);
      console.log("[SYSTEM] Giveaway system caricato.");
    }

    const simpleConfig = await db.get("presence_config");

    if (simpleConfig && simpleConfig.name) {
      client.user.setPresence({
        activities: [
          {
            name: simpleConfig.name,
            type: ACTIVITY_TYPES[simpleConfig.type] ?? ActivityType.Playing,
          },
        ],
        status: simpleConfig.status || "online",
      });
    } else {
      client.user.setPresence({
        activities: [{ name: "🔴 | MANUNTENZIONE", type: ActivityType.Custom }],
        status: "online",
      });
    }
  },
};
