const { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, MessageFlags } = require("discord.js");
const fs = require("fs");
const path = require("path");

async function reloadEvents(client) {
  const baseDir = path.resolve(process.cwd(), "src", "Events");
  if (!fs.existsSync(baseDir)) return { removed: 0, loaded: 0 };
  let removed = 0;
  let loaded = 0;
  const folders = fs.readdirSync(baseDir);
  for (const folder of folders) {
    const folderPath = path.join(baseDir, folder);
    const files = fs.readdirSync(folderPath).filter((f) => f.endsWith(".js"));
    for (const file of files) {
      const fp = path.join(folderPath, file);
      try {
        delete require.cache[require.resolve(fp)];
        const ev = require(fp);
        if (ev?.name) {
          removed += client.removeAllListeners(ev.name);
          loaded++;
        }
      } catch {}
    }
  }
  if (typeof client.HandlerEvent === "function") {
    await client.HandlerEvent();
  }
  return { removed, loaded };
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("reload-advanced")
    .setDescription("Ricarica comandi ed eventi in modo avanzato")
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setDMPermission(false)
    .addStringOption((o) =>
      o
        .setName("mode")
        .setDescription("Seleziona cosa ricaricare")
        .addChoices(
          { name: "all", value: "all" },
          { name: "commands", value: "commands" },
          { name: "events", value: "events" },
          { name: "command", value: "command" }
        )
        .setRequired(true)
    )
    .addStringOption((o) =>
      o
        .setName("name")
        .setDescription("Nome del singolo comando da ricaricare")
        .setRequired(false)
    )
    .addBooleanOption((o) =>
      o
        .setName("register")
        .setDescription("Registra i comandi su Discord")
        .setRequired(false)
    ),

  async execute(interaction, client) {
    const mode = interaction.options.getString("mode");
    const name = interaction.options.getString("name");
    const register = interaction.options.getBoolean("register");

    await interaction.deferReply({ flags: [MessageFlags.Ephemeral] });
    const t0 = Date.now();

    if (mode === "events") {
      const res = await reloadEvents(client);
      const dt = Date.now() - t0;
      return interaction.editReply(
        `Eventi ricaricati: rimossi ${res.removed}, caricati ${res.loaded} in ${dt}ms`
      );
    }

    if (mode === "commands") {
      if (typeof client.HandlerCommand === "function") {
        await client.HandlerCommand();
      }
      const dt = Date.now() - t0;
      return interaction.editReply(`Comandi ricaricati in ${dt}ms`);
    }

    if (mode === "command") {
      if (!name) {
        return interaction.editReply("Specifica il nome del comando con 'name'.");
      }
      if (typeof client.HandlerCommand === "function") {
        await client.HandlerCommand();
      }
      const dt = Date.now() - t0;
      return interaction.editReply(`Comando '${name}' ricaricato in ${dt}ms`);
    }

    if (mode === "all") {
      const ev = await reloadEvents(client);
      if (typeof client.HandlerCommand === "function") {
        await client.HandlerCommand();
      }
      const dt = Date.now() - t0;
      return interaction.editReply(
        `Ricarica completa: eventi rimossi ${ev.removed}, caricati ${ev.loaded}; comandi aggiornati in ${dt}ms`
      );
    }
  },
};

