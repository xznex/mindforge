import NoteItem from './NoteItem'
import type { Note } from '@/types/note'

export default function NoteList({ notes }: { notes: Note[] }) {
  if (notes.length === 0) {
    return <p className="text-gray-500 text-sm">Заметок пока нет. Создайте первую!</p>
  }

  return (
    <ul className="flex flex-col gap-3">
      {notes.map(note => (
        <NoteItem key={note.id} note={note} />
      ))}
    </ul>
  )
}
