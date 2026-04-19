import { webhookCallback } from 'grammy'
import { bot } from '@/lib/bot'
import { createServerClient } from '@/lib/supabase/server'
import { saveTelegramNote } from '@/lib/telegram'

// Хендлеры регистрируются один раз на уровне модуля (не внутри POST).
// На Vercel модуль загружается один раз за cold start — это правильно.

bot.command('start', async (ctx) => {
  const token = ctx.match?.trim()

  if (!token) {
    await ctx.reply(
      'Привет! Чтобы подключить Telegram к MindForge, зайди на сайт и нажми «Подключить Telegram».'
    )
    return
  }

  const supabase = createServerClient()
  const chatId = ctx.chat.id

  const { data: row } = await supabase
    .from('telegram_link_tokens')
    .select('user_id, expires_at')
    .eq('token', token)
    .single()

  if (!row) {
    await ctx.reply('Ссылка недействительна. Попробуй получить новую на сайте.')
    return
  }

  if (new Date(row.expires_at) < new Date()) {
    await ctx.reply('Ссылка устарела (15 минут). Попробуй получить новую на сайте.')
    return
  }

  const { error } = await supabase.from('telegram_users').upsert({
    chat_id: chatId,
    user_id: row.user_id,
    username: ctx.from?.username ?? null,
    connected_at: new Date().toISOString(),
  })

  if (error) {
    await ctx.reply('Ошибка при подключении. Попробуй снова.')
    return
  }

  await supabase.from('telegram_link_tokens').delete().eq('token', token)

  await ctx.reply('Telegram успешно подключён к MindForge! Теперь отправляй сюда ссылки и текст — они сохранятся в твоей базе знаний.')
})

bot.on('message:text', async (ctx) => {
  const chatId = ctx.chat.id
  const text = ctx.message.text

  if (text.startsWith('/')) return

  const supabase = createServerClient()

  const { data: mapping } = await supabase
    .from('telegram_users')
    .select('user_id')
    .eq('chat_id', chatId)
    .single()

  if (!mapping) {
    await ctx.reply(
      'Сначала подключи Telegram на сайте MindForge. Перейди на сайт и нажми «Подключить Telegram».'
    )
    return
  }

  const isYouTube = /youtube\.com\/watch|youtu\.be\//.test(text)
  const noteType = isYouTube ? 'youtube' : 'telegram'
  const content = isYouTube ? `YouTube (из Telegram): ${text}` : text

  try {
    await saveTelegramNote(mapping.user_id, content, noteType)
    await ctx.reply('Сохранено в MindForge!')
  } catch {
    await ctx.reply('Ошибка при сохранении. Попробуй снова.')
  }
})

const handleUpdate = webhookCallback(bot, 'std/http')

export async function POST(request: Request) {
  return handleUpdate(request)
}
