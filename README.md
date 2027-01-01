# District 365 roleplay bot

A Discord.js v14 bot with roleplay slash commands, private support tickets, staff reports, verification, welcomes, and administrator moderation commands.

## Setup

1. Create a Discord application and bot, then invite it with the `bot` and `applications.commands` scopes. Grant the permissions the bot needs to create/manage channels, manage roles, ban members, send messages, embed links, and add reactions.
2. Enable the **Server Members Intent** and **Message Content Intent** under the application's Bot settings. These are needed for welcome messages and the `Uzar` / `.ban` / `.warn` message handlers.
3. Set `DISCORD_TOKEN` in the hosting environment. Optionally set `GUILD_ID` to your server ID for immediate command registration there. On startup, the bot automatically registers commands to `GUILD_ID`, or to every server it has joined when `GUILD_ID` is omitted. If it is not in any servers, it registers commands globally, which can take up to an hour to appear.
4. Install dependencies and start the bot:

   ```sh
   npm install
   npm start
   ```

For manual command registration, also set `CLIENT_ID` and run `npm run deploy-commands`.

## Features

- Roleplay slash commands: `/me`, `/do`, `/scene`, `/character`, `/roll`, `/coinflip`, `/try`, `/eightball`, `/911`, `/radio`, `/poll`, `/serverinfo`, `/userinfo`, and `/avatar`.
- An administrator can run `/ticket panel` to post the five-type ticket selector. Tickets are created under category `1588334318537670779`, named `<type>-<user ID>`, and visible to their opener and support role `1587912775005638676`. Only support staff (or administrators) can claim or close tickets.
- Administrators can run `/gamereport`, `/rankreport`, or `/bugreport`. The modal collects the reporter, target, description, and an optional proof image URL; the submitted report is posted in the command's channel. Discord modals cannot accept file attachments, so proof must be supplied as a URL.
- An administrator can run `/verifypanel`. Members with unverified role `1588355416662736956` receive verified role `1587913212316221560` when they click Verify.
- New-member welcomes are sent to `1588333208561524767`.
- Administrators can use `.ban <user ID or mention>` and `.warn <user ID or mention> <reason>`.
- Messages containing `Uzar` receive the Uzar Studios invite embed.

The configured server, role, and channel IDs must exist in the bot's server. The bot also needs permission to manage the relevant roles and channels, and its highest role must be above roles it assigns.
