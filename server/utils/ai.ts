import Anthropic from '@anthropic-ai/sdk'

let _anthropic: Anthropic | null = null

export function useAnthropic() {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw createError({ statusCode: 503, statusMessage: 'ANTHROPIC_API_KEY is not configured' })
  }
  if (!_anthropic) _anthropic = new Anthropic()
  return _anthropic
}

/** Extract the first top-level JSON object from model output text. */
export function extractJson<T>(text: string): T {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start === -1 || end === -1 || end <= start) {
    throw createError({ statusCode: 502, statusMessage: 'AI response did not contain JSON' })
  }
  try {
    return JSON.parse(text.slice(start, end + 1)) as T
  } catch {
    throw createError({ statusCode: 502, statusMessage: 'AI response JSON could not be parsed' })
  }
}

export function textFromResponse(response: Anthropic.Message): string {
  if (response.stop_reason === 'refusal') {
    throw createError({ statusCode: 502, statusMessage: 'AI declined to answer this request' })
  }
  return response.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map(b => b.text)
    .join('')
}
