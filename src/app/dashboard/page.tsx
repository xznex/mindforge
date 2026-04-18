import { currentUser, auth } from '@clerk/nextjs/server'
import { createServerClient } from '@/lib/supabase/server'
import NoteForm from './_components/NoteForm'
import NoteList from './_components/NoteList'
import YoutubeForm from './_components/YoutubeForm'
import type { Note } from '@/types/note'

export default async function DashboardPage() {
  const user = await currentUser()
  const { userId } = await auth()

  let notes: Note[] = []

  if (userId) {
    const supabase = createServerClient()
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (!error && data) {
      notes = data as Note[]
    }
  }

  return (
    <div className="max-w-2xl mx-auto p-8">
      <h1 className="text-2xl font-bold mb-2">
        Привет, {user?.firstName}!
      </h1>
      <p className="text-gray-500 mb-6">Добро пожаловать в MindForge.</p>

      <YoutubeForm />
      <NoteForm />

      <h2 className="text-xl font-semibold mb-3">
        Мои заметки ({notes.length})
      </h2>
      <NoteList notes={notes} />
    </div>
  )
}
