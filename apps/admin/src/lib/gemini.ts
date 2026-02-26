import { GoogleGenerativeAI } from '@google/generative-ai'

// Throw early if the key is missing so the error message is clear.
if (!process.env.GEMINI_API_KEY) {
  throw new Error('GEMINI_API_KEY is not set in environment variables.')
}

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY)

// gemini-2.0-flash is the current recommended model for fast text tasks.
const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' })

export type GenerateProductContentInput = {
  productName: string
  category?: string | undefined
  keywords?: string[] | undefined
}

export type GeneratedProductContent = {
  description: string
  seoTitle: string
  seoDescription: string
}

// Generates a product description and SEO metadata from a product name,
// optional category, and optional keywords. The prompt is designed to
// output structured JSON so we can parse it reliably without string hacks.
export async function generateProductContent(
  input: GenerateProductContentInput
): Promise<GeneratedProductContent> {
  const { productName, category, keywords } = input

  const keywordLine =
    keywords && keywords.length > 0 ? `Keywords: ${keywords.join(', ')}.` : ''
  const categoryLine = category ? `Category: ${category}.` : ''

  const prompt = `
You are a copywriter for a modern ecommerce store. Write product content for the following item.

Product name: ${productName}
${categoryLine}
${keywordLine}

Return ONLY a valid JSON object with exactly these three keys:
- "description": A compelling product description between 80 and 120 words. Write in second person, natural American English. Do not use bullet points. Do not use em dashes.
- "seoTitle": An SEO-optimized page title under 60 characters including the product name.
- "seoDescription": An SEO meta description between 140 and 155 characters that summarizes the product clearly.

Do not wrap the JSON in markdown code blocks. Return raw JSON only.
`.trim()

  const result = await model.generateContent(prompt)
  const text = result.response.text().trim()

  // Strip any accidental markdown fences Gemini sometimes adds
  const cleaned = text.replace(/^```(?:json)?\n?/i, '').replace(/\n?```$/i, '')

  const parsed = JSON.parse(cleaned) as GeneratedProductContent

  return parsed
}

export type GenerateAltTextInput = {
  productName: string
  imageDescription?: string
}

// Generates accessible alt text for a product image.
export async function generateImageAltText(input: GenerateAltTextInput): Promise<string> {
  const { productName, imageDescription } = input

  const prompt = `
Write a concise, descriptive alt text for an ecommerce product image.
Product: ${productName}
${imageDescription ? `Image context: ${imageDescription}` : ''}
Return only the alt text string, no quotes, no extra text.
`.trim()

  const result = await model.generateContent(prompt)
  return result.response.text().trim()
}
