import OpenAI from 'openai';

const getClient = () => {
  const provider = process.env.AI_PROVIDER || 'openai';
  if (provider === 'groq') {
    return new OpenAI({
      apiKey: process.env.GROQ_API_KEY,
      baseURL: 'https://api.groq.com/openai/v1',
    });
  }
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
};

const getModel = () => {
  const provider = process.env.AI_PROVIDER || 'openai';
  return provider === 'groq' ? 'whisper-large-v3-turbo' : 'whisper-1';
};

/**
 * Transcribe an audio buffer using Whisper.
 * Accepts WAV (preferred), MP3, MP4, MPEG, MPGA, M4A, OGG, WEBM.
 * WAV is the most reliable format — always self-contained with proper headers.
 */
export const transcribeAudio = async (audioBuffer, filename = 'audio.wav', language = 'en') => {
  const client = getClient();
  const model = getModel();

  // Detect MIME type from filename extension
  const ext = filename.split('.').pop()?.toLowerCase() || 'wav';
  const mimeTypes = {
    wav: 'audio/wav',
    mp3: 'audio/mpeg',
    mp4: 'audio/mp4',
    m4a: 'audio/m4a',
    ogg: 'audio/ogg',
    webm: 'audio/webm',
    mpeg: 'audio/mpeg',
    mpga: 'audio/mpeg',
  };
  const mimeType = mimeTypes[ext] || 'audio/wav';

  console.log(`Transcribing: ${filename} | ${(audioBuffer.length / 1024).toFixed(1)}KB | model: ${model}`);

  const file = new File([audioBuffer], filename, { type: mimeType });

  const opts = {
    file,
    model,
    response_format: 'verbose_json',
  };

  if (language && language !== 'auto') {
    opts.language = language;
  }

  const response = await client.audio.transcriptions.create(opts);

  const text = response.text?.trim() || '';
  console.log(`Transcription result: "${text.substring(0, 100)}${text.length > 100 ? '...' : ''}" (${text.split(' ').length} words)`);

  const segments = (response.segments || []).map((seg, idx) => ({
    text: seg.text?.trim() || '',
    start: seg.start || 0,
    end: seg.end || 0,
    order: idx,
  }));

  return {
    text,
    segments,
    language: response.language || language,
    duration: response.duration || 0,
  };
};
