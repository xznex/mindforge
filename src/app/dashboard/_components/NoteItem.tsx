'use client'

import { useState, useActionState } from 'react'
import { toast } from 'sonner'
import { updateNote, deleteNote } from '@/app/actions/notes'
import { extractVideoId } from '@/lib/youtube'
import type { Note } from '@/types/note'

export default function NoteItem({ note }: { note: Note }) {
  const [isEditing, setIsEditing] = useState(false)

  const [updateState, updateAction, isUpdating] = useActionState(
    async (_prev: { error: string | null }, formData: FormData) => {
      try {
        await updateNote(note.id, formData)
        setIsEditing(false)
        toast.success('Изменения сохранены')
        return { error: null }
      } catch (e) {
        return { error: (e as Error).message }
      }
    },
    { error: null }
  )

  const [deleteState, deleteAction, isDeleting] = useActionState(
    async (_prev: { error: string | null }, _formData: FormData) => {
      try {
        await deleteNote(note.id)
        toast.success('Заметка удалена')
        return { error: null }
      } catch (e) {
        return { error: (e as Error).message }
      }
    },
    { error: null }
  )

  const formattedDate = new Date(note.created_at).toLocaleDateString('ru-RU', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })

  const youtubeUrl = note.type === 'youtube'
    ? note.content.match(/^YouTube: (\S+)/)?.[1] ?? null
    : null
  const videoId = youtubeUrl ? extractVideoId(youtubeUrl) : null
  const displayContent = note.type === 'youtube'
    ? note.content.replace(/^YouTube: \S+\n\n/, '')
    : note.content

  if (isEditing) {
    return (
      <li className="border border-gray-200 rounded p-3">
        <form action={updateAction} className="flex flex-col gap-2">
          <textarea
            name="content"
            defaultValue={note.content}
            rows={3}
            required
            className="border border-gray-300 rounded p-2 w-full resize-none focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
          <input
            name="tags"
            type="text"
            defaultValue={note.tags.join(', ')}
            placeholder="Теги через запятую"
            className="border border-gray-300 rounded p-2 w-full focus:outline-none"
          />
          {updateState.error && (
            <p className="text-red-500 text-sm">{updateState.error}</p>
          )}
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={isUpdating}
              className="bg-green-600 text-white rounded px-3 py-1 text-sm hover:bg-green-700 disabled:opacity-50"
            >
              {isUpdating ? 'Сохраняем...' : 'Сохранить'}
            </button>
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="bg-gray-200 rounded px-3 py-1 text-sm hover:bg-gray-300"
            >
              Отмена
            </button>
          </div>
        </form>
      </li>
    )
  }

  return (
    <li className="border border-gray-200 rounded p-3 flex flex-col gap-1">
      {videoId && youtubeUrl && (
        <a href={youtubeUrl} target="_blank" rel="noopener noreferrer" className="block mb-1">
          <img
            src={`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`}
            alt="YouTube preview"
            className="rounded w-full max-h-40 object-cover"
          />
        </a>
      )}
      <p className="whitespace-pre-wrap">{displayContent}</p>
      {note.tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {note.tags.map(tag => (
            <span key={tag} className="bg-blue-100 text-blue-800 text-xs px-2 py-0.5 rounded-full">
              {tag}
            </span>
          ))}
        </div>
      )}
      <p className="text-gray-400 text-xs">{formattedDate}</p>
      {deleteState.error && (
        <p className="text-red-500 text-sm">{deleteState.error}</p>
      )}
      <div className="flex gap-2 mt-1">
        <button
          onClick={() => setIsEditing(true)}
          className="text-blue-600 text-sm hover:underline"
        >
          Редактировать
        </button>
        <form action={deleteAction}>
          <button
            type="submit"
            disabled={isDeleting}
            className="text-red-500 text-sm hover:underline disabled:opacity-50"
          >
            {isDeleting ? 'Удаляем...' : 'Удалить'}
          </button>
        </form>
      </div>
    </li>
  )
}
