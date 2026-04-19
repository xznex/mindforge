import { createServerClient } from '@/lib/supabase/server'
import { getEmbedding } from '@/lib/embeddings'

export async function saveTelegramNote(
  userId: string,
  content: string,
  type: 'text' | 'youtube' | 'telegram'
): Promise<void> {
  let embedding: number[] | null = null
  try {
    embedding = await getEmbedding(content)
  } catch {
    // некритично — заметка сохранится без embedding
  }

  const supabase = createServerClient()
  const { error } = await supabase.from('notes').insert({
    user_id: userId,
    content,
    type,
    tags: [],
    embedding,
  })

  if (error) throw new Error('Supabase insert failed: ' + error.message)
}
