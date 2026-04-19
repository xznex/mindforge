'use server'

import { auth } from '@clerk/nextjs/server'
import { randomBytes } from 'crypto'
import { createServerClient } from '@/lib/supabase/server'

export async function generateTelegramToken(): Promise<string> {
  const { userId } = await auth()
  if (!userId) throw new Error('Не авторизован')

  const token = randomBytes(16).toString('hex')
  const supabase = createServerClient()

  const { error } = await supabase
    .from('telegram_link_tokens')
    .insert({ token, user_id: userId })

  if (error) throw new Error('Ошибка при создании токена: ' + error.message)

  return token
}

export async function getTelegramConnectionStatus(): Promise<boolean> {
  const { userId } = await auth()
  if (!userId) return false

  const supabase = createServerClient()
  const { data } = await supabase
    .from('telegram_users')
    .select('chat_id')
    .eq('user_id', userId)
    .single()

  return !!data
}
