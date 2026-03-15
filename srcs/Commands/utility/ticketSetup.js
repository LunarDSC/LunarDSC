const { SlashCommandBuilder, EmbedBuilder, ChannelType, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits } = require('discord.js')
const tkSetup = require('../../../database/tkSchemaSetup')
const color = require('../../../config/config')

module.exports = {
    data: new SlashCommandBuilder()
    .setName('tk-setup')
    .setDescription('Setup a ticket system for your server.')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addChannelOption(o => o.setName('ticket-channel').setDescription('The channel where ticket will be created.').setRequired(true).addChannelTypes(ChannelType.GuildText))
    .addRoleOption(o => o.setName('role-staff').setDescription('The role that will be able to see tickets.').setRequired(true))
    .addStringOption(o => o.setName('ticket-type').setDescription('Whether tickets will be sent as butotns or modal').addChoices({name: 'Modal', value: 'modal'}, {name: 'Button', value: 'button'}).setRequired(true)),
    userPermissions: [PermissionFlagsBits.Administrator],
    botPermissions: [],
    async execute (interaction, client) {
        try {
            const {options, guild} = interaction

            const staff = options.getRole('role-staff')
            const tkchannel = options.getChannel('ticket-channel')
            const tktype = options.getString('ticket-type')

            await interaction.deferReply({ ephemeral: true})

            const buttonCreateEmbed = new EmbedBuilder()
            .setTitle('Ticket System')
            .setDescription('Click the button below to create a ticket.')
            .setColor(color.green)
            .setFooter({text: 'Support Tickets'})
            .setTimestamp()

            

            const ticketSetupEmbed = new EmbedBuilder()
            .setTitle('Ticket System Setup')
            .setColor(color.darkgreen)
            .setDescription('Ticket system setup complete with the following setting:')
            .addFields(
                {name: 'Ticket channel', value: `${tkchannel}`, inline: true},
                {name: 'Staff Role', value: `${staff}`, inline: true},
                {name: 'Ticket type', value: `${tktype}`, inline: true}
            )
            .setTimestamp()


            const openButton = new ActionRowBuilder().addComponents([
                new ButtonBuilder()
                .setCustomId('TicketBtn')
                .setLabel('Open a ticket')
                .setStyle(ButtonStyle.Secondary)
            ])

            let setupTk = await tkSetup.findOne({ ticketChannelID: tkchannel.id })

            if (setupTk) {
                return await interaction.editReply({
                    content: 'This channel is already setup as a ticket channel'
                })
            } else {
                setupTk = await tkSetup.create({
                    guildID: guild.id,
                    ticketChannelID: tkchannel.id,
                    staffRoleID: staff.id,
                    ticketType: tktype
                })

                await setupTk.save().catch(err => console.log(err))
            }

            if (tktype === 'button') {
                await tkchannel.send({
                    embeds: [buttonCreateEmbed],
                    components: [openButton]
                })
            } 
            
            return await interaction.editReply({
                embeds: [ticketSetupEmbed]
            })
        } catch (err) {
            console.log(err)
        }
    }
}