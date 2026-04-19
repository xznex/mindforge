'use server'

import { auth } from '@clerk/nextjs/server'
import { revalidatePath } from 'next/cache'
import { createServerClient } from '@/lib/supabase/server'
import { getEmbedding } from '@/lib/embeddings'

export async function createNote(formData: FormData) {
  const { userId } = await auth()
  if (!userId) throw new Error('Не авторизован')

  const content = formData.get('content') as string
  const tagsRaw = formData.get('tags') as string

  if (!content?.trim()) throw new Error('Содержимое не может быть пустым')

  const tags = tagsRaw
    ? tagsRaw.split(',').map(t => t.trim()).filter(Boolean)
    : []

  let embedding: number[] | null = null
  try {
    embedding = await getEmbedding(content.trim())
  } catch {
    // embedding не критичен — сохраняем заметку без него
  }

  const supabase = createServerClient()

  const { error } = await supabase
    .from('notes')
    .insert({ user_id: userId, content: content.trim(), type: 'text', tags, embedding })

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

  let embedding: number[] | null = null
  try {
    embedding = await getEmbedding(content.trim())
  } catch {
    // embedding не критичен — обновляем заметку без него
  }

  const supabase = createServerClient()

  const updateData = embedding
    ? { content: content.trim(), tags, embedding }
    : { content: content.trim(), tags }

  const { error } = await supabase
    .from('notes')
    .update(updateData)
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
