import {
  createContext,
  useContext,
  useState,
  useRef,
  useCallback,
  useEffect,
  type ReactNode,
} from 'react'
import { useChat } from './ChatContext'
import type { VoiceContextType, DetectedLang } from '../types'

export type { VoiceContextType }

const VoiceCtx = createContext<VoiceContextType | null>(null)

export function useVoice(): VoiceContextType {
  const ctx = useContext(VoiceCtx)
  if (!ctx) throw new Error('useVoice must be used within VoiceProvider')
  return ctx
}

const GREETING =
  "Hey! I'm Samir. Welcome to my portfolio! I'm a Full-Stack Engineer with 4+ years of experience in React and TypeScript. I've built apps used by over 300 thousand users every month. Feel free to ask me anything about my work, projects, or skills!"

function stripMarkdown(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/#{1,6}\s+/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\n+/g, ' ')
    .trim()
}

// Devanagari → Hindi; Latin only → English; both → mixed
function detectLang(text: string): DetectedLang {
  const hasDev = /[ऀ-ॿ]/.test(text)
  const hasLatin = /[A-Za-z]/.test(text)
  if (hasDev && hasLatin) return 'mixed'
  return hasDev ? 'hi' : 'en'
}

// Prefer neural/"natural" voices (far less robotic than the default system voices).
// Order: Edge/Windows neural male voices, then macOS/Chrome quality voices, then any English male voice.
const PREFERRED_VOICES = [
  'Microsoft Prabhat Online (Natural)', // English (India)
  'Microsoft Ravi Online (Natural)',    // English (India) male
  'Microsoft Ryan Online (Natural)',
  'Microsoft Guy Online (Natural)',
  'Microsoft Christopher Online (Natural)',
  'Microsoft Eric Online (Natural)',
  'Microsoft Brian Online (Natural)',
  'Microsoft Andrew Online (Natural)',
  'Microsoft David Desktop',
  'Microsoft Mark Desktop',
  'Google UK English Male',
  'Daniel',
  'Alex',
]

const FEMALE_VOICE_NAMES = [
  'zira', 'cortana', 'siri', 'samantha', 'victoria', 'karen', 'moira',
  'fiona', 'tessa', 'nicky', 'kate', 'susan', 'linda', 'amy', 'joanna',
  'ruth', 'emma', 'aria', 'jenny', 'female', 'hazel', 'eva',
]

function isFemale(v: SpeechSynthesisVoice) {
  const n = v.name.toLowerCase()
  return FEMALE_VOICE_NAMES.some(f => n.includes(f))
}

function selectMaleVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const english = voices.filter(v => v.lang.toLowerCase().startsWith('en') && !isFemale(v))
  for (const name of PREFERRED_VOICES) {
    const hit = english.find(v => v.name.includes(name))
    if (hit) return hit
  }
  const maleNames = ['male', 'david', 'mark', 'guy', 'ryan', 'james', 'george', 'ravi', 'andrew', 'eric', 'brian', 'christopher']
  return (
    english.find(v => /natural|neural|online/i.test(v.name) && maleNames.some(k => v.name.toLowerCase().includes(k))) ||
    english.find(v => /natural|neural/i.test(v.name)) ||
    english.find(v => maleNames.some(k => v.name.toLowerCase().includes(k))) ||
    english[0] ||
    null
  )
}

// Load voices async — getVoices() returns [] on first call until voiceschanged fires
function waitForVoices(): Promise<SpeechSynthesisVoice[]> {
  return new Promise(resolve => {
    const voices = window.speechSynthesis.getVoices()
    if (voices.length > 0) { resolve(voices); return }
    const handler = () => resolve(window.speechSynthesis.getVoices())
    window.speechSynthesis.addEventListener('voiceschanged', handler, { once: true })
    // Fallback: some browsers never fire voiceschanged
    setTimeout(() => resolve(window.speechSynthesis.getVoices()), 1500)
  })
}

export function VoiceProvider({ children }: { children: ReactNode }) {
  const { sendMessage, messages, isStreaming, abortCurrentStream } = useChat()

  const [voiceState, setVoiceState] = useState<VoiceContextType['voiceState']>('idle')
  const [interimTranscript, setInterimTranscript] = useState('')
  const [detectedLang, setDetectedLang] = useState<DetectedLang>('en')
  const [isSupported] = useState(() =>
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window) &&
    'speechSynthesis' in window
  )

  // Refs — prevent stale closures and GC issues
  const voiceStateRef = useRef<VoiceContextType['voiceState']>('idle')
  const hasStartedRef = useRef(false)
  const maleVoiceRef = useRef<SpeechSynthesisVoice | null>(null)
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null) // prevents GC killing onend
  const startListeningRef = useRef<() => void>(() => {})
  const speakTokenRef = useRef(0) // invalidates in-flight speech when cancelled
  const processingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const setState = useCallback((s: VoiceContextType['voiceState']) => {
    voiceStateRef.current = s
    setVoiceState(s)
  }, [])

  // Keep ref in sync with state for use inside callbacks
  useEffect(() => { voiceStateRef.current = voiceState }, [voiceState])

  // Speak sentence-by-sentence: Chrome's online voices cut off / garble long utterances
  // (the 15s bug), and short chunks sound clearer and start faster.
  const speak = useCallback((text: string) => {
    window.speechSynthesis.cancel()
    const token = ++speakTokenRef.current

    const cleaned = stripMarkdown(text)
    if (!cleaned) {
      startListeningRef.current()
      return
    }

    const chunks = (cleaned.match(/[^.!?]+[.!?]*\s*/g) || [cleaned])
      .map(c => c.trim())
      .filter(Boolean)

    setState('speaking')

    const finish = () => {
      utteranceRef.current = null
      setTimeout(() => {
        if (token === speakTokenRef.current && voiceStateRef.current === 'speaking') startListeningRef.current()
      }, 400)
    }

    const speakChunk = (i: number) => {
      if (token !== speakTokenRef.current) return
      if (i >= chunks.length) { finish(); return }

      // Always a NEW utterance (Firefox reuse bug), held in a ref so GC can't drop onend
      const utterance = new SpeechSynthesisUtterance(chunks[i])
      utteranceRef.current = utterance
      utterance.lang = maleVoiceRef.current?.lang || 'en-US'
      utterance.rate = 0.9
      utterance.pitch = 0.85
      utterance.volume = 1.0
      if (maleVoiceRef.current) utterance.voice = maleVoiceRef.current

      utterance.onend = () => speakChunk(i + 1)
      utterance.onerror = (e) => {
        // 'interrupted' / 'canceled' fire when we call cancel() — not a real error
        const err = (e as any).error
        if (err === 'interrupted' || err === 'canceled') return
        speakChunk(i + 1)
      }
      window.speechSynthesis.speak(utterance)
    }

    // Firefox drops an utterance spoken synchronously after cancel()
    setTimeout(() => speakChunk(0), 50)
  }, [setState])

  const startListening = useCallback(() => {
    if (!isSupported || !hasStartedRef.current) return

    // Research fix: create a FRESH instance every cycle
    // Reusing the same object causes zombie state on Android Chrome
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    const rec = new SpeechRec()

    // Research finding: continuous: true is broken on Android Chrome
    // (onend never fires, recognition stalls after first result)
    // Correct pattern: continuous: false + restart in onend
    rec.lang = 'en-US'
    rec.continuous = false
    rec.interimResults = true
    rec.maxAlternatives = 1

    setState('listening')
    setInterimTranscript('')

    let finalSent = false // guard against double-processing

    rec.onresult = (e: any) => {
      let interim = ''
      let final = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript
        if (e.results[i].isFinal) final += t
        else interim += t
      }
      setInterimTranscript(interim || final)

      if (final && !finalSent) {
        finalSent = true
        setDetectedLang(detectLang(final))
        setInterimTranscript('')
        setState('processing')

        // Safety timeout: if API hangs in processing, reset to listening after 30s
        processingTimerRef.current = setTimeout(() => {
          if (voiceStateRef.current === 'processing') setState('listening')
        }, 30_000)

        sendMessage(final)
      }
    }

    rec.onerror = (e: any) => {
      switch (e.error) {
        case 'no-speech':
          // Chrome fires this after ~7s silence — restart recognition
          setTimeout(() => {
            if (voiceStateRef.current === 'listening') startListeningRef.current()
          }, 200)
          break
        case 'aborted':
          // We called rec.abort() intentionally — do nothing
          break
        case 'not-allowed':
        case 'service-not-allowed':
          // Mic permission denied or Speech API blocked — give up
          setState('idle')
          break
        case 'network':
          // Google speech server error — retry once after delay
          setTimeout(() => {
            if (voiceStateRef.current === 'listening') startListeningRef.current()
          }, 1000)
          break
        default:
          setState('idle')
      }
    }

    // Research fix: onend fires when continuous: false recognition ends naturally
    // If finalSent is true, processing/speaking takes over — don't restart
    // If finalSent is false and still listening, restart (covers no-speech + session timeout)
    rec.onend = () => {
      if (!finalSent && voiceStateRef.current === 'listening') {
        // Research: call start() inside onend via setTimeout — direct call crashes some Chrome versions
        setTimeout(() => {
          if (voiceStateRef.current === 'listening') startListeningRef.current()
        }, 100)
      }
    }

    try {
      rec.start()
    } catch {
      // InvalidStateError if called while still starting — ignore
    }
  }, [isSupported, sendMessage, setState])

  useEffect(() => { startListeningRef.current = startListening }, [startListening])

  // Speak AI response when streaming finishes
  useEffect(() => {
    if (!isStreaming && voiceStateRef.current === 'processing') {
      if (processingTimerRef.current) {
        clearTimeout(processingTimerRef.current)
        processingTimerRef.current = null
      }
      const botMsgs = messages.filter(m => m.role === 'bot')
      const last = botMsgs[botMsgs.length - 1]
      if (last?.text) {
        setTimeout(() => {
          if (voiceStateRef.current === 'processing') speak(last.text)
        }, 300)
      }
    }
  }, [isStreaming, messages, speak])

  const startVoiceExperience = useCallback(async () => {
    if (!isSupported || hasStartedRef.current) return
    hasStartedRef.current = true

    // Preload male voice once — avoids getVoices() returning [] on subsequent speak() calls
    const voices = await waitForVoices()
    maleVoiceRef.current = selectMaleVoice(voices)

    setState('greeting')
    speak(GREETING)
  }, [isSupported, speak, setState])

  const stopVoice = useCallback(() => {
    if (processingTimerRef.current) {
      clearTimeout(processingTimerRef.current)
      processingTimerRef.current = null
    }
    speakTokenRef.current++
    window.speechSynthesis.cancel()
    utteranceRef.current = null
    hasStartedRef.current = false
    setState('idle')
    setInterimTranscript('')
  }, [setState])

  // Barge-in: silence TTS, cancel any in-flight reply, and go straight back to listening
  const interrupt = useCallback(() => {
    if (!hasStartedRef.current) return
    if (processingTimerRef.current) {
      clearTimeout(processingTimerRef.current)
      processingTimerRef.current = null
    }
    utteranceRef.current = null
    speakTokenRef.current++
    window.speechSynthesis.cancel()
    abortCurrentStream()
    startListeningRef.current()
  }, [abortCurrentStream])

  return (
    <VoiceCtx.Provider value={{ voiceState, interimTranscript, detectedLang, startVoiceExperience, stopVoice, interrupt, isSupported }}>
      {children}
    </VoiceCtx.Provider>
  )
}
