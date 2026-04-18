export type NoteType = 'text' | 'youtube' | 'book' | 'telegram'

export type Note = {
  id: string
  user_id: string
  content: string
  type: NoteType
  tags: string[]
  created_at: string
}
