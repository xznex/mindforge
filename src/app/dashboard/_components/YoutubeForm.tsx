'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { saveYoutubeNote } from '@/app/actions/youtube'
import { extractVideoId } from '@/lib/youtube'

type Status = 'idle' | 'streaming' | 'done' | 'saving'

export default function YoutubeForm() {
  const [url, setUrl] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [summary, setSummary] = useState('')
  const [tags, setTags] = useState('')
  const [error, setError] = useState<string | null>(null)

  const videoId = url ? extractVideoId(url) : null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!url.trim()) return

    setError(null)
    setSummary('')
    setTags('')
    setStatus('streaming')

    try {
      const response = await fetch('/api/youtube', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      })

      if (!response.ok) {
        const data = await response.json()
        setError(data.error ?? 'Неизвестная ошибка')
        setStatus('idle')
        return
      }

      if (!response.body) {
        setError('Пустой ответ от сервера')
        setStatus('idle')
        return
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let accumulated = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        accumulated += decoder.decode(value, { stream: true })
        setSummary(accumulated)
      }

      const parts = accumulated.split(/ТЕГИ:\s*/i)
      const cleanSummary = parts[0].trim()
      const rawTags = parts[1] ?? ''
      const parsedTags = rawTags
        .split(',')
        .map(t => t.trim())
        .filter(Boolean)
        .join(', ')

      setSummary(cleanSummary)
      setTags(parsedTags)
      setStatus('done')
    } catch (err) {
      setError('Ошибка сети: ' + (err as Error).message)
      setStatus('idle')
    }
  }

  async function handleSave() {
    setStatus('saving')
    try {
      const tagArray = tags
        .split(',')
        .map(t => t.trim())
        .filter(Boolean)
      await saveYoutubeNote(url, summary, tagArray)
      toast.success('YouTube заметка сохранена')
      setUrl('')
      setSummary('')
      setTags('')
      setStatus('idle')
    } catch (err) {
      setError((err as Error).message)
      setStatus('done')
    }
  }

  const isDisabled = status === 'streaming' || status === 'saving'

  return (
    <div className="flex flex-col gap-3 mb-8 border border-red-200 rounded-lg p-4 bg-red-50">
      <h2 className="text-lg font-semibold text-red-800">YouTube саммари</h2>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <input
          type="url"
          value={url}
          onChange={e => setUrl(e.target.value)}
          placeholder="https://youtube.com/watch?v=..."
          required
          disabled={isDisabled}
          className="border border-gray-300 rounded p-2 w-full focus:outline-none focus:ring-2 focus:ring-red-400 disabled:opacity-50 bg-white"
        />

        <button
          type="submit"
          disabled={isDisabled}
          className="bg-red-600 text-white rounded px-4 py-2 self-start hover:bg-red-700 disabled:opacity-50 transition-colors"
        >
          {status === 'streaming' ? 'Обрабатываем...' : 'Получить саммари'}
        </button>
      </form>

      {error && (
        <p className="text-red-600 text-sm bg-red-100 rounded p-2">{error}</p>
      )}

      {status !== 'idle' && videoId && (
        <img
          src={`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`}
          alt="YouTube preview"
          className="rounded w-full max-h-32 object-cover"
        />
      )}

      {(status === 'streaming' || status === 'done' || status === 'saving') && summary && (
        <div className="border border-gray-200 rounded p-3 bg-white">
          {status === 'streaming' && (
            <p className="text-xs text-gray-400 mb-2 animate-pulse">Генерируем саммари...</p>
          )}
          <p className="whitespace-pre-wrap text-sm leading-relaxed">{summary}</p>
        </div>
      )}

      {(status === 'done' || status === 'saving') && (
        <div className="flex flex-col gap-2">
          <input
            type="text"
            value={tags}
            onChange={e => setTags(e.target.value)}
            placeholder="Теги через запятую"
            disabled={status === 'saving'}
            className="border border-gray-300 rounded p-2 w-full focus:outline-none focus:ring-2 focus:ring-green-400 disabled:opacity-50 bg-white"
          />
          <button
            onClick={handleSave}
            disabled={status === 'saving'}
            className="bg-green-600 text-white rounded px-4 py-2 self-start hover:bg-green-700 disabled:opacity-50 transition-colors"
          >
            {status === 'saving' ? 'Сохраняем...' : 'Сохранить в заметки'}
          </button>
        </div>
      )}
    </div>
  )
}
