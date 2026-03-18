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

    const advancedConfig = await db.get("presence_config_advanced");
    const simpleConfig = await db.get("presence_config");

    if (advancedConfig && advancedConfig.name) {
      const activityData = {
        name: advancedConfig.name,
        type: ACTIVITY_TYPES[advancedConfig.type] ?? ActivityType.Playing,
      };

      if (advancedConfig.details) activityData.details = advancedConfig.details;
      if (advancedConfig.state) activityData.state = advancedConfig.state;
      if (advancedConfig.useTimestamp) activityData.timestamps = { start: client.readyAt };

      if (advancedConfig.partySize && advancedConfig.partyMax) {
        activityData.party = { size: advancedConfig.partySize, max: advancedConfig.partyMax };
      }
      
      if (advancedConfig.largeImage || advancedConfig.smallImage) {
        activityData.assets = {};
        if (advancedConfig.largeImage) activityData.assets.largeImage = advancedConfig.largeImage;
        if (advancedConfig.largeText) activityData.assets.largeText = advancedConfig.largeText;
        if (advancedConfig.smallImage) activityData.assets.smallImage = advancedConfig.smallImage;
        if (advancedConfig.smallText) activityData.assets.smallText = advancedConfig.smallText;
      }

      const buttons = [];
      if (advancedConfig.button1Label && advancedConfig.button1Url) buttons.push({ label: advancedConfig.button1Label, url: advancedConfig.button1Url });
      if (advancedConfig.button2Label && advancedConfig.button2Url) buttons.push({ label: advancedConfig.button2Label, url: advancedConfig.button2Url });
      if (buttons.length > 0) activityData.buttons = buttons;

      client.user.setPresence({
        activities: [activityData],
        status: advancedConfig.status || "online",
      });
    } else if (simpleConfig && simpleConfig.name) {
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
