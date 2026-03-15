const { SlashCommandBuilder, PermissionFlagsBits} = require('discord.js')
const tkschema = require('../../../database/tkSchema')

module.exports = {
    data: new SlashCommandBuilder()
    .setName('tk-remove-member')
    .setDescription('Remove a member to a ticket.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageThreads)
    .addUserOption(o => o.setName('user').setDescription('The member to remove to the ticket.').setRequired(true)),
    userPermissions: [PermissionFlagsBits.ManageThreads],
    botPermissions: [],
    async execute (interaction, client) {
        try {
            const {channel, options, guild} = interaction

            const users = options.getUser('user')

            await interaction.deferReply();

            const ticket = await tkschema.findOne({
                guildID: guild.id,
                ticketChannelID: channel.id,
                closed: false
            })

            if (!ticket) {
                return await interaction.editReply({
                    content: 'This channel is not a ticket channel.'
                })
            }

            const memberExistisInServer = guild.members.cache.find(mbr => mbr.id === users.id)
            if (!memberExistisInServer) {
                return await interaction.editReply({
                    content: 'The member you specified is not in the server.'
                })
            }

            const threads = await channel.members.fetch(users.id).catch(err => {
                console.log(err)
            })

            if (threads) {
                return await interaction.editReply({
                    content: 'The member you specified is already in the ticket.'
                })
            }

            await tkschema.findOneAndUpgrade({
                guildID: guild.id,
                ticketChannelID: channel.id,
                closed: false
            },
        {
            $pull: {
                membersAdded: users.id,
            }
        })
        ticket.save()

            await channel.members.cache.remove(users.id)

            await interaction.editReply({
                content: `Successfully remove ${users} from the ticket.`, ephemeral: true
            })
        } catch (error) {
            console.log(error)
        }
    }
}