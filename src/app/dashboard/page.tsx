import { currentUser, auth } from '@clerk/nextjs/server'
import { createServerClient } from '@/lib/supabase/server'
import Link from 'next/link'
import NoteForm from './_components/NoteForm'
import NoteListWithFilter from './_components/NoteListWithFilter'
import YoutubeForm from './_components/YoutubeForm'
import TelegramConnect from './_components/TelegramConnect'
import { getTelegramConnectionStatus } from '@/app/actions/telegram'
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

  const isConnectedToTelegram = userId ? await getTelegramConnectionStatus() : false

  return (
    <div className="max-w-2xl mx-auto p-8">
      <h1 className="text-2xl font-bold mb-2">
        Привет, {user?.firstName}!
      </h1>
      <p className="text-gray-500 mb-4">Добро пожаловать в MindForge.</p>

      <Link
        href="/dashboard/chat"
        className="inline-block mb-6 bg-blue-600 text-white rounded-lg px-4 py-2 hover:bg-blue-700 transition-colors text-sm"
      >
        Чат с базой знаний →
      </Link>

      <TelegramConnect isConnected={isConnectedToTelegram} />
      <YoutubeForm />
      <NoteForm />

      <h2 className="text-xl font-semibold mb-3">
        Мои заметки ({notes.length})
      </h2>
      <NoteListWithFilter notes={notes} />
    </div>
  )
}
