const { REST, Routes, Collection } = require("discord.js");
const fs = require("fs");
const path = require("path");
const { token, id } = require("../../../config/bot.json");

module.exports = (client) => {
  client.HandlerCommand = async () => {
    if (!client.commands || !(client.commands instanceof Collection)) {
      client.commands = new Collection();
    } else {
      client.commands.clear();
    }
    client.commandArry = [];

    const baseDir = path.resolve(process.cwd(), "srcs", "Commands");
    const commandFolders = fs.existsSync(baseDir)
      ? fs.readdirSync(baseDir)
      : [];
    const seenNames = new Set();
    const blocked = new Set(["reload", "shop"]);
    for (const folder of commandFolders) {
      const folderPath = path.join(baseDir, folder);
      const commandFiles = fs
        .readdirSync(folderPath)
        .filter((file) => file.endsWith(".js"));

      const { commands, commandArry } = client;
      for (const file of commandFiles) {
        const filePath = path.join(folderPath, file);
        try {
          delete require.cache[require.resolve(filePath)];
          const commandFile = require(filePath);
          if (!commandFile?.data?.name) continue;
          const name = String(commandFile.data.name).toLowerCase();
          if (blocked.has(name)) continue;
          if (seenNames.has(name)) {
            // skip duplicate top-level command names to satisfy Discord requirement
            continue;
          }
          seenNames.add(name);
          const properities = { folder, ...commandFile };
          commands.set(name, properities);
          commandArry.push(commandFile.data);
        } catch (_) {}
      }
    }

    const clientID = `${id}`;
    const rest = new REST({ version: "10" }).setToken(token);

    const guildId = process.env.GUILD_ID;

    try {
      if (guildId) {
        await rest.put(Routes.applicationGuildCommands(clientID, guildId), {
          body: client.commandArry,
        });
      } else {
        await rest.put(Routes.applicationCommands(clientID), {
          body: client.commandArry,
        });
      }
    } catch (error) {
      console.log(error?.message || String(error));
    }
  };
};
