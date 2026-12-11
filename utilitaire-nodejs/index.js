// Bot offert par Lutra Team (lutra-team.com). Libre d'utilisation et de modification.

require("dotenv").config({ quiet: true });
const { ActivityType, Client, EmbedBuilder, Events, GatewayIntentBits, InteractionContextType, MessageFlags, SlashCommandBuilder } = require("discord.js");

const TOKEN = process.env.DISCORD_TOKEN || "";
const COLOR = 0xe8691c;
const NUMBERS = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣"];
const started = Date.now();

if (!TOKEN) {
  console.error("DISCORD_TOKEN manquant : ajoute-le dans le fichier .env");
  process.exit(1);
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
  presence: { activities: [{ name: "lutra", type: ActivityType.Custom, state: "Hébergé sur lutra-team.com" }] },
});

const footer = (embed) => embed.setFooter({ text: "Bot hébergé gratuitement sur lutra-team.com" });
const stamp = (ms) => `<t:${Math.floor(ms / 1000)}:D> (<t:${Math.floor(ms / 1000)}:R>)`;

const poll = new SlashCommandBuilder().setName("sondage").setDescription("Crée un sondage avec jusqu'à 5 choix")
  .setContexts(InteractionContextType.Guild)
  .addStringOption((o) => o.setName("question").setDescription("La question").setRequired(true));
["Premier", "Deuxième", "Troisième", "Quatrième", "Cinquième"].forEach((label, n) => {
  poll.addStringOption((o) => o.setName(`choix${n + 1}`).setDescription(`${label} choix`));
});

const commands = [
  new SlashCommandBuilder().setName("ping").setDescription("Affiche la latence du bot"),
  new SlashCommandBuilder().setName("userinfo").setDescription("Affiche les informations d'un membre").setContexts(InteractionContextType.Guild)
    .addUserOption((o) => o.setName("membre").setDescription("Le membre (toi par défaut)")),
  new SlashCommandBuilder().setName("serverinfo").setDescription("Affiche les informations du serveur").setContexts(InteractionContextType.Guild),
  new SlashCommandBuilder().setName("avatar").setDescription("Affiche l'avatar d'un membre en grand")
    .addUserOption((o) => o.setName("membre").setDescription("Le membre (toi par défaut)")),
  poll,
].map((c) => c.toJSON());

const handlers = {
  async ping(i) {
    const up = Math.floor((Date.now() - started) / 1000);
    await i.reply(`Pong ! Latence : **${Math.round(client.ws.ping)} ms** · en ligne depuis ${Math.floor(up / 3600)} h ${Math.floor((up % 3600) / 60)} min`);
  },
  async userinfo(i) {
    const m = i.options.getMember("membre") || i.member;
    const roles = m.roles.cache.filter((r) => r.id !== i.guild.id).sort((a, b) => b.position - a.position).map((r) => `<@&${r.id}>`);
    const embed = new EmbedBuilder().setTitle(m.user.tag).setColor(m.displayColor || COLOR).setThumbnail(m.displayAvatarURL())
      .addFields(
        { name: "Identifiant", value: m.id },
        { name: "Compte créé", value: stamp(m.user.createdTimestamp) },
        { name: "Arrivé sur le serveur", value: m.joinedTimestamp ? stamp(m.joinedTimestamp) : "Inconnu" },
        { name: `Rôles (${roles.length})`, value: roles.slice(0, 20).join(" ") || "Aucun" },
      );
    await i.reply({ embeds: [footer(embed)] });
  },
  async serverinfo(i) {
    const g = i.guild;
    const embed = new EmbedBuilder().setTitle(g.name).setColor(COLOR).setThumbnail(g.iconURL())
      .addFields(
        { name: "Propriétaire", value: `<@${g.ownerId}>`, inline: true },
        { name: "Membres", value: String(g.memberCount), inline: true },
        { name: "Salons", value: String(g.channels.cache.size), inline: true },
        { name: "Rôles", value: String(g.roles.cache.size), inline: true },
        { name: "Boosts", value: `${g.premiumSubscriptionCount ?? 0} (niveau ${g.premiumTier})`, inline: true },
        { name: "Créé", value: stamp(g.createdTimestamp) },
      );
    await i.reply({ embeds: [footer(embed)] });
  },
  async avatar(i) {
    const u = i.options.getUser("membre") || i.user;
    const embed = new EmbedBuilder().setTitle(`Avatar de ${u.displayName}`).setColor(COLOR)
      .setImage(u.displayAvatarURL({ size: 1024 }));
    await i.reply({ embeds: [footer(embed)] });
  },
  async sondage(i) {
    const options = [1, 2, 3, 4, 5].map((n) => i.options.getString(`choix${n}`)).filter(Boolean);
    if (options.length === 1) {
      return i.reply({ content: "Donne au moins deux choix, ou aucun pour un sondage oui/non.", flags: MessageFlags.Ephemeral });
    }
    const body = options.length ? options.map((o, n) => `${NUMBERS[n]} ${o}`).join("\n") : "Réponds avec 👍 ou 👎";
    const reactions = options.length ? NUMBERS.slice(0, options.length) : ["👍", "👎"];
    const embed = new EmbedBuilder().setTitle(i.options.getString("question").slice(0, 250)).setDescription(body).setColor(COLOR)
      .setAuthor({ name: `Sondage de ${i.member.displayName}`, iconURL: i.user.displayAvatarURL() });
    const response = await i.reply({ embeds: [footer(embed)], withResponse: true });
    const message = response.resource.message;
    for (const emoji of reactions) await message.react(emoji);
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
    const reply = { content: "Une erreur est survenue.", flags: MessageFlags.Ephemeral };
    if (interaction.deferred || interaction.replied) await interaction.followUp(reply).catch(() => {});
    else await interaction.reply(reply).catch(() => {});
  }
});

client.login(TOKEN).catch(() => {
  console.error("Token refusé par Discord : vérifie DISCORD_TOKEN dans le fichier .env");
  process.exit(1);
});
