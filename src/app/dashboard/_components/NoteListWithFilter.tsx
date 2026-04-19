'use client'

import { useState } from 'react'
import NoteItem from './NoteItem'
import type { Note } from '@/types/note'

export default function NoteListWithFilter({ notes }: { notes: Note[] }) {
  const [search, setSearch] = useState('')
  const [activeTag, setActiveTag] = useState<string | null>(null)

  const allTags = [...new Set(notes.flatMap(n => n.tags ?? []))]

  const filtered = notes.filter(note => {
    const matchesSearch = note.content.toLowerCase().includes(search.toLowerCase())
    const matchesTag = activeTag ? note.tags?.includes(activeTag) : true
    return matchesSearch && matchesTag
  })

  return (
    <div className="flex flex-col gap-4">
      <input
        type="text"
        value={search}
        onChange={e => setSearch(e.target.value)}
        placeholder="Поиск по заметкам..."
        className="border border-gray-300 rounded p-2 w-full focus:outline-none focus:ring-2 focus:ring-blue-400"
      />

      {allTags.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {allTags.map(tag => (
            <button
              key={tag}
              onClick={() => setActiveTag(activeTag === tag ? null : tag)}
              className={`text-xs px-3 py-1 rounded-full border transition-colors ${
                activeTag === tag
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
              }`}
            >
              #{tag}
            </button>
          ))}
        </div>
      )}

      {filtered.length === 0 ? (
        <p className="text-gray-500 text-sm">
          {notes.length === 0 ? 'Заметок пока нет. Создайте первую!' : 'Ничего не найдено.'}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {filtered.map(note => (
            <NoteItem key={note.id} note={note} />
          ))}
        </ul>
      )}
    </div>
  )
}
