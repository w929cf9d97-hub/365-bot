import 'dotenv/config';
import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  Client,
  EmbedBuilder,
  Events,
  GatewayIntentBits,
  ModalBuilder,
  PermissionFlagsBits,
  Routes,
  StringSelectMenuBuilder,
  TextInputBuilder,
  TextInputStyle,
} from 'discord.js';
import { commands, reportTypes } from './commands.js';

const IDS = {
  ticketCategory: '1588334318537670779',
  supportRole: '1587912775005638676',
  welcomeChannel: '1588333208561524767',
  unverifiedRole: '1588355416662736956',
  verifiedRole: '1587913212316221560',
};

const TICKET_TYPES = [
  { label: 'Partnership', value: 'partnership', description: 'Partnership requests' },
  { label: 'Support', value: 'support', description: 'Get help from the support team' },
  { label: 'Appeal', value: 'appeal', description: 'Submit an appeal' },
  { label: 'Rank Transfer', value: 'rank-transfer', description: 'Request a rank transfer' },
  { label: 'Retirement', value: 'retirement', description: 'Submit a retirement request' },
];

const COLORS = {
  blue: 0x3498db,
  green: 0x2ecc71,
  red: 0xe74c3c,
  gold: 0xf1c40f,
};

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

function isAdministrator(member) {
  return member?.permissions?.has?.(PermissionFlagsBits.Administrator) ?? false;
}

function hasSupportAccess(interaction) {
  const roles = interaction.member?.roles;
  return (
    interaction.memberPermissions?.has(PermissionFlagsBits.Administrator) === true ||
    roles?.cache?.has(IDS.supportRole) === true ||
    (Array.isArray(roles) && roles.includes(IDS.supportRole))
  );
}

function errorEmbed(title, description) {
  return new EmbedBuilder().setColor(COLORS.red).setTitle(title).setDescription(description);
}

function ticketPanel() {
  const embed = new EmbedBuilder()
    .setColor(COLORS.blue)
    .setTitle('District 365 Support')
    .setDescription('Choose a ticket type below to open a private ticket with our team.');
  const menu = new StringSelectMenuBuilder()
    .setCustomId('ticket:create')
    .setPlaceholder('Select a ticket type')
    .addOptions(TICKET_TYPES);
  return {
    embeds: [embed],
    components: [new ActionRowBuilder().addComponents(menu)],
  };
}

function ticketControls(claimedBy = null) {
  const claimButton = new ButtonBuilder()
    .setCustomId('ticket:claim')
    .setLabel(claimedBy ? `Claimed by ${claimedBy}` : 'Claim ticket')
    .setStyle(ButtonStyle.Primary)
    .setDisabled(Boolean(claimedBy));
  const closeButton = new ButtonBuilder()
    .setCustomId('ticket:close')
    .setLabel('Close ticket')
    .setStyle(ButtonStyle.Danger);
  return [new ActionRowBuilder().addComponents(claimButton, closeButton)];
}

function ticketDetails(channel) {
  const match = channel.topic?.match(/ticket-owner:(\d+);ticket-type:([\w-]+)(?:;claimed:(\d+))?/);
  return match
    ? { ownerId: match[1], type: match[2], claimedBy: match[3] ?? null }
    : null;
}

function reportModal(type, reporter) {
  const report = reportTypes[type];
  const modal = new ModalBuilder()
    .setCustomId(`report:${type}`)
    .setTitle(report.title);

  const target = new TextInputBuilder()
    .setCustomId('target')
    .setLabel(report.targetLabel)
    .setPlaceholder(report.targetPlaceholder)
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMaxLength(100);
  const reason = new TextInputBuilder()
    .setCustomId('reason')
    .setLabel('What they did wrong')
    .setPlaceholder('Describe what happened')
    .setStyle(TextInputStyle.Paragraph)
    .setRequired(true)
    .setMaxLength(1000);
  const proof = new TextInputBuilder()
    .setCustomId('proof')
    .setLabel('Proof image URL (optional)')
    .setPlaceholder('https://example.com/proof.png')
    .setStyle(TextInputStyle.Short)
    .setRequired(false)
    .setMaxLength(500);
  const reporterInput = new TextInputBuilder()
    .setCustomId('reporter')
    .setLabel('Your user')
    .setValue(reporter)
    .setPlaceholder('Your Discord user is added automatically')
    .setStyle(TextInputStyle.Short)
    .setRequired(false)
    .setMaxLength(100);

  modal.addComponents(
    new ActionRowBuilder().addComponents(reporterInput),
    new ActionRowBuilder().addComponents(target),
    new ActionRowBuilder().addComponents(reason),
    new ActionRowBuilder().addComponents(proof),
  );
  return modal;
}

function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

async function handleTicketSelect(interaction) {
  const selectedType = interaction.values[0];
  const ticketType = TICKET_TYPES.find((type) => type.value === selectedType);
  if (!ticketType) {
    await interaction.reply({ content: 'That ticket type is not available.', ephemeral: true });
    return;
  }

  const existing = interaction.guild.channels.cache.find((channel) => {
    const details = channel.type === ChannelType.GuildText && ticketDetails(channel);
    return details?.ownerId === interaction.user.id && details.type === selectedType;
  });
  if (existing) {
    await interaction.reply({
      content: `You already have an open ${ticketType.label.toLowerCase()} ticket: ${existing}.`,
      ephemeral: true,
    });
    return;
  }

  await interaction.deferReply({ ephemeral: true });
  const channel = await interaction.guild.channels.create({
    name: `${selectedType}-${interaction.user.id}`,
    type: ChannelType.GuildText,
    parent: IDS.ticketCategory,
    topic: `ticket-owner:${interaction.user.id};ticket-type:${selectedType}`,
    permissionOverwrites: [
      { id: interaction.guild.id, deny: [PermissionFlagsBits.ViewChannel] },
      {
        id: interaction.user.id,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ReadMessageHistory,
        ],
      },
      {
        id: IDS.supportRole,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ReadMessageHistory,
        ],
      },
    ],
  });

  await channel.send({
    content: `<@&${IDS.supportRole}> <@${interaction.user.id}>`,
    embeds: [
      new EmbedBuilder()
        .setColor(COLORS.blue)
        .setTitle(`${ticketType.label} Ticket`)
        .setDescription(
          `Hello <@${interaction.user.id}>. Please describe how we can help. A support team member can claim or close this ticket.`,
        ),
    ],
    components: ticketControls(),
    allowedMentions: { roles: [IDS.supportRole], users: [interaction.user.id] },
  });
  await interaction.editReply({ content: `Your ticket has been created: ${channel}` });
}

async function handleTicketButton(interaction) {
  const details = ticketDetails(interaction.channel);
  if (!details) {
    await interaction.reply({ content: 'This channel is not an active ticket.', ephemeral: true });
    return;
  }
  if (!hasSupportAccess(interaction)) {
    await interaction.reply({
      content: 'Only the support team can claim or close tickets.',
      ephemeral: true,
    });
    return;
  }

  if (interaction.customId === 'ticket:claim') {
    if (details.claimedBy) {
      await interaction.reply({ content: 'This ticket has already been claimed.', ephemeral: true });
      return;
    }
    await interaction.channel.setTopic(
      `ticket-owner:${details.ownerId};ticket-type:${details.type};claimed:${interaction.user.id}`,
    );
    await interaction.update({
      components: ticketControls(interaction.user.username),
    });
    await interaction.channel.send(`This ticket was claimed by <@${interaction.user.id}>.`);
    return;
  }

  await interaction.deferReply({ ephemeral: true });
  try {
    await interaction.channel.delete(`Ticket closed by ${interaction.user.tag}`);
    await interaction.editReply({ content: 'Ticket closed.' });
  } catch (error) {
    console.error('Failed to close ticket:', error);
    await interaction.editReply({ content: 'Could not close the ticket. Please check bot permissions.' });
  }
}

async function handleReportSubmit(interaction) {
  const type = interaction.customId.slice('report:'.length);
  const report = reportTypes[type];
  if (!report) {
    await interaction.reply({ content: 'Unknown report type.', ephemeral: true });
    return;
  }

  const reporter = interaction.fields.getTextInputValue('reporter').trim();
  const target = interaction.fields.getTextInputValue('target');
  const reason = interaction.fields.getTextInputValue('reason');
  const proof = interaction.fields.getTextInputValue('proof').trim();
  const embed = new EmbedBuilder()
    .setColor(COLORS.red)
    .setTitle(report.title)
    .addFields(
      { name: 'Your user', value: `${reporter || interaction.user.tag} (${interaction.user.id})` },
      { name: report.targetLabel, value: target },
      { name: 'What they did wrong', value: reason },
    )
    .setTimestamp();

  if (proof && isHttpUrl(proof)) {
    embed.setImage(proof);
  } else if (proof) {
    embed.addFields({ name: 'Proof image URL', value: proof });
  }

  await interaction.channel.send({ embeds: [embed] });
  await interaction.reply({ content: 'Your report has been submitted in this channel.', ephemeral: true });
}

async function handleVerification(interaction) {
  const member = await interaction.guild.members.fetch(interaction.user.id);
  if (!member.roles.cache.has(IDS.unverifiedRole)) {
    await interaction.reply({
      content: 'You do not have the unverified role, so no verification change was made.',
      ephemeral: true,
    });
    return;
  }

  await interaction.deferReply({ ephemeral: true });
  await member.roles.add(IDS.verifiedRole, 'Member completed server verification');
  await member.roles.remove(IDS.unverifiedRole, 'Member completed server verification');
  await interaction.editReply({ content: 'You are verified!' });
  try {
    await interaction.user.send(`You have verified in the server ${interaction.guild.name}! Make sure to read the rules.`);
  } catch (error) {
    console.warn(`Could not DM verified user ${interaction.user.id}:`, error.message);
  }
}

async function handleSlashCommand(interaction) {
  const { commandName } = interaction;

  if (
    ['ticket', 'verifypanel', ...Object.keys(reportTypes)].includes(commandName) &&
    !interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)
  ) {
    await interaction.reply({ content: 'Only server administrators can use this command.', ephemeral: true });
    return;
  }

  if (reportTypes[commandName]) {
    await interaction.channel.send({
      embeds: [
        new EmbedBuilder()
          .setColor(COLORS.gold)
          .setTitle(`${reportTypes[commandName].title} form`)
          .setDescription(`A report form was opened by ${interaction.user}. The submitted report will be posted in this channel.`),
      ],
    });
    await interaction.showModal(reportModal(commandName, `${interaction.user.tag} (${interaction.user.id})`));
    return;
  }

  if (commandName === 'ticket') {
    if (interaction.options.getSubcommand() === 'panel') {
      await interaction.channel.send(ticketPanel());
      await interaction.reply({ content: 'Ticket panel posted.', ephemeral: true });
    }
    return;
  }

  if (commandName === 'verifypanel') {
    const embed = new EmbedBuilder()
      .setColor(COLORS.green)
      .setTitle('Server Verification')
      .setDescription('Press the button below to verify and access the server.');
    const button = new ButtonBuilder()
      .setCustomId('verification:verify')
      .setLabel('Verify')
      .setStyle(ButtonStyle.Success);
    await interaction.channel.send({
      embeds: [embed],
      components: [new ActionRowBuilder().addComponents(button)],
    });
    await interaction.reply({ content: 'Verification panel posted.', ephemeral: true });
    return;
  }

  if (commandName === 'me' || commandName === 'do') {
    const text = interaction.options.getString(commandName === 'me' ? 'action' : 'description', true);
    const description = commandName === 'me' ? `*${text}*` : `**${text}**`;
    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(COLORS.blue)
          .setDescription(`${description}\n— ${interaction.user}`),
      ],
    });
    return;
  }

  if (commandName === 'scene') {
    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(COLORS.gold)
          .setTitle(interaction.options.getString('title', true))
          .setDescription(interaction.options.getString('description', true))
          .setFooter({ text: `Scene set by ${interaction.user.username}` }),
      ],
    });
    return;
  }

  if (commandName === 'character') {
    const bio = interaction.options.getString('bio');
    const embed = new EmbedBuilder()
      .setColor(COLORS.blue)
      .setTitle(interaction.options.getString('name', true))
      .addFields(
        { name: 'Age', value: String(interaction.options.getInteger('age', true)), inline: true },
        { name: 'Player', value: interaction.user.toString(), inline: true },
      );
    if (bio) embed.setDescription(bio);
    await interaction.reply({ embeds: [embed] });
    return;
  }

  if (commandName === 'roll') {
    const sides = interaction.options.getInteger('sides') ?? 100;
    const result = Math.floor(Math.random() * sides) + 1;
    await interaction.reply(`${interaction.user} rolled **${result}** (1-${sides}).`);
    return;
  }

  if (commandName === 'coinflip') {
    await interaction.reply(`${interaction.user} flipped **${Math.random() < 0.5 ? 'Heads' : 'Tails'}**.`);
    return;
  }

  if (commandName === 'try') {
    const action = interaction.options.getString('action', true);
    const outcome = Math.random() < 0.5 ? 'succeeded' : 'failed';
    await interaction.reply(`**${interaction.user.username}** tried to ${action} and ${outcome}.`);
    return;
  }

  if (commandName === 'eightball') {
    const answers = [
      'It is certain.',
      'Without a doubt.',
      'Yes.',
      'Ask again later.',
      'Cannot predict that right now.',
      'Probably not.',
      'My sources say no.',
    ];
    const question = interaction.options.getString('question', true);
    const answer = answers[Math.floor(Math.random() * answers.length)];
    await interaction.reply({
      embeds: [new EmbedBuilder().setColor(COLORS.blue).setTitle('Magic 8-Ball').addFields(
        { name: 'Question', value: question },
        { name: 'Answer', value: answer },
      )],
    });
    return;
  }

  if (commandName === '911' || commandName === 'radio') {
    const isEmergency = commandName === '911';
    const message = interaction.options.getString('message', true);
    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(isEmergency ? COLORS.red : COLORS.blue)
          .setTitle(isEmergency ? '911 Emergency Call' : 'Radio Transmission')
          .setDescription(message)
          .setFooter({ text: `From ${interaction.user.username}` })
          .setTimestamp(),
      ],
    });
    return;
  }

  if (commandName === 'poll') {
    const question = interaction.options.getString('question', true);
    const first = interaction.options.getString('option_one', true);
    const second = interaction.options.getString('option_two', true);
    const message = await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(COLORS.blue)
          .setTitle(question)
          .setDescription(`1️⃣ ${first}\n2️⃣ ${second}`)
          .setFooter({ text: `Poll by ${interaction.user.username}` }),
      ],
      fetchReply: true,
    });
    await message.react('1️⃣');
    await message.react('2️⃣');
    return;
  }

  if (commandName === 'serverinfo') {
    const guild = interaction.guild;
    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(COLORS.blue)
          .setTitle(guild.name)
          .addFields(
            { name: 'Members', value: String(guild.memberCount), inline: true },
            { name: 'Created', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:D>`, inline: true },
            { name: 'Server ID', value: guild.id },
          )
          .setThumbnail(guild.iconURL()),
      ],
    });
    return;
  }

  if (commandName === 'userinfo') {
    const user = interaction.options.getUser('user') ?? interaction.user;
    const member = await interaction.guild.members.fetch(user.id);
    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(COLORS.blue)
          .setTitle(user.tag)
          .setThumbnail(user.displayAvatarURL())
          .addFields(
            { name: 'User ID', value: user.id, inline: true },
            { name: 'Joined server', value: `<t:${Math.floor(member.joinedTimestamp / 1000)}:D>`, inline: true },
            { name: 'Account created', value: `<t:${Math.floor(user.createdTimestamp / 1000)}:D>`, inline: true },
          ),
      ],
    });
    return;
  }

  if (commandName === 'avatar') {
    const user = interaction.options.getUser('user') ?? interaction.user;
    await interaction.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(COLORS.blue)
          .setTitle(`${user.username}'s avatar`)
          .setImage(user.displayAvatarURL({ size: 1024 })),
      ],
    });
  }
}

async function handleInteraction(interaction) {
  if (interaction.isChatInputCommand()) {
    await handleSlashCommand(interaction);
  } else if (interaction.isModalSubmit() && interaction.customId.startsWith('report:')) {
    await handleReportSubmit(interaction);
  } else if (interaction.isStringSelectMenu() && interaction.customId === 'ticket:create') {
    await handleTicketSelect(interaction);
  } else if (interaction.isButton() && interaction.customId.startsWith('ticket:')) {
    await handleTicketButton(interaction);
  } else if (interaction.isButton() && interaction.customId === 'verification:verify') {
    await handleVerification(interaction);
  }
}

function parseUserId(value) {
  const userId = value?.replace(/[<@!>]/g, '');
  return /^\d{17,20}$/.test(userId ?? '') ? userId : null;
}

async function handlePrefixCommand(message) {
  if (!message.guild || !message.content.startsWith('.')) return;
  const [command, rawUserId, ...args] = message.content.trim().split(/\s+/);
  const normalizedCommand = command.toLowerCase();
  if (!['.ban', '.warn'].includes(normalizedCommand)) return;
  if (!isAdministrator(message.member)) {
    await message.reply('Only server administrators can use this command.');
    return;
  }

  const userId = parseUserId(rawUserId);
  if (!userId) {
    await message.reply(`Usage: ${normalizedCommand} <user ID or mention>${normalizedCommand === '.warn' ? ' <reason>' : ''}`);
    return;
  }

  if (normalizedCommand === '.ban') {
    await message.guild.members.ban(userId, { reason: `Banned by ${message.author.tag}` });
    await message.reply(`Banned user ${userId}.`);
    return;
  }

  const reason = args.join(' ').trim();
  if (!reason) {
    await message.reply('Usage: .warn <user ID or mention> <reason>');
    return;
  }

  const embed = new EmbedBuilder()
    .setColor(COLORS.gold)
    .setTitle('Warning')
    .setDescription(`You were warned in **${message.guild.name}** for: ${reason}`)
    .setFooter({ text: `Moderator: ${message.author.tag}` })
    .setTimestamp();
  let dmSent = true;
  try {
    const user = await client.users.fetch(userId);
    await user.send({ embeds: [embed] });
  } catch (error) {
    dmSent = false;
    console.warn(`Could not DM warned user ${userId}:`, error.message);
  }
  await message.reply({
    embeds: [
      new EmbedBuilder()
        .setColor(COLORS.gold)
        .setTitle('User warned')
        .setDescription(`Warned <@${userId}> for: ${reason}${dmSent ? '' : '\nThe user could not be DMed.'}`)
        .setTimestamp(),
    ],
  });
}

client.on(Events.InteractionCreate, async (interaction) => {
  try {
    await handleInteraction(interaction);
  } catch (error) {
    console.error('Interaction failed:', error);
    if (interaction.isRepliable()) {
      const message = 'Something went wrong while handling that request. Please check the bot permissions and try again.';
      if (interaction.deferred || interaction.replied) {
        await interaction.followUp({ content: message, ephemeral: true }).catch((replyError) => {
          console.error('Could not send interaction error response:', replyError);
        });
      } else {
        await interaction.reply({ content: message, ephemeral: true }).catch((replyError) => {
          console.error('Could not send interaction error response:', replyError);
        });
      }
    }
  }
});

client.on(Events.MessageCreate, async (message) => {
  if (message.author.bot) return;
  try {
    await handlePrefixCommand(message);
    if (message.content.toLowerCase().includes('uzar')) {
      await message.channel.send({
        embeds: [
          new EmbedBuilder()
            .setColor(COLORS.gold)
            .setTitle('Whoa! You just said what I was made from.')
            .setDescription(
              'That’s a nice name.\n\nHere’s Uzar Studios’ server: https://discord.gg/YYpyNUdDmR\nJoin to buy your own bot like this! We also have servers too!',
            ),
        ],
      });
    }
  } catch (error) {
    console.error('Message handling failed:', error);
    if (message.guild) {
      await message.reply('That command could not be completed. Please check the bot permissions and try again.')
        .catch((replyError) => console.error('Could not send message error response:', replyError));
    }
  }
});

client.on(Events.GuildMemberAdd, async (member) => {
  try {
    const channel = await member.guild.channels.fetch(IDS.welcomeChannel);
    if (!channel?.isTextBased()) {
      throw new Error(`Welcome channel ${IDS.welcomeChannel} is missing or not a text channel.`);
    }
    await channel.send({
      embeds: [
        new EmbedBuilder()
          .setColor(COLORS.green)
          .setTitle(`Welcome ${member.user.username} to Districit 365!`)
          .setDescription(`Welcome to the server, ${member}!`)
          .setThumbnail(member.user.displayAvatarURL())
          .setTimestamp(),
      ],
      components: [
        new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId('welcome:member-count')
            .setLabel(`👥 Members: ${member.guild.memberCount}`)
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(true),
        ),
      ],
    });
  } catch (error) {
    console.error(`Could not send welcome message for ${member.user.id}:`, error);
  }
});

client.once(Events.ClientReady, async (readyClient) => {
  console.log(`Ready as ${readyClient.user.tag}.`);
  const guildIds = process.env.GUILD_ID
    ? [process.env.GUILD_ID]
    : [...readyClient.guilds.cache.keys()];
  const targets = guildIds.length
    ? guildIds.map((guildId) => ({
      route: Routes.applicationGuildCommands(readyClient.application.id, guildId),
      label: `guild ${guildId}`,
    }))
    : [{
      route: Routes.applicationCommands(readyClient.application.id),
      label: 'globally',
    }];

  try {
    for (const { route, label } of targets) {
      await readyClient.rest.put(route, { body: commands });
      console.log(`Registered ${commands.length} slash commands ${label}.`);
    }
  } catch (error) {
    console.error('Failed to register slash commands. Check the bot token and application command permissions:', error);
  }
});

if (!process.env.DISCORD_TOKEN) {
  throw new Error('Set DISCORD_TOKEN in the environment or .env file.');
}

await client.login(process.env.DISCORD_TOKEN);
