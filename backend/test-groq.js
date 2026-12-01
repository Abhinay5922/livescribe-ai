/**
 * Quick test to verify Groq API is working correctly.
 * Run with: node test-groq.js
 */
import dotenv from 'dotenv';
dotenv.config();
import OpenAI from 'openai';

const client = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: 'https://api.groq.com/openai/v1',
});

console.log('🔍 Testing Groq API...\n');

// Test 1: LLaMA chat (notes generation)
console.log('Test 1: LLaMA-3 Chat (Notes Generation)');
try {
  const res = await client.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    messages: [
      {
        role: 'user',
        content: 'Generate a JSON note from this lecture snippet: "Today we learn about photosynthesis. Plants use sunlight to convert CO2 and water into glucose." Return: {"title":"...","keyPoints":["..."],"summary":"..."}',
      },
    ],
    response_format: { type: 'json_object' },
    max_tokens: 200,
    temperature: 0.3,
  });

  const result = JSON.parse(res.choices[0].message.content);
  console.log('✅ LLaMA-3 working!');
  console.log('   Title:', result.title);
  console.log('   Key points:', result.keyPoints?.length, 'found');
  console.log('   Tokens used:', res.usage?.total_tokens);
} catch (err) {
  console.log('❌ LLaMA-3 failed:', err.message);
}

console.log();

// Test 2: Check Whisper model availability
console.log('Test 2: Whisper Model Check');
try {
  const models = await client.models.list();
  const whisper = models.data.find((m) => m.id.includes('whisper'));
  if (whisper) {
    console.log('✅ Whisper available:', whisper.id);
  } else {
    console.log('⚠️  Whisper model not listed (but may still work for transcription)');
  }
} catch (err) {
  console.log('⚠️  Could not list models:', err.message);
}

console.log('\n🎉 Groq API test complete!');
console.log('👉 Now run: npm run dev (in backend folder)');
console.log('👉 And run: npm run dev (in frontend folder)');
