const { GoogleGenerativeAI } = require('@google/generative-ai');
const { SYSTEM_PROMPT } = require('./system-prompt');

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const model = genAI.getGenerativeModel({
  model: 'gemini-2.0-flash',
  generationConfig: {
    responseMimeType: 'application/json',
    temperature: 0.1,
  },
});

/**
 * Classify user intent and extract structured data using Gemini
 * Supports both text messages and images (multimodal)
 * @param {string} userMessage - The user's natural language message
 * @param {Buffer|null} imageBuffer - Optional image buffer for OCR
 * @param {string|null} mimeType - Optional mime type for the image
 * @returns {Promise<object>} Structured action object
 */
async function classifyIntent(userMessage, imageBuffer = null, mimeType = null) {
  const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD
  const now = new Date().toISOString();

  // Construct parts for Gemini
  const parts = [{ text: `Current date: ${today}\nCurrent datetime: ${now}\n\nUser message: "${userMessage || 'Process this document'}"` }];

  // Add image if provided
  if (imageBuffer && mimeType) {
    parts.push({
      inlineData: {
        data: imageBuffer.toString('base64'),
        mimeType: mimeType
      }
    });
  }

  try {
    const chat = model.startChat({
      history: [
        {
          role: 'user',
          parts: [{ text: SYSTEM_PROMPT }],
        },
        {
          role: 'model',
          parts: [{ text: 'Understood. I will interpret user messages and images, then return structured JSON for database operations on patients, appointments, inventory, and expenses tables. If an image is provided, I will perform OCR and extract relevant details.' }],
        },
      ],
    });

    const result = await chat.sendMessage(parts);
    const responseText = result.response.text();

    // Parse the JSON response
    const parsed = JSON.parse(responseText);

    // Replace "TODAY" placeholders with actual date
    const json = JSON.parse(
      JSON.stringify(parsed).replace(/"TODAY"/g, `"${today}"`)
    );

    return json;
  } catch (error) {
    console.error('Gemini classification error:', error.message);
    return {
      clarification_needed: true,
      message: 'ขออภัย ไม่สามารถประมวลผลคำสั่งหรือรูปภาพได้ กรุณาลองใหม่อีกครั้ง\n(Sorry, I could not process the command or image. Please try again.)',
    };
  }
}

module.exports = { classifyIntent };
