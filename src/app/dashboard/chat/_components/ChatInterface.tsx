'use client'

import { useState, useRef, useEffect } from 'react'

type Source = {
  id: string
  preview: string
}

type Message = {
  role: 'user' | 'assistant'
  content: string
  sources?: Source[]
}

export default function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!input.trim() || isStreaming) return

    const userMessage = input.trim()
    setInput('')
    setIsStreaming(true)

    // Добавляем сообщение пользователя и пустой ответ ассистента
    setMessages(prev => [
      ...prev,
      { role: 'user', content: userMessage },
      { role: 'assistant', content: '' },
    ])

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMessage }),
      })

      if (!response.ok) {
        const data = await response.json()
        setMessages(prev => [
          ...prev.slice(0, -1),
          { role: 'assistant', content: `Ошибка: ${data.error ?? 'Неизвестная ошибка'}` },
        ])
        return
      }

      // Читаем источники из заголовка
      const sourcesHeader = response.headers.get('X-Sources')
      const sources: Source[] = sourcesHeader ? JSON.parse(decodeURIComponent(sourcesHeader)) : []

      // Читаем поток текста
      if (!response.body) return
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let accumulated = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        accumulated += decoder.decode(value, { stream: true })

        // Обновляем последнее сообщение ассистента по мере прихода чанков
        setMessages(prev => [
          ...prev.slice(0, -1),
          { role: 'assistant', content: accumulated },
        ])
      }

      // После завершения — прикрепляем источники
      setMessages(prev => [
        ...prev.slice(0, -1),
        { role: 'assistant', content: accumulated, sources },
      ])
    } catch (err) {
      setMessages(prev => [
        ...prev.slice(0, -1),
        { role: 'assistant', content: `Ошибка сети: ${(err as Error).message}` },
      ])
    } finally {
      setIsStreaming(false)
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-120px)] max-w-2xl mx-auto">
      {/* Список сообщений */}
      <div className="flex-1 overflow-y-auto flex flex-col gap-4 pb-4">
        {messages.length === 0 && (
          <div className="text-center text-gray-400 mt-16">
            <p className="text-lg mb-2">Спроси о своих знаниях</p>
            <p className="text-sm">Например: &quot;Что я знаю про Next.js?&quot; или &quot;Напомни про RAG&quot;</p>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`flex flex-col gap-1 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div
              className={`rounded-lg px-4 py-2 max-w-[85%] whitespace-pre-wrap text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-900'
              }`}
            >
              {msg.content}
              {msg.role === 'assistant' && isStreaming && i === messages.length - 1 && (
                <span className="inline-block w-1 h-4 bg-gray-500 ml-1 animate-pulse" />
              )}
            </div>

            {/* Источники */}
            {msg.role === 'assistant' && msg.sources && msg.sources.length > 0 && (
              <div className="max-w-[85%] w-full">
                <p className="text-xs text-gray-400 mb-1 mt-1">Источники:</p>
                <div className="flex flex-col gap-1">
                  {msg.sources.map((source, j) => (
                    <div key={source.id} className="text-xs bg-blue-50 border border-blue-100 rounded p-2 text-gray-600">
                      <span className="font-medium text-blue-600">[{j + 1}]</span> {source.preview}
                      {source.preview.length >= 150 && '…'}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Поле ввода */}
      <form onSubmit={handleSubmit} className="flex gap-2 pt-3 border-t border-gray-200">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Спроси о своих знаниях..."
          disabled={isStreaming}
          className="flex-1 border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={isStreaming || !input.trim()}
          className="bg-blue-600 text-white rounded-lg px-4 py-2 hover:bg-blue-700 disabled:opacity-50 transition-colors"
        >
          {isStreaming ? '...' : 'Спросить'}
        </button>
      </form>
    </div>
  )
}
