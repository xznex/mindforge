import ChatInterface from './_components/ChatInterface'
import Link from 'next/link'

export default function ChatPage() {
  return (
    <div className="max-w-2xl mx-auto p-8">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/dashboard" className="text-gray-400 hover:text-gray-600 text-sm">
          ← Дашборд
        </Link>
        <h1 className="text-2xl font-bold">Чат с базой знаний</h1>
      </div>
      <ChatInterface />
    </div>
  )
}
