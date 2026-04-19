import { NextRequest } from 'next/server'
import Groq from 'groq-sdk'
import { bot } from '@/lib/bot'
import { createServerClient } from '@/lib/supabase/server'

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

export async function GET(request: NextRequest) {
  // Защита: Vercel Cron шлёт Authorization header, для ручного теста — ?secret=
  const cronSecret = process.env.CRON_SECRET
  const authHeader = request.headers.get('authorization')
  const querySecret = new URL(request.url).searchParams.get('secret')

  const isAuthorized =
    authHeader === `Bearer ${cronSecret}` || querySecret === cronSecret

  if (!isAuthorized) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createServerClient()

  // 1. Берём всех пользователей с подключённым Telegram
  const { data: telegramUsers, error: usersError } = await supabase
    .from('telegram_users')
    .select('chat_id, user_id')

  if (usersError || !telegramUsers?.length) {
    return Response.json({ ok: true, processed: 0, message: 'No connected users' })
  }

  let processed = 0

  for (const { chat_id, user_id } of telegramUsers) {
    try {
      // 2. Заметки: в тесте — все, в prod — старше 7 дней
      const isTest = new URL(request.url).searchParams.get('test') === 'true'
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
      let query = supabase
        .from('notes')
        .select('content, type, tags, created_at')
        .eq('user_id', user_id)
        .order('created_at', { ascending: false })
        .limit(20)
      if (!isTest) query = query.lt('created_at', sevenDaysAgo)
      const { data: notes } = await query

      if (!notes || notes.length === 0) continue

      // 3. Группируем по тегам
      const tagMap: Record<string, string[]> = {}
      for (const note of notes) {
        for (const tag of note.tags ?? []) {
          if (!tagMap[tag]) tagMap[tag] = []
          tagMap[tag].push(note.content.slice(0, 200))
        }
      }

      const topClusters = Object.entries(tagMap)
        .sort((a, b) => b[1].length - a[1].length)
        .slice(0, 3)

      // Если тегов нет — берём просто первые заметки
      let context: string
      if (topClusters.length === 0) {
        context = notes
          .slice(0, 5)
          .map((n, i) => `[${i + 1}] ${n.content.slice(0, 200)}`)
          .join('\n\n')
      } else {
        context = topClusters
          .map(([tag, contents]) => `Тема "${tag}" (${contents.length} заметок):\n${contents.join('\n')}`)
          .join('\n\n')
      }

      // 4. Groq генерирует дайджест
      const completion = await groq.chat.completions.create({
        model: 'llama-3.3-70b-versatile',
        messages: [
          {
            role: 'user',
            content: `Ты помощник MindForge. Пользователь накопил знания, но не применил их.
На основе заметок ниже предложи 2-3 конкретных действия.
Будь краток. Пиши по-русски. Используй эмодзи.

${context}`,
          },
        ],
        max_tokens: 500,
      })

      const digest = completion.choices[0]?.message?.content
      if (!digest) continue

      // 5. Отправляем в Telegram
      const message = `📚 *Дайджест MindForge*\n\nУ тебя ${notes.length} заметок, которые ждут применения:\n\n${digest}`

      await bot.api.sendMessage(chat_id, message, { parse_mode: 'Markdown' })
      processed++
    } catch (err) {
      console.error(`[weekly-digest] Failed for user ${user_id}:`, err)
    }
  }

  return Response.json({ ok: true, processed })
}
