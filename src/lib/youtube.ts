export function extractVideoId(url: string): string | null {
  const match = url.match(/(?:v=|youtu\.be\/)([^&\s]+)/)
  return match?.[1] ?? null
}
