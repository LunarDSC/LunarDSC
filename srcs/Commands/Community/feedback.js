const { SlashCommandBuilder, EmbedBuilder } = require('discord.js')
const config = require('../../../config/config.json')
const image = require('../../../config/image.json')

module.exports = {
    data: new SlashCommandBuilder()
    .setName('feedback')
    .setDescription('feedback per i prodotti comprati')
    .addStringOption(s => s.setName('id').setDescription('id del ordine'))
    .addStringOption(s => s.setName('commento').setDescription('Descrivi la tua esperienza per migliorare il sistema'))
    .addStringOption(s => s.setName('valutazione').setDescription('metti da 1 a 5 stelle')),

    async execute (interaction, client) {
        const {options, guild, user, channel} = interaction


        const id = options.getString('id')
        const value = options.getString('valutazione')
        const com = options.getString('commento') | "Nulla"

        const embed = new EmbedBuilder()
        .setTitle('FeedBack')
        .setColor(config.acq)
        .setImage(image.fs)
        .addFields(
            {
                name: 'Ordine:',
                value: `${id}`
            },
            {
                name: 'Commento:',
                value: `${com}`
            },
            {
                name: 'Valutazione:',
                value: `${value}/5🌟`
            }
        )
        .setTimestamp()
        .setThumbnail(image.f)



        channel.send({ embeds: [embed]})
    }
}