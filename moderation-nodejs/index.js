// Bot offert par Lutra Team (lutra-team.com). Libre d'utilisation et de modification.

require("dotenv").config({ quiet: true });
const fs = require("node:fs");
const { ActivityType, Client, EmbedBuilder, Events, GatewayIntentBits, InteractionContextType, MessageFlags, PermissionFlagsBits,
  SlashCommandBuilder } = require("discord.js");

const TOKEN = process.env.DISCORD_TOKEN || "";
const LOG_CHANNEL_ID = process.env.LOG_CHANNEL_ID || "";
const WARNINGS_FILE = "avertissements.json";
const UNITS = { m: 60, h: 3600, j: 86400, d: 86400 };

if (!TOKEN) {
  console.error("DISCORD_TOKEN manquant : ajoute-le dans le fichier .env");
  process.exit(1);
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
  presence: { activities: [{ name: "lutra", type: ActivityType.Custom, state: "Hébergé sur lutra-team.com" }] },
});

const loadWarnings = () => {
  try { return JSON.parse(fs.readFileSync(WARNINGS_FILE, "utf8")); } catch { return {}; }
};
const saveWarnings = (data) => fs.writeFileSync(WARNINGS_FILE, JSON.stringify(data, null, 2));

const parseDuration = (text) => {
  const match = /^(\d+)([mhjd])$/.exec(text.trim().toLowerCase());
  if (!match) return null;
  const seconds = Number(match[1]) * UNITS[match[2]];
  return seconds > 0 && seconds <= 28 * 86400 ? seconds * 1000 : null;
};

const log = async (guild, title, moderator, target, reason, color = 0xe8691c) => {
  const channel = LOG_CHANNEL_ID ? guild.channels.cache.get(LOG_CHANNEL_ID) : null;
  if (!channel || !channel.isTextBased()) return;
  const embed = new EmbedBuilder().setTitle(title).setColor(color).setTimestamp()
    .setFooter({ text: "Bot hébergé gratuitement sur lutra-team.com" });
  if (target) embed.addFields({ name: "Membre", value: `${target.tag ?? target.user?.tag} (${target.id})` });
  embed.addFields({ name: "Par", value: moderator.tag });
  if (reason) embed.addFields({ name: "Raison", value: reason.slice(0, 1000) });
  await channel.send({ embeds: [embed] }).catch(() => {});
};

const canAct = (interaction, member) => {
  const { guild, member: author } = interaction;
  if (member.id === guild.ownerId || member.id === author.id) return false;
  if (author.id !== guild.ownerId && member.roles.highest.position >= author.roles.highest.position) return false;
  return member.roles.highest.position < guild.members.me.roles.highest.position;
};

const deny = (interaction, text) => interaction.reply({ content: text, flags: MessageFlags.Ephemeral });

const member = (o, desc) => o.setName("membre").setDescription(desc).setRequired(true);
const reason = (o) => o.setName("raison").setDescription("La raison");
const commands = [
  new SlashCommandBuilder().setName("clear").setDescription("Supprime les derniers messages du salon")
    .addIntegerOption((o) => o.setName("nombre").setDescription("Nombre de messages (1 à 100)").setMinValue(1).setMaxValue(100).setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  new SlashCommandBuilder().setName("kick").setDescription("Expulse un membre du serveur")
    .addUserOption((o) => member(o, "Le membre à expulser")).addStringOption(reason)
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),
  new SlashCommandBuilder().setName("ban").setDescription("Bannit un membre du serveur")
    .addUserOption((o) => member(o, "Le membre à bannir")).addStringOption(reason)
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),
  new SlashCommandBuilder().setName("unban").setDescription("Lève le bannissement d'un utilisateur")
    .addStringOption((o) => o.setName("identifiant").setDescription("L'identifiant Discord de l'utilisateur").setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),
  new SlashCommandBuilder().setName("mute").setDescription("Rend un membre muet pendant un temps donné")
    .addUserOption((o) => member(o, "Le membre à rendre muet"))
    .addStringOption((o) => o.setName("duree").setDescription("Durée : 10m, 2h, 1j (28j maximum)").setRequired(true))
    .addStringOption(reason)
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
  new SlashCommandBuilder().setName("unmute").setDescription("Rend la parole à un membre")
    .addUserOption((o) => member(o, "Le membre concerné"))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
  new SlashCommandBuilder().setName("avertir").setDescription("Donne un avertissement à un membre")
    .addUserOption((o) => member(o, "Le membre à avertir"))
    .addStringOption((o) => o.setName("raison").setDescription("La raison").setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
  new SlashCommandBuilder().setName("avertissements").setDescription("Affiche les avertissements d'un membre")
    .addUserOption((o) => member(o, "Le membre concerné"))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
].map((c) => c.setContexts(InteractionContextType.Guild).toJSON());

const handlers = {
  async clear(i) {
    await i.deferReply({ flags: MessageFlags.Ephemeral });
    const deleted = await i.channel.bulkDelete(i.options.getInteger("nombre"), true);
    await i.editReply(`${deleted.size} message(s) supprimé(s).`);
    await log(i.guild, `${deleted.size} messages supprimés dans #${i.channel.name}`, i.user);
  },
  async kick(i) {
    const target = i.options.getMember("membre");
    const why = i.options.getString("raison") || "Aucune raison donnée";
    if (!target || !canAct(i, target)) return deny(i, "Tu ne peux pas expulser ce membre (rôle trop haut, ou toi-même).");
    await target.kick(`${i.user.tag} : ${why}`);
    await i.reply(`${target.user.tag} a été expulsé. Raison : ${why}`);
    await log(i.guild, "Expulsion", i.user, target, why);
  },
  async ban(i) {
    const target = i.options.getMember("membre");
    const why = i.options.getString("raison") || "Aucune raison donnée";
    if (!target || !canAct(i, target)) return deny(i, "Tu ne peux pas bannir ce membre (rôle trop haut, ou toi-même).");
    await target.ban({ reason: `${i.user.tag} : ${why}` });
    await i.reply(`${target.user.tag} a été banni. Raison : ${why}`);
    await log(i.guild, "Bannissement", i.user, target, why, 0xc4382f);
  },
  async unban(i) {
    const id = i.options.getString("identifiant").trim();
    if (!/^\d+$/.test(id)) return deny(i, "Donne l'identifiant numérique de l'utilisateur.");
    const user = await i.guild.bans.remove(id, `Par ${i.user.tag}`).catch(() => null);
    if (!user) return deny(i, "Cet utilisateur n'est pas banni.");
    await i.reply(`${user.tag} n'est plus banni.`);
    await log(i.guild, "Débannissement", i.user, user);
  },
  async mute(i) {
    const target = i.options.getMember("membre");
    const text = i.options.getString("duree");
    const ms = parseDuration(text);
    const why = i.options.getString("raison") || "Aucune raison donnée";
    if (!ms) return deny(i, "Durée invalide. Exemples : 10m, 2h, 1j (28j maximum).");
    if (!target || !canAct(i, target)) return deny(i, "Tu ne peux pas rendre ce membre muet.");
    await target.timeout(ms, `${i.user.tag} : ${why}`);
    await i.reply(`<@${target.id}> est muet pendant ${text}. Raison : ${why}`);
    await log(i.guild, `Mute (${text})`, i.user, target, why);
  },
  async unmute(i) {
    const target = i.options.getMember("membre");
    if (!target) return deny(i, "Membre introuvable.");
    await target.timeout(null, `Par ${i.user.tag}`);
    await i.reply(`<@${target.id}> peut de nouveau parler.`);
    await log(i.guild, "Fin du mute", i.user, target);
  },
  async avertir(i) {
    const target = i.options.getUser("membre");
    const why = i.options.getString("raison").slice(0, 300);
    const data = loadWarnings();
    const key = `${i.guild.id}:${target.id}`;
    (data[key] ||= []).push({ raison: why, par: i.user.tag, date: new Date().toLocaleString("fr-BE") });
    saveWarnings(data);
    await i.reply(`<@${target.id}> a reçu un avertissement (${data[key].length} au total). Raison : ${why}`);
    await log(i.guild, `Avertissement n°${data[key].length}`, i.user, target, why);
    await target.send(`Tu as reçu un avertissement sur **${i.guild.name}** : ${why}`).catch(() => {});
  },
  async avertissements(i) {
    const target = i.options.getUser("membre");
    const items = loadWarnings()[`${i.guild.id}:${target.id}`] || [];
    if (!items.length) return deny(i, `${target.tag} n'a aucun avertissement.`);
    const lines = items.slice(-15).map((w, n) => `**${n + 1}.** ${w.raison} · ${w.par} · ${w.date}`);
    const embed = new EmbedBuilder().setTitle(`Avertissements de ${target.tag}`).setDescription(lines.join("\n")).setColor(0xe8691c);
    await i.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  },
};

client.once(Events.ClientReady, async (c) => {
  console.log(`Connecté en tant que ${c.user.tag} sur ${c.guilds.cache.size} serveur(s).`);
  try {
    const synced = await c.application.commands.set(commands);
    console.log(`${synced.size} commande(s) synchronisée(s).`);
  } catch (err) {
    console.error(`Synchronisation des commandes impossible : ${err.message}`);
  }
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand() || !handlers[interaction.commandName]) return;
  try {
    await handlers[interaction.commandName](interaction);
  } catch (err) {
    console.error(`Erreur sur /${interaction.commandName} : ${err.message}`);
    const text = err.code === 50013 ? "Il me manque une permission pour faire ça (ou mon rôle est trop bas)." : "Une erreur est survenue.";
    const reply = { content: text, flags: MessageFlags.Ephemeral };
    if (interaction.deferred || interaction.replied) await interaction.followUp(reply).catch(() => {});
    else await interaction.reply(reply).catch(() => {});
  }
});

client.login(TOKEN).catch(() => {
  console.error("Token refusé par Discord : vérifie DISCORD_TOKEN dans le fichier .env");
  process.exit(1);
});
