import { currentUser } from '@clerk/nextjs/server'

export default async function DashboardPage() {
  const user = await currentUser()

  return (
    <div style={{ padding: '2rem' }}>
      <h1>Привет, {user?.firstName}!</h1>
      <p>Добро пожаловать в MindForge.</p>
    </div>
  )
}
