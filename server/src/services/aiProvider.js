function getAIConfig() {
  const { AI_API_KEY, AI_MODEL, AI_API_URL } = process.env;
  if (!AI_API_KEY) {
    const error = new Error('AI services are not configured. Add AI_API_KEY to the server environment.');
    error.statusCode = 503;
    throw error;
  }
  return {
    key: AI_API_KEY,
    model: AI_MODEL || 'gpt-4o-mini',
    url: AI_API_URL || 'https://api.openai.com/v1/chat/completions',
  };
}

async function createCompletion(messages, options = {}) {
  const config = getAIConfig();
  const response = await fetch(config.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: config.model,
      messages,
      temperature: options.temperature ?? 0.3,
      max_tokens: options.maxTokens ?? 700,
      ...(options.responseFormat ? { response_format: options.responseFormat } : {}),
    }),
    signal: AbortSignal.timeout(30000),
  });

  if (!response.ok) {
    const error = new Error(`AI provider request failed (${response.status}). Check AI_API_URL, AI_MODEL and credentials.`);
    error.statusCode = response.status === 401 ? 503 : 502;
    throw error;
  }

  const result = await response.json();
  const content = result.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    const error = new Error('AI provider returned an empty response.');
    error.statusCode = 502;
    throw error;
  }
  return content.trim();
}

module.exports = { createCompletion };
