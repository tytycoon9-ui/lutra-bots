// Bot offert par Lutra Team (lutra-team.com). Libre d'utilisation et de modification.

require("dotenv").config({ quiet: true });
const { ActivityType, Client, EmbedBuilder, Events, GatewayIntentBits, InteractionContextType, MessageFlags, PermissionFlagsBits,
  SlashCommandBuilder } = require("discord.js");

const TOKEN = process.env.DISCORD_TOKEN || "";
const WELCOME_CHANNEL_ID = process.env.WELCOME_CHANNEL_ID || "";
const AUTO_ROLE_ID = process.env.AUTO_ROLE_ID || "";
const WELCOME_MESSAGE = process.env.WELCOME_MESSAGE || "Bienvenue {membre} sur **{serveur}** ! Tu es notre {nombre}e membre.";
const LEAVE_MESSAGE = process.env.LEAVE_MESSAGE || "";

if (!TOKEN) {
  console.error("DISCORD_TOKEN manquant : ajoute-le dans le fichier .env");
  process.exit(1);
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers],
  presence: { activities: [{ name: "lutra", type: ActivityType.Custom, state: "Hébergé sur lutra-team.com" }] },
});

const render = (template, member) => template
  .replaceAll("{membre}", `<@${member.id}>`)
  .replaceAll("{nom}", member.displayName)
  .replaceAll("{serveur}", member.guild.name)
  .replaceAll("{nombre}", String(member.guild.memberCount));

const welcomeChannel = (guild) => {
  const channel = WELCOME_CHANNEL_ID ? guild.channels.cache.get(WELCOME_CHANNEL_ID) : guild.systemChannel;
  return channel && channel.isTextBased() ? channel : null;
};

const welcomeEmbed = (member) => new EmbedBuilder()
  .setDescription(render(WELCOME_MESSAGE, member))
  .setColor(0xe8691c)
  .setThumbnail(member.displayAvatarURL())
  .setFooter({ text: "Bot hébergé gratuitement sur lutra-team.com" });

const commands = [
  new SlashCommandBuilder()
    .setName("bienvenue-test")
    .setDescription("Affiche le message de bienvenue comme si tu venais d'arriver")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setContexts(InteractionContextType.Guild),
];

client.once(Events.ClientReady, async (c) => {
  console.log(`Connecté en tant que ${c.user.tag} sur ${c.guilds.cache.size} serveur(s).`);
  try {
    const synced = await c.application.commands.set(commands.map((cmd) => cmd.toJSON()));
    console.log(`${synced.size} commande(s) synchronisée(s).`);
  } catch (err) {
    console.error(`Synchronisation des commandes impossible : ${err.message}`);
  }
});

client.on(Events.GuildMemberAdd, async (member) => {
  const channel = welcomeChannel(member.guild);
  if (channel) {
    await channel.send({ content: `<@${member.id}>`, embeds: [welcomeEmbed(member)] })
      .catch(() => console.error(`Je n'ai pas le droit d'écrire dans #${channel.name}.`));
  }
  if (AUTO_ROLE_ID) {
    await member.roles.add(AUTO_ROLE_ID, "Rôle automatique à l'arrivée")
      .catch(() => console.error("Impossible de donner le rôle automatique : place mon rôle au-dessus de lui."));
  }
});

client.on(Events.GuildMemberRemove, async (member) => {
  if (!LEAVE_MESSAGE) return;
  const channel = welcomeChannel(member.guild);
  if (channel) await channel.send(render(LEAVE_MESSAGE, member)).catch(() => {});
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand() || interaction.commandName !== "bienvenue-test") return;
  await interaction.reply({ embeds: [welcomeEmbed(interaction.member)], flags: MessageFlags.Ephemeral });
});

client.login(TOKEN).catch((err) => {
  if (err.message && err.message.includes("disallowed intents")) {
    console.error("Active « Server Members Intent » dans le portail développeur Discord (onglet Bot), puis redémarre.");
  } else {
    console.error("Token refusé par Discord : vérifie DISCORD_TOKEN dans le fichier .env");
  }
  process.exit(1);
});
