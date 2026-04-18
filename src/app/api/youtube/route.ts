import { NextRequest } from 'next/server'
import Groq from 'groq-sdk'
import { YoutubeTranscript } from 'youtube-transcript'

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

function extractVideoId(url: string): string | null {
  try {
    const parsed = new URL(url)
    if (parsed.hostname === 'youtu.be') {
      return parsed.pathname.slice(1) || null
    }
    if (parsed.hostname.includes('youtube.com')) {
      return parsed.searchParams.get('v')
    }
    return null
  } catch {
    return null
  }
}

export async function POST(request: NextRequest) {
  let url: string
  try {
    const body = await request.json()
    url = body.url
  } catch {
    return new Response(
      JSON.stringify({ error: 'Неверный формат запроса' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    )
  }

  const videoId = extractVideoId(url)
  if (!videoId) {
    return new Response(
      JSON.stringify({ error: 'Неверная ссылка на YouTube' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    )
  }

  let transcriptItems: Awaited<ReturnType<typeof YoutubeTranscript.fetchTranscript>>
  try {
    transcriptItems = await YoutubeTranscript.fetchTranscript(videoId)
  } catch {
    return new Response(
      JSON.stringify({ error: 'Транскрипт недоступен для этого видео. Попробуйте другое.' }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    )
  }

  const transcript = transcriptItems.map(item => item.text).join(' ')

  const prompt = `Вот транскрипт YouTube видео:
---
${transcript}
---

Сделай краткое саммари на русском языке (3-5 абзацев). Объясни главные идеи и ключевые выводы.
Затем на новой строке напиши: ТЕГИ: тег1, тег2, тег3, тег4, тег5
Теги — короткие слова/фразы на русском, отражающие тему. Только теги через запятую, без нумерации и лишнего текста.`

  let groqStream: Awaited<ReturnType<typeof groq.chat.completions.create>>
  try {
    groqStream = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      stream: true,
      messages: [{ role: 'user', content: prompt }],
    })
  } catch {
    return new Response(
      JSON.stringify({ error: 'Ошибка при запросе к AI. Попробуйте снова.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }

  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder()
      try {
        for await (const chunk of groqStream) {
          const text = chunk.choices[0]?.delta?.content ?? ''
          if (text) {
            controller.enqueue(encoder.encode(text))
          }
        }
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
