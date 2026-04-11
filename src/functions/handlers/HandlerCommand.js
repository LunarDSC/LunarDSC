const { REST, Routes, Collection } = require("discord.js");
const fs = require("fs");
const path = require("path");

module.exports = (client) => {
  /**
   * HandlerCommand Version 11.2.0
   * Safe Command Loader & Global API Synchronizer with Entry Point protection
   */
  client.HandlerCommand = async () => {
    if (!client.commands || !(client.commands instanceof Collection)) {
      client.commands = new Collection();
    } else {
      client.commands.clear();
    }
    client.commandArry = [];

    const baseDir = path.resolve(process.cwd(), "srcs", "Commands");
    if (!fs.existsSync(baseDir)) {
      console.warn("[\x1b[33mHANDLER v11\x1b[0m] Directory srcs/Commands non trovata.");
      return;
    }

    const commandFolders = fs.readdirSync(baseDir);
    const seenNames = new Set();
    const blocked = new Set(["reload", "shop"]);

    for (const folder of commandFolders) {
      const folderPath = path.join(baseDir, folder);
      if (!fs.lstatSync(folderPath).isDirectory()) continue;

      const commandFiles = fs
        .readdirSync(folderPath)
        .filter((file) => file.endsWith(".js"));

      for (const file of commandFiles) {
        const filePath = path.join(folderPath, file);
        try {
          delete require.cache[require.resolve(filePath)];
          const commandFile = require(filePath);
          
          if (!commandFile?.data?.name) continue;
          
          const name = String(commandFile.data.name).toLowerCase();
          if (blocked.has(name)) continue;
          if (seenNames.has(name)) continue;

          seenNames.add(name);
          // Normalizziamo il nome della cartella per evitare problemi di case-sensitivity
          const folderName = folder.toLowerCase();
          const properties = { folder: folderName, ...commandFile };
          client.commands.set(name, properties);
          client.commandArry.push(commandFile.data.toJSON ? commandFile.data.toJSON() : commandFile.data);
        } catch (error) {
          console.error(`[\x1b[31mHANDLER v11\x1b[0m] Errore nel caricamento del comando ${file}:`, error.message);
        }
      }
    }

    console.log(`[\x1b[32mHANDLER v11\x1b[0m] Caricati ${client.commands.size} comandi in memoria.`);

    const clientID = process.env.CLIENT_ID;
    const token = process.env.DISCORD_TOKEN;

    if (!clientID || !token) {
      console.error("[\x1b[31mCRITICAL\x1b[0m] Mancano CLIENT_ID o DISCORD_TOKEN nel file .env.");
      return;
    }

    const rest = new REST({ version: "10" }).setToken(token);

    try {
      console.log("[\x1b[34mAPI\x1b[0m] Controllo comandi esistenti su Discord...");
      
      // Recupera i comandi attuali per verificare la presenza di Entry Points (tipo 4)
      const currentCommands = await rest.get(Routes.applicationCommands(clientID));
      const entryPointCommands = currentCommands.filter(cmd => cmd.type === 4);

      let finalCommands = [...client.commandArry];

      // Protezione Entry Point: se un Entry Point esiste su Discord ma non nel nostro array locale, lo preserviamo
      if (entryPointCommands.length > 0) {
        for (const ep of entryPointCommands) {
          const existsLocally = finalCommands.find(c => c.name === ep.name);
          if (!existsLocally) {
            console.log(`[\x1b[33mPROTECTION\x1b[0m] Preservato Entry Point command: ${ep.name}`);
            finalCommands.push(ep);
          }
        }
      }

      console.log("[\x1b[34mAPI\x1b[0m] Sincronizzazione comandi GLOBALI...");
      await rest.put(Routes.applicationCommands(clientID), {
        body: finalCommands,
      });
      console.log(`[\x1b[32mAPI\x1b[0m] Successo: ${finalCommands.length} comandi sincronizzati.`);
    } catch (error) {
      console.error("[\x1b[31mAPI ERROR\x1b[0m]", error?.message || String(error));
      if (error.message.includes("Entry Point")) {
        console.error("[\x1b[31mTIP\x1b[0m] Discord richiede la presenza del comando Entry Point nelle attività. Assicurati di non averlo eliminato dal Developer Portal.");
      }
    }
  };
};
