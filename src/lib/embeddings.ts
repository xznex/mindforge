export async function getEmbedding(text: string): Promise<number[]> {
  const response = await fetch(
    'https://router.huggingface.co/hf-inference/models/sentence-transformers/all-MiniLM-L6-v2/pipeline/feature-extraction',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.HUGGINGFACE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        inputs: text,
        options: { wait_for_model: true },
      }),
    }
  )

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`HuggingFace API error: ${response.status} — ${error}`)
  }

  const result = await response.json()

  // HF может вернуть number[] или number[][] (batch) — нормализуем
  if (Array.isArray(result[0])) {
    return result[0] as number[]
  }
  return result as number[]
}
