import { NextResponse } from 'next/server'
import { z } from 'zod'
import { generateProductContent } from '@/lib/gemini'

const requestSchema = z.object({
  productName: z.string().min(2, 'Product name must be at least 2 characters.'),
  category: z.string().optional(),
  keywords: z.array(z.string()).optional(),
})

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json()
    const parsed = requestSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid request body.', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const content = await generateProductContent(parsed.data)
    return NextResponse.json(content)
  } catch (error) {
    console.error('[AI generate-description]', error)
    return NextResponse.json(
      { error: 'Failed to generate content. Please try again.' },
      { status: 500 }
    )
  }
}
