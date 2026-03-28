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

const axios = require('axios');
const { toAvif } = require('./utils/image');
const { uploadDocument } = require('./db/storage');

// ─── Message Handler ───────────────────────────────────────────
client.on(Events.MessageCreate, async (message) => {
  // Ignore bot messages
  if (message.author.bot) return;

  // Only respond in the designated channel
  if (message.channel.id !== CHANNEL_ID) return;

  // Ignore messages that start with common prefixes (to avoid interference)
  if (message.content.startsWith('!') || message.content.startsWith('/')) return;

  const userMessage = message.content.trim();
  const attachment = message.attachments.first();
  
  if (!userMessage && !attachment) return;

  // Show typing indicator
  await message.channel.sendTyping();

  try {
    let imageBuffer = null;
    let mimeType = null;
    let storageUrl = null;

    // Handle Image Attachment (OCR)
    if (attachment && attachment.contentType?.startsWith('image/')) {
      console.log(`📸 Image received: ${attachment.name}`);
      
      // Download image
      const response = await axios.get(attachment.url, { responseType: 'arraybuffer' });
      imageBuffer = Buffer.from(response.data);
      mimeType = attachment.contentType;

      // Note: We'll upload AFTER Gemini so we can associate it with the record if needed,
      // but the user wants it saved in AVIF.
    }

    console.log(`📩 Processing message from ${message.author.tag}`);

    // Step 1: Classify intent (and OCR if image exists)
    const intent = await classifyIntent(userMessage, imageBuffer, mimeType);
    console.log('🤖 AI classified:', JSON.stringify(intent, null, 2));

    // Step 2: If it was an image, compress to AVIF and upload to storage
    if (imageBuffer) {
      try {
        console.log('📦 Compressing to AVIF...');
        const avifBuffer = await toAvif(imageBuffer);
        const fileName = `${Date.now()}-${attachment.name.split('.')[0] || 'doc'}.avif`;
        
        console.log('⬆️ Uploading to Supabase Storage...');
        storageUrl = await uploadDocument(avifBuffer, fileName, 'image/avif');
        
        // Add storage reference to intent if it's a create/update action
        if (intent.action === 'CREATE' || intent.action === 'UPDATE') {
          intent.data = { ...intent.data, document_url: storageUrl };
        }
      } catch (err) {
        console.error('⚠️ Image storage failed, continuing with record only:', err.message);
      }
    }

    // Step 3: Execute the database action
    const result = await executeAction(intent);
    
    // Append storage URL to message if available
    if (storageUrl) {
      result.message += `\n📄 บันทึกไฟล์เรียบร้อย: [เปิดไฟล์](${storageUrl})`;
    }
    
    console.log('📊 Result:', result.message);

    // Step 4: Build and send the rich embed response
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
