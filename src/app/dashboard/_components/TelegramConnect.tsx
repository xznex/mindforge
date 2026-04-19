'use client'

import { useState } from 'react'
import { generateTelegramToken } from '@/app/actions/telegram'

const BOT_USERNAME = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME

export default function TelegramConnect({ isConnected }: { isConnected: boolean }) {
  const [token, setToken] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (isConnected) {
    return (
      <div className="mb-6 border border-green-200 rounded-lg p-4 bg-green-50">
        <p className="text-green-800 text-sm font-medium">Telegram подключён</p>
        <p className="text-green-600 text-xs mt-1">
          Отправляй ссылки и текст боту — они появятся в заметках.
        </p>
      </div>
    )
  }

  async function handleConnect() {
    setLoading(true)
    setError(null)
    try {
      const t = await generateTelegramToken()
      setToken(t)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  const startUrl = token ? `https://t.me/${BOT_USERNAME}?start=${token}` : null

  return (
    <div className="mb-6 border border-gray-200 rounded-lg p-4 bg-gray-50">
      <h2 className="text-lg font-semibold mb-2">Подключить Telegram</h2>

      {!token ? (
        <>
          <p className="text-sm text-gray-600 mb-3">
            Подключи бота, чтобы пересылать в него ссылки и сохранять их в MindForge.
          </p>
          <button
            onClick={handleConnect}
            disabled={loading}
            className="bg-blue-600 text-white rounded px-4 py-2 text-sm hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {loading ? 'Генерируем ссылку...' : 'Подключить Telegram'}
          </button>
        </>
      ) : (
        <>
          <p className="text-sm text-gray-600 mb-3">
            Ссылка активна 15 минут. Нажми кнопку — откроется бот, нажми «Start».
          </p>
          <a
            href={startUrl!}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block bg-blue-500 text-white rounded px-4 py-2 text-sm hover:bg-blue-600 transition-colors"
          >
            Открыть бота в Telegram
          </a>
          <p className="text-xs text-gray-400 mt-2">
            Или вручную: отправь боту <code>/start {token}</code>
          </p>
        </>
      )}

      {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
    </div>
  )
}
