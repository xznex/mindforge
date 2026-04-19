import { NextRequest } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import Groq from 'groq-sdk'
import { getEmbedding } from '@/lib/embeddings'
import { createServerClient } from '@/lib/supabase/server'

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

type MatchedNote = {
  id: string
  content: string
  type: string
  tags: string[]
  created_at: string
  similarity: number
}

export async function POST(request: NextRequest) {
  const { userId } = await auth()
  if (!userId) {
    return new Response(JSON.stringify({ error: 'Не авторизован' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  let message: string
  try {
    const body = await request.json()
    message = body.message
  } catch {
    return new Response(JSON.stringify({ error: 'Неверный формат запроса' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  if (!message?.trim()) {
    return new Response(JSON.stringify({ error: 'Вопрос не может быть пустым' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  // 1. Получить embedding вопроса
  let queryEmbedding: number[]
  try {
    queryEmbedding = await getEmbedding(message.trim())
  } catch (err) {
    console.error('[chat] getEmbedding failed:', err)
    return new Response(
      JSON.stringify({ error: 'Ошибка при обработке вопроса. Попробуйте снова.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // 2. Найти похожие заметки через pgvector
  const supabase = createServerClient()
  const { data: sources, error: searchError } = await supabase.rpc('match_notes', {
    query_embedding: queryEmbedding,
    match_count: 5,
    filter_user_id: userId,
  })

  if (searchError) {
    return new Response(
      JSON.stringify({ error: 'Ошибка поиска по базе знаний: ' + searchError.message }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }

  const matchedNotes = (sources as MatchedNote[]) ?? []

  // 3. Собрать контекст из найденных заметок
  let systemPrompt: string
  let contextForHeaders: { id: string; preview: string }[]

  if (matchedNotes.length === 0) {
    systemPrompt = `Ты AI-ассистент MindForge. У пользователя пока нет заметок по этой теме.
Скажи об этом и предложи добавить заметки через дашборд.`
    contextForHeaders = []
  } else {
    const context = matchedNotes
      .map((note, i) => `[${i + 1}] ${note.content}`)
      .join('\n\n---\n\n')

    systemPrompt = `Ты AI-ассистент MindForge. Отвечай на вопросы пользователя, опираясь ТОЛЬКО на его заметки ниже.
Ссылайся на источники как [1], [2] и т.д. Если в заметках нет ответа — честно скажи об этом.
Отвечай на русском языке.

Заметки пользователя:
${context}`

    contextForHeaders = matchedNotes.map(note => ({
      id: note.id,
      preview: note.content.slice(0, 150),
    }))
  }

  // 4. Стримить ответ Groq
  let groqStream: Awaited<ReturnType<typeof groq.chat.completions.create>>
  try {
    groqStream = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      stream: true,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: message.trim() },
      ],
    })
  } catch {
    return new Response(
      JSON.stringify({ error: 'Ошибка AI. Попробуйте снова.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }

  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder()
      try {
        for await (const chunk of groqStream) {
          const text = chunk.choices[0]?.delta?.content ?? ''
          if (text) controller.enqueue(encoder.encode(text))
        }
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'X-Sources': encodeURIComponent(JSON.stringify(contextForHeaders)),
    },
  })
}
