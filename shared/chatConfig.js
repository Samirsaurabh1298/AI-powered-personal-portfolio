// Single source of truth for the Groq model used by the edge function and the dev client.
// llama-3.3-70b-versatile was retired by Groq on 2026-08-16.
export const GROQ_MODEL = 'openai/gpt-oss-120b'
// gpt-oss is a reasoning model: keep reasoning short so replies stream quickly and
// reasoning tokens don't eat the max_tokens budget.
export const GROQ_REASONING_EFFORT = 'low'
