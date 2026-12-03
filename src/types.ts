export interface Message {
  id?: string
  role: 'user' | 'bot'
  text: string
  time: string
}

export interface ChatContextType {
  messages: Message[]
  sendMessage: (text: string) => Promise<void>
  isStreaming: boolean
  clearChat: () => void
  abortCurrentStream: () => void
}

export interface ThemeContextType {
  isDark: boolean
  toggleTheme: () => void
}

export interface AnimatedStatProps {
  value: number
  suffix: string
  label: string
  delay: number
}

export interface TypewriterTextProps {
  text: string
}

export type DetectedLang = 'en' | 'hi' | 'mixed'

export interface VoiceContextType {
  voiceState: 'idle' | 'greeting' | 'listening' | 'processing' | 'speaking'
  interimTranscript: string
  detectedLang: DetectedLang
  startVoiceExperience: () => void
  stopVoice: () => void
  interrupt: () => void
  isSupported: boolean
}
