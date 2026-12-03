import { createContext, useContext, useState, useRef, useCallback, type ReactNode } from 'react'
import type { Message, ChatContextType } from '../types'

const ChatContext = createContext<ChatContextType | null>(null)

const HINDI_INSTRUCTION = `
Language Rules (CRITICAL):
- Detect the language of the user's message automatically.
- If the user writes or speaks in Hindi (Devanagari or Hinglish), respond FULLY in Hindi.
- If the user writes in English, respond in English.
- If the user mixes Hindi and English (Hinglish), respond in a natural Hinglish blend.
- NEVER switch language unless the user switches first.
- When responding in Hindi, use informal/friendly tone (तुम/तुम्हारे).
`

const SYSTEM_CONTEXT_DEV = `You are an AI assistant for Samir Saurabh's portfolio. Answer in first person as Samir. Be concise and professional. Keep answers under 150 words unless asked for details. Use markdown for lists and emphasis when helpful.

About Samir: Frontend Engineer, 4+ years at Mahindra First Choice Wheels Ltd., Bangalore. React, TypeScript, Core Web Vitals expert. Built 4+ production apps for 300K+ monthly users. LCP 1.8s, FID 14ms, CLS 0.12. GitHub: https://github.com/Samirsaurabh1298. Open to remote opportunities.

${HINDI_INSTRUCTION}`

function getTime() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

function parseSSELine(line: string): string | null {
  if (!line.startsWith('data: ')) return null
  const data = line.slice(6)
  if (data === '[DONE]') return null
  try {
    const json = JSON.parse(data)
    return json.choices?.[0]?.delta?.content || null
  } catch {
    return null
  }
}

async function fetchWithRetry(
  url: string,
  options: RequestInit,
  signal: AbortSignal,
  retries = 2,
  delayMs = 1000
): Promise<Response> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (signal.aborted) throw new DOMException('Aborted', 'AbortError')
    try {
      const res = await fetch(url, { ...options, signal })
      if (!res.ok && res.status >= 500 && attempt < retries) {
        await new Promise(r => setTimeout(r, delayMs * (attempt + 1)))
        continue
      }
      return res
    } catch (err: any) {
      if (err.name === 'AbortError') throw err
      if (attempt < retries) {
        await new Promise(r => setTimeout(r, delayMs * (attempt + 1)))
      } else {
        throw err
      }
    }
  }
  throw new Error('Max retries exceeded')
}

export function ChatProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'bot',
      text: "Hey, I'm Samir 👋 Welcome to my portfolio. Ask me anything about my experience, skills, or projects!",
      time: getTime(),
    },
  ])
  const [isStreaming, setIsStreaming] = useState(false)
  const isStreamingRef = useRef(false)
  const historyRef = useRef<{ role: string; content: string }[]>([])
  const abortControllerRef = useRef<AbortController | null>(null)
  const requestIdRef = useRef(0) // latest request owns the streaming flags
  const epochRef = useRef(0) // bumped by clearChat so stale requests can't write into a fresh chat

  const abortCurrentStream = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }
  }, [])

  const sendMessage = useCallback(async (text: string) => {
    const trimmed = text.trim()
    if (!trimmed) return

    // If currently streaming, abort it first (barge-in support)
    if (isStreamingRef.current) {
      abortCurrentStream()
      // Small delay to let abort settle
      await new Promise(r => setTimeout(r, 80))
    }

    const userMsg: Message = { role: 'user', text: trimmed, time: getTime() }
    setMessages(prev => [...prev, userMsg])
    const newHistory = [...historyRef.current, { role: 'user', content: trimmed }]
    historyRef.current = newHistory
    isStreamingRef.current = true
    setIsStreaming(true)

    const requestId = ++requestIdRef.current
    const epoch = epochRef.current
    const botId = `bot-${requestId}`
    let accumulated = ''
    const botPlaceholder: Message = { id: botId, role: 'bot', text: '', time: getTime() }
    setMessages(prev => [...prev, botPlaceholder])
    const patchBot = (text: string) =>
      setMessages(prev => prev.map(m => (m.id === botId ? { ...m, text } : m)))

    const controller = new AbortController()
    abortControllerRef.current = controller

    try {
      let res: Response

      if (import.meta.env.DEV) {
        res = await fetchWithRetry(
          'https://api.groq.com/openai/v1/chat/completions',
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${import.meta.env.VITE_GROQ_API_KEY}`,
            },
            body: JSON.stringify({
              model: 'llama-3.3-70b-versatile',
              messages: [
                { role: 'system', content: SYSTEM_CONTEXT_DEV },
                ...newHistory,
              ],
              max_tokens: 800,
              temperature: 0.65,
              stream: true,
            }),
          },
          controller.signal
        )
      } else {
        res = await fetchWithRetry(
          '/api/chat',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messages: newHistory }),
          },
          controller.signal
        )
      }

      if (res.status === 503) throw new Error('AI service temporarily unavailable — use the contact form to reach me directly.')
      if (!res.ok) throw new Error('API error')

      const reader = res.body!.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      while (true) {
        if (controller.signal.aborted) break
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop()!
        for (const line of lines) {
          const content = parseSSELine(line.trim())
          if (content) {
            accumulated += content
            patchBot(accumulated)
          }
        }
      }

      // Aborted mid-read (reader exits via the loop guard): keep what the user saw
      if (epoch === epochRef.current && accumulated) {
        historyRef.current = [...newHistory, { role: 'assistant', content: accumulated }]
      }
      if (controller.signal.aborted && !accumulated) {
        setMessages(prev => prev.filter(m => m.id !== botId))
      }
    } catch (err: any) {
      if (err.name === 'AbortError') {
        // Barge-in / clear — keep a partial reply (and sync history to it), drop an empty one
        if (accumulated) {
          if (epoch === epochRef.current) {
            historyRef.current = [...newHistory, { role: 'assistant', content: accumulated }]
          }
        } else {
          setMessages(prev => prev.filter(m => m.id !== botId))
        }
      } else {
        patchBot(`Sorry, something went wrong. Please try again. (${(err as Error).message})`)
      }
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null
      }
      // Only the newest request may reset the flags; an aborted predecessor must not
      if (requestIdRef.current === requestId) {
        isStreamingRef.current = false
        setIsStreaming(false)
      }
    }
  }, [abortCurrentStream])

  const clearChat = useCallback(() => {
    epochRef.current++
    abortCurrentStream()
    historyRef.current = []
    isStreamingRef.current = false
    setIsStreaming(false)
    setMessages([{
      role: 'bot',
      text: "Hey, I'm Samir 👋 Welcome to my portfolio. Ask me anything about my experience, skills, or projects!",
      time: getTime(),
    }])
  }, [abortCurrentStream])

  return (
    <ChatContext.Provider value={{ messages, sendMessage, isStreaming, clearChat, abortCurrentStream }}>
      {children}
    </ChatContext.Provider>
  )
}

export function useChat(): ChatContextType {
  const ctx = useContext(ChatContext)
  if (!ctx) throw new Error('useChat must be used within ChatProvider')
  return ctx
}
