'use server'

import { auth } from '@clerk/nextjs/server'
import { revalidatePath } from 'next/cache'
import { createServerClient } from '@/lib/supabase/server'

export async function createNote(formData: FormData) {
  const { userId } = await auth()
  if (!userId) throw new Error('Не авторизован')

  const content = formData.get('content') as string
  const tagsRaw = formData.get('tags') as string

  if (!content?.trim()) throw new Error('Содержимое не может быть пустым')

  const tags = tagsRaw
    ? tagsRaw.split(',').map(t => t.trim()).filter(Boolean)
    : []

  const supabase = createServerClient()

  const { error } = await supabase
    .from('notes')
    .insert({ user_id: userId, content: content.trim(), type: 'text', tags })

  if (error) throw new Error('Ошибка при создании заметки: ' + error.message)

  revalidatePath('/dashboard')
}

export async function updateNote(id: string, formData: FormData) {
  const { userId } = await auth()
  if (!userId) throw new Error('Не авторизован')

  const content = formData.get('content') as string
  const tagsRaw = formData.get('tags') as string

  if (!content?.trim()) throw new Error('Содержимое не может быть пустым')

  const tags = tagsRaw
    ? tagsRaw.split(',').map(t => t.trim()).filter(Boolean)
    : []

  const supabase = createServerClient()

  const { error } = await supabase
    .from('notes')
    .update({ content: content.trim(), tags })
    .eq('id', id)
    .eq('user_id', userId)

  if (error) throw new Error('Ошибка при обновлении заметки: ' + error.message)

  revalidatePath('/dashboard')
}

export async function deleteNote(id: string) {
  const { userId } = await auth()
  if (!userId) throw new Error('Не авторизован')

  const supabase = createServerClient()

  const { error } = await supabase
    .from('notes')
    .delete()
    .eq('id', id)
    .eq('user_id', userId)

  if (error) throw new Error('Ошибка при удалении заметки: ' + error.message)

  revalidatePath('/dashboard')
}
