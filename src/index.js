const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const { Client, GatewayIntentBits, Events } = require('discord.js');
const { classifyIntent } = require('./ai/gemini');
const { executeAction } = require('./db/executor');
const { buildResultEmbed } = require('./utils/embeds');

// ─── Validate environment ──────────────────────────────────────
const requiredEnv = ['DISCORD_TOKEN', 'DISCORD_CHANNEL_ID', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'GEMINI_API_KEY'];
for (const key of requiredEnv) {
  if (!process.env[key]) {
    console.error(`❌ Missing environment variable: ${key}`);
    process.exit(1);
  }
}

const CHANNEL_ID = process.env.DISCORD_CHANNEL_ID;

// ─── Discord Client ────────────────────────────────────────────
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

// ─── Bot Ready ─────────────────────────────────────────────────
client.once(Events.ClientReady, (c) => {
  console.log(`✅ Bot is online as ${c.user.tag}`);
  console.log(`📡 Listening in channel: ${CHANNEL_ID}`);
});

// ─── Message Handler ───────────────────────────────────────────
client.on(Events.MessageCreate, async (message) => {
  // Ignore bot messages
  if (message.author.bot) return;

  // Only respond in the designated channel
  if (message.channel.id !== CHANNEL_ID) return;

  // Ignore messages that start with common prefixes (to avoid interference)
  if (message.content.startsWith('!') || message.content.startsWith('/')) return;

  const userMessage = message.content.trim();
  if (!userMessage) return;

  // Show typing indicator
  await message.channel.sendTyping();

  try {
    console.log(`📩 Message from ${message.author.tag}: "${userMessage}"`);

    // Step 1: Classify intent with Gemini AI
    const intent = await classifyIntent(userMessage);
    console.log('🤖 AI classified:', JSON.stringify(intent, null, 2));

    // Step 2: Execute the database action
    const result = await executeAction(intent);
    console.log('📊 Result:', result.message);

    // Step 3: Build and send the rich embed response
    const embed = buildResultEmbed(result);
    await message.reply({ embeds: [embed] });

  } catch (error) {
    console.error('❌ Error processing message:', error);
    await message.reply({
      embeds: [
        buildResultEmbed({
          success: false,
          type: 'error',
          message: `❌ เกิดข้อผิดพลาด: ${error.message}`,
        }),
      ],
    });
  }
});

// ─── Error handling ────────────────────────────────────────────
client.on(Events.Error, (error) => {
  console.error('Discord client error:', error);
});

process.on('unhandledRejection', (error) => {
  console.error('Unhandled promise rejection:', error);
});

// ─── Login ─────────────────────────────────────────────────────
client.login(process.env.DISCORD_TOKEN);
