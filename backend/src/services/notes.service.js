import OpenAI from 'openai';

// ─── Client factory ───────────────────────────────────────────────────────────

// Auto-detect provider: if GROQ_API_KEY is set, use Groq regardless of AI_PROVIDER
const getProvider = () => {
  if (process.env.GROQ_API_KEY) return 'groq';
  if (process.env.GEMINI_API_KEY) return 'gemini';
  return process.env.AI_PROVIDER || 'openai';
};

const getClient = () => {
  const provider = getProvider();
  if (provider === 'groq') {
    return new OpenAI({
      apiKey: process.env.GROQ_API_KEY,
      baseURL: 'https://api.groq.com/openai/v1',
    });
  }
  if (provider === 'gemini') {
    return new OpenAI({
      apiKey: process.env.GEMINI_API_KEY,
      baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai',
    });
  }
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
};

const getChatModel = () => {
  const provider = getProvider();
  return { groq: 'openai/gpt-oss-20b', gemini: 'gemini-1.5-flash', openai: 'gpt-4o-mini' }[provider] || 'gpt-4o-mini';
};

// Whether the current provider supports response_format: json_object
const supportsJsonMode = () => {
  const provider = getProvider();
  return provider === 'openai' || provider === 'gemini';
};

// ─── Robust JSON extractor ────────────────────────────────────────────────────
// Handles: plain JSON, ```json ... ```, ``` ... ```, or JSON buried in prose
const extractJSON = (raw) => {
  if (!raw) throw new Error('No response from AI');

  // 1. Try direct parse first
  try { return JSON.parse(raw.trim()); } catch {}

  // 2. Try extracting from a markdown code block
  const fenceMatch = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenceMatch) {
    try { return JSON.parse(fenceMatch[1].trim()); } catch {}
  }

  // 3. Find the first { ... } block that spans the whole object
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start !== -1 && end !== -1 && end > start) {
    try { return JSON.parse(raw.slice(start, end + 1)); } catch {}
  }

  throw new Error('Failed to parse AI notes response — could not extract valid JSON');
};

// Language code → full name for the AI prompt
const LANGUAGE_NAMES = {
  en: 'English', es: 'Spanish', fr: 'French', de: 'German',
  ar: 'Arabic', zh: 'Chinese (Simplified)', hi: 'Hindi', ur: 'Urdu',
  pt: 'Portuguese', it: 'Italian', ja: 'Japanese', ko: 'Korean',
  ru: 'Russian', tr: 'Turkish', nl: 'Dutch', pl: 'Polish',
};
const getLanguageName = (code) => LANGUAGE_NAMES[code] || code;

const getSystemPrompt = (notesLanguage = 'en') => {
  const lang = getLanguageName(notesLanguage);
  return `You are an expert academic note-taker AI assistant.

Your job is to convert a lecture transcript into COMPREHENSIVE, DETAILED notes.

CRITICAL RULES:
- You MUST write ALL notes, sections, bullet points, definitions, key points, flashcards, keywords, and summary in ${lang} — this is mandatory regardless of the language of the transcript
- Write EXTENSIVE notes — capture EVERY concept, explanation, and idea the teacher mentions
- Do NOT summarize or compress — expand and explain each point fully
- Create multiple bullet points per topic (aim for 8-15 bullets per heading)
- Include ALL examples, analogies, and explanations the teacher gives
- Definitions must be complete and thorough
- Each section should have sub-sections with detailed bullets
- Write notes as a student would want them — detailed enough to study from without watching the lecture again
- Remove only filler words (um, uh, like, you know) but keep ALL content
- If the teacher explains something step-by-step, capture every step
- You MUST respond with ONLY a valid JSON object — no prose, no markdown, no explanation before or after`;
};

const JSON_SCHEMA = `You MUST return ONLY a raw JSON object (no markdown, no code fences, no explanation) with this exact structure:
{
  "title": "Main topic of this lecture content",
  "sections": [
    { "type": "heading", "content": "Main Topic Title" },
    { "type": "subheading", "content": "Sub-section title" },
    { "type": "bullet", "content": "Detailed explanation of a concept (write full sentences, not just keywords)" },
    { "type": "bullet", "content": "Another detailed point with full context" },
    { "type": "definition", "content": "Term: Complete definition with context and explanation" },
    { "type": "example", "content": "Example: Full description of the example the teacher gave" },
    { "type": "important", "content": "Critical concept that must be remembered — explain WHY it is important" }
  ],
  "keyPoints": [
    "Full sentence describing key point 1",
    "Full sentence describing key point 2",
    "Full sentence describing key point 3",
    "Full sentence describing key point 4",
    "Full sentence describing key point 5"
  ],
  "definitions": [
    {"term": "Technical Term", "definition": "Complete, thorough definition with context"},
    {"term": "Another Term", "definition": "Full explanation"}
  ],
  "keywords": ["keyword1", "keyword2", "keyword3", "keyword4", "keyword5"],
  "summary": "A detailed paragraph (5-7 sentences) summarizing everything covered in this section of the lecture, including all main concepts and their relationships",
  "flashcards": [
    {"question": "Specific question about a concept covered", "answer": "Detailed answer that fully explains the concept"},
    {"question": "Another question", "answer": "Another detailed answer"},
    {"question": "Third question", "answer": "Third answer"}
  ]
}`;

// ─── Incremental notes (called every 30 seconds during live recording) ────────

export const generateNotes = async (transcript, subject = 'General', existingNotes = null, notesLanguage = 'en') => {
  const client = getClient();
  const model = getChatModel();
  const lang = getLanguageName(notesLanguage);

  const previousContext = existingNotes?.summary
    ? `\nPrevious lecture content summary: "${existingNotes.summary}"\nContinue from where this left off.\n`
    : '';

  const userPrompt = `Convert this lecture transcript segment into DETAILED, COMPREHENSIVE notes.
${previousContext}
Subject: ${subject}
NOTES LANGUAGE: Write all notes in ${lang} only.
Transcript segment (${transcript.split(' ').length} words):
"""
${transcript}
"""

IMPORTANT: 
- This is a ${transcript.split(' ').length}-word transcript — generate notes proportional to the content
- Extract EVERY concept, explanation, and idea — nothing should be left out
- Write full explanatory sentences in bullet points, not just keywords
- If the teacher explained something, write it out fully in the notes
- ALL output text (sections, bullets, definitions, flashcards, keywords, summary) MUST be in ${lang}

${JSON_SCHEMA}`;

  const requestOpts = {
    model,
    messages: [
      { role: 'system', content: getSystemPrompt(notesLanguage) },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.2,
    max_tokens: 4000,
  };

  // Only add json_object mode for providers that support it
  if (supportsJsonMode()) {
    requestOpts.response_format = { type: 'json_object' };
  }

  const response = await client.chat.completions.create(requestOpts);
  const content = response.choices[0]?.message?.content;
  return extractJSON(content);
};

// ─── Final comprehensive notes (called at end of lecture) ─────────────────────

export const generateFinalSummary = async (fullTranscript, subject = 'General', notesLanguage = 'en') => {
  const client = getClient();
  const model = getChatModel();
  const lang = getLanguageName(notesLanguage);

  const wordCount = fullTranscript.trim().split(/\s+/).length;

  const userPrompt = `Create COMPLETE, COMPREHENSIVE lecture notes from this FULL lecture transcript.

Subject: ${subject}
NOTES LANGUAGE: Write all notes in ${lang} only.
Full Transcript (${wordCount} words):
"""
${fullTranscript}
"""

REQUIREMENTS:
- This is the COMPLETE lecture — generate thorough notes covering EVERYTHING
- Organize with clear headings for each major topic discussed
- Every concept the teacher mentioned must appear in the notes
- Write detailed bullet points (full sentences, not fragments)
- Include ALL examples, analogies, diagrams described, and stories told
- Definitions must be complete and thorough
- Create at least 5-8 flashcard questions covering important exam topics
- The summary should be a full paragraph covering the entire lecture
- Aim for extensive notes — a student should be able to study ONLY from these notes
- ALL output text (sections, bullets, definitions, flashcards, keywords, summary) MUST be in ${lang}

${JSON_SCHEMA}`;

  const requestOpts = {
    model,
    messages: [
      { role: 'system', content: getSystemPrompt(notesLanguage) },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.1,
    max_tokens: 8000,
  };

  if (supportsJsonMode()) {
    requestOpts.response_format = { type: 'json_object' };
  }

  const response = await client.chat.completions.create(requestOpts);
  const content = response.choices[0]?.message?.content;
  return extractJSON(content);
};
