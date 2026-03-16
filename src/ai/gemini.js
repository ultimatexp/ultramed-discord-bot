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
 * @param {string} userMessage - The user's natural language message
 * @returns {Promise<object>} Structured action object
 */
async function classifyIntent(userMessage) {
  const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD
  const now = new Date().toISOString();

  const prompt = `Current date: ${today}\nCurrent datetime: ${now}\n\nUser message: "${userMessage}"`;

  try {
    const chat = model.startChat({
      history: [
        {
          role: 'user',
          parts: [{ text: SYSTEM_PROMPT }],
        },
        {
          role: 'model',
          parts: [{ text: 'Understood. I will interpret user messages and return structured JSON for database operations on patients, appointments, inventory, and expenses tables.' }],
        },
      ],
    });

    const result = await chat.sendMessage(prompt);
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
      message: 'ขออภัย ไม่สามารถเข้าใจคำสั่งได้ กรุณาลองใหม่อีกครั้ง\n(Sorry, I could not understand the command. Please try again.)',
    };
  }
}

module.exports = { classifyIntent };
