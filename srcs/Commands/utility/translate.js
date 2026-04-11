const { SlashCommandBuilder, EmbedBuilder } = require("discord.js");
const { translate } = require("@vitalets/google-translate-api");
const color = require("../../../config/config");

// Mappatura dei codici ISO comuni in nomi leggibili
const languageNames = {
  it: "Italiano",
  en: "Inglese",
  fr: "Francese",
  es: "Spagnolo",
  de: "Tedesco",
  ja: "Giapponese",
  ru: "Russo",
  "zh-CN": "Cinese (Semplificato)",
  "zh-TW": "Cinese (Tradizionale)",
  pt: "Portoghese",
  ar: "Arabo",
  ko: "Coreano",
  nl: "Olandese",
  tr: "Turco",
  hi: "Hindi",
  pl: "Polacco",
  sv: "Svedese",
  no: "Norvegese",
  da: "Danese",
  fi: "Finlandese",
  ro: "Rumeno",
  el: "Greco",
  hu: "Ungherese",
  cs: "Ceco",
  sk: "Slovacco",
  uk: "Ucraino",
};

module.exports = {
  data: new SlashCommandBuilder()
    .setName("translate")
    .setDescription("Traduci un testo in un'altra lingua")
    .addStringOption((option) =>
      option
        .setName("testo")
        .setDescription("Il testo da tradurre")
        .setRequired(true)
    )
    .addStringOption((option) =>
      option
        .setName("lingua")
        .setDescription("La lingua di destinazione (default: it)")
        .addChoices(
          { name: "Italiano", value: "it" },
          { name: "Inglese", value: "en" },
          { name: "Francese", value: "fr" },
          { name: "Spagnolo", value: "es" },
          { name: "Tedesco", value: "de" },
          { name: "Giapponese", value: "ja" },
          { name: "Russo", value: "ru" },
          { name: "Cinese", value: "zh-CN" }
        )
    ),

  async execute(interaction) {
    const text = interaction.options.getString("testo");
    const targetLang = interaction.options.getString("lingua") || "it";

    await interaction.deferReply();

    try {
      const res = await translate(text, { to: targetLang });
      const translatedText = res.text;
      
      // Estrai il codice ISO e convertilo in nome leggibile
      // Gestione migliorata: alcuni pacchetti restituiscono res.from.language.iso come stringa o oggetto
      let fromIso = "";
      if (res.from && res.from.language) {
        fromIso = res.from.language.iso || "";
      }
      
      const fromName = fromIso ? (languageNames[fromIso.toLowerCase()] || fromIso.toUpperCase()) : "Sconosciuta";
      
      // Nome leggibile per la lingua di destinazione
      const targetName = languageNames[targetLang] || targetLang.toUpperCase();

      const embed = new EmbedBuilder()
        .setTitle("🌐 Traduttore")
        .setColor(color.blue || "Blue")
        .addFields(
          { name: "📝 Testo Originale", value: `\`\`\`${text}\`\`\`` },
          { name: "✅ Testo Tradotto", value: `\`\`\`${translatedText}\`\`\`` },
          { name: "🌍 Lingua Rilevata", value: `\`${fromName}\``, inline: true },
          { name: "🎯 Lingua Destinazione", value: `\`${targetName}\``, inline: true }
        )
        .setTimestamp()
        .setFooter({ text: "Powered by Google Translate" });

      return interaction.editReply({ embeds: [embed] });
    } catch (error) {
      console.error("Errore traduzione:", error);
      return interaction.editReply({
        content: "❌ Si è verificato un errore durante la traduzione del testo.",
      });
    }
  },
};
