'use client'

import { useActionState } from 'react'
import { toast } from 'sonner'
import { createNote } from '@/app/actions/notes'

const initialState = { error: null as string | null }

export default function NoteForm() {
  const [state, formAction, isPending] = useActionState(
    async (_prev: typeof initialState, formData: FormData) => {
      try {
        await createNote(formData)
        toast.success('Заметка сохранена')
        return { error: null }
      } catch (e) {
        return { error: (e as Error).message }
      }
    },
    initialState
  )

  return (
    <form action={formAction} className="flex flex-col gap-3 mb-8">
      <h2 className="text-lg font-semibold">Новая заметка</h2>

      <textarea
        name="content"
        rows={3}
        required
        placeholder="Введите текст заметки..."
        className="border border-gray-300 rounded p-2 w-full resize-none focus:outline-none focus:ring-2 focus:ring-blue-400"
      />

      <input
        name="tags"
        type="text"
        placeholder="Теги через запятую (необязательно)"
        className="border border-gray-300 rounded p-2 w-full focus:outline-none focus:ring-2 focus:ring-blue-400"
      />

      {state.error && (
        <p className="text-red-500 text-sm">{state.error}</p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="bg-blue-600 text-white rounded px-4 py-2 self-start hover:bg-blue-700 disabled:opacity-50"
      >
        {isPending ? 'Сохраняем...' : 'Добавить заметку'}
      </button>
    </form>
  )
}
