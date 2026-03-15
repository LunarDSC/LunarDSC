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

    const config = await db.get("presence_config");
    if (config && config.name) {
      client.user.setPresence({
        activities: [
          {
            name: config.name,
            type: ACTIVITY_TYPES[config.type] ?? ActivityType.Playing,
          },
        ],
        status: config.status || "online",
      });
    } else {
      client.user.setPresence({
        activities: [{ name: "🔴 | MANUNTENZIONE", type: ActivityType.Custom }],
        status: "online",
      });
    }
  },
};
