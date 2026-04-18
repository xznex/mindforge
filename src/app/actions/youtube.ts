'use server'

import { auth } from '@clerk/nextjs/server'
import { revalidatePath } from 'next/cache'
import { createServerClient } from '@/lib/supabase/server'

export async function saveYoutubeNote(url: string, summary: string, tags: string[]) {
  const { userId } = await auth()
  if (!userId) throw new Error('Не авторизован')

  if (!summary.trim()) throw new Error('Саммари не может быть пустым')

  const content = `YouTube: ${url}\n\n${summary.trim()}`

  const supabase = createServerClient()

  const { error } = await supabase
    .from('notes')
    .insert({
      user_id: userId,
      content,
      type: 'youtube',
      tags,
    })

  if (error) throw new Error('Ошибка при сохранении: ' + error.message)

  revalidatePath('/dashboard')
}
