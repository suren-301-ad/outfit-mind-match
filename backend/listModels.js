require('dotenv').config();
const { ModelsClient } = require('@google/generative-ai');

async function listModels() {
  try {
    const client = new ModelsClient({ apiKey: process.env.GEMINI_API_KEY });
    const response = await client.listModels();
    console.log('Available models:');
    response.models.forEach((model) => {
      console.log(`- ${model.name} (supported methods: ${model.supportedMethods.join(', ')})`);
    });
  } catch (error) {
    console.error('Error listing models:', error);
  }
}

listModels();
