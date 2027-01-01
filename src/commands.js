import {
  PermissionFlagsBits,
  SlashCommandBuilder,
} from 'discord.js';

const adminOnly = (command) =>
  command
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setDMPermission(false);

export const commands = [
  new SlashCommandBuilder()
    .setName('me')
    .setDescription('Describe an action your character is doing.')
    .addStringOption((option) =>
      option
        .setName('action')
        .setDescription('Your character’s action')
        .setMaxLength(1000)
        .setRequired(true),
    ),
  new SlashCommandBuilder()
    .setName('do')
    .setDescription('Describe something happening in the roleplay.')
    .addStringOption((option) =>
      option.setName('description').setDescription('What happens').setMaxLength(1000).setRequired(true),
    ),
  new SlashCommandBuilder()
    .setName('scene')
    .setDescription('Set the scene for your roleplay.')
    .addStringOption((option) =>
      option.setName('title').setDescription('Scene title').setMaxLength(256).setRequired(true),
    )
    .addStringOption((option) =>
      option.setName('description').setDescription('Describe the scene').setMaxLength(4000).setRequired(true),
    ),
  new SlashCommandBuilder()
    .setName('character')
    .setDescription('Share your roleplay character details.')
    .addStringOption((option) =>
      option.setName('name').setDescription('Character name').setMaxLength(256).setRequired(true),
    )
    .addIntegerOption((option) =>
      option
        .setName('age')
        .setDescription('Character age')
        .setMinValue(1)
        .setMaxValue(999)
        .setRequired(true),
    )
    .addStringOption((option) =>
      option.setName('bio').setDescription('Short character biography').setMaxLength(500),
    ),
  new SlashCommandBuilder()
    .setName('roll')
    .setDescription('Roll a number between 1 and your chosen maximum.')
    .addIntegerOption((option) =>
      option
        .setName('sides')
        .setDescription('Maximum roll (default 100)')
        .setMinValue(2)
        .setMaxValue(1000000),
    ),
  new SlashCommandBuilder().setName('coinflip').setDescription('Flip a coin.'),
  new SlashCommandBuilder()
    .setName('try')
    .setDescription('Try an action with a random outcome.')
    .addStringOption((option) =>
      option.setName('action').setDescription('What you are trying').setMaxLength(1000).setRequired(true),
    ),
  new SlashCommandBuilder()
    .setName('eightball')
    .setDescription('Ask the magic 8-ball a question.')
    .addStringOption((option) =>
      option.setName('question').setDescription('Your question').setMaxLength(1000).setRequired(true),
    ),
  new SlashCommandBuilder()
    .setName('911')
    .setDescription('Post an in-character emergency call in this channel.')
    .addStringOption((option) =>
      option.setName('message').setDescription('What is happening?').setMaxLength(4000).setRequired(true),
    ),
  new SlashCommandBuilder()
    .setName('radio')
    .setDescription('Send an in-character radio message.')
    .addStringOption((option) =>
      option.setName('message').setDescription('Your radio message').setMaxLength(4000).setRequired(true),
    ),
  new SlashCommandBuilder()
    .setName('poll')
    .setDescription('Create a simple two-choice poll.')
    .addStringOption((option) =>
      option.setName('question').setDescription('Poll question').setMaxLength(256).setRequired(true),
    )
    .addStringOption((option) =>
      option.setName('option_one').setDescription('First choice').setMaxLength(1000).setRequired(true),
    )
    .addStringOption((option) =>
      option.setName('option_two').setDescription('Second choice').setMaxLength(1000).setRequired(true),
    ),
  new SlashCommandBuilder()
    .setName('serverinfo')
    .setDescription('Show information about this server.'),
  new SlashCommandBuilder()
    .setName('userinfo')
    .setDescription('Show information about a server member.')
    .addUserOption((option) =>
      option.setName('user').setDescription('Member to look up'),
    ),
  new SlashCommandBuilder()
    .setName('avatar')
    .setDescription('Show a member’s avatar.')
    .addUserOption((option) =>
      option.setName('user').setDescription('Member whose avatar to show'),
    ),
  adminOnly(
    new SlashCommandBuilder()
      .setName('ticket')
      .setDescription('Manage the server ticket panel.')
      .addSubcommand((subcommand) =>
        subcommand.setName('panel').setDescription('Post the ticket panel in this channel.'),
      ),
  ),
  adminOnly(
    new SlashCommandBuilder()
      .setName('verifypanel')
      .setDescription('Post the member verification panel in this channel.'),
  ),
  adminOnly(
    new SlashCommandBuilder()
      .setName('gamereport')
      .setDescription('Submit a report about a member during a game.'),
  ),
  adminOnly(
    new SlashCommandBuilder()
      .setName('rankreport')
      .setDescription('Submit a report about a staff member or rank.'),
  ),
  adminOnly(
    new SlashCommandBuilder()
      .setName('bugreport')
      .setDescription('Submit a report about a bot or game bug.'),
  ),
].map((command) => command.toJSON());

export const reportTypes = {
  gamereport: {
    title: 'Game Report',
    targetLabel: 'User reporting',
    targetPlaceholder: 'Discord username or user ID',
  },
  rankreport: {
    title: 'Rank Report',
    targetLabel: 'Staff member you are reporting',
    targetPlaceholder: 'Staff username or user ID',
  },
  bugreport: {
    title: 'Bug Report',
    targetLabel: 'Bug or issue',
    targetPlaceholder: 'Briefly identify the bug',
  },
};
