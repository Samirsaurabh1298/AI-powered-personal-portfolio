# Top 5% Portfolio — Approach B Design Spec

**Date:** 2026-12-21  
**Goal:** Move portfolio score from 7.8 → 9.0 in the AI era by adding real adoption data, surfacing the voice feature, signalling AI engineering depth, and adding transparency.

---

## Change 1 — Qalyst: Real Adoption Metric

**File:** `src/components/Projects.tsx`

Replace the third metric `{ val: 'Zero', label: 'Manual Writing' }` with `{ val: '25', label: 'Active Users' }`.

Update the `desc` field to lead with adoption:
> "Used by 25 engineers, QA, and managers at Mahindra — eliminates planning docs and test spreadsheets by connecting AI directly to Jira. Implementation plans and test scenarios auto-sync back as Jira comments with full traceability."

---

## Change 2 — Vynora: Honest Development Status

**File:** `src/components/Projects.tsx`

Update the `desc` field to reflect active development at Mahindra:
> "AI-native HR platform in active development at Mahindra — 20 LLM-powered modules covering Skills Gap Analysis, Interview Copilot, Bias Detection, Policy Q&A, and more. 100% in-house infrastructure, zero third-party cloud exposure."

---

## Change 3 — Voice CTA: Persistent Pulse Rings + Language Badge

**File:** `src/components/AvatarHero.tsx`

Add two persistent idle pulse rings around the avatar container (always visible, not just during voice state). These are separate from the existing voice-active rings and serve as a visual invitation.

Add a language badge `"Voice AI · EN + HI"` below the "Click to meet me" button in the idle speech bubble state. This tells visitors upfront the voice is real and multilingual.

Exact implementation:
- Two `<div>` elements absolutely positioned at `inset: -8px` and `inset: -18px`, border-radius 50%, border `1.5px solid rgba(34,211,238,0.35)` and `1px solid rgba(34,211,238,0.15)` respectively
- Animated with a CSS keyframe: `0%,100% { transform: scale(1); opacity: 0.6 } 50% { transform: scale(1.06); opacity: 0.15 }` at 2.5s and 3.2s duration
- These rings are hidden when `isVoiceActive` is true (voice-active rings take over)
- Language badge: `<p>Voice AI · EN + HI</p>` styled at 10px, uppercase, letter-spacing 0.12em, `color: var(--muted)`, rendered only in idle state below the voice CTA button

---

## Change 4 — Hero Subtitle: Signal AI Systems

**File:** `src/components/Hero.tsx`

Change the italic subtitle from:
> `Frontend Engineer — React Specialist & Performance Obsessive`

To:
> `Frontend Engineer — React · Performance · AI Systems`

---

## Change 5 — Skills: Replace Collaboration with AI Engineering

**File:** `src/components/Skills.tsx`

Replace the last `SKILLS` entry (`Collaboration`) with:

```ts
{
  icon: '🧠',
  name: 'AI Engineering',
  desc: 'Building LLM-powered features with structured prompt engineering, streaming APIs, and responsible AI guardrails.',
  tags: ['Prompt Engineering', 'LLM APIs', 'Streaming', 'Groq', 'Eval Frameworks', 'DPDP Compliance'],
}
```

---

## Change 6 — AI Chat: "How This AI Works" Expandable

**File:** `src/components/AIChat.tsx`

Add a collapsible `<details>` block at the bottom of the `.chat-box` div (below the input area, inside the chat box border). It must be visually subtle — not distracting from the chat itself.

Styling: `border-top: 1px solid var(--border)`, `padding: 10px 14px`, `font-size: 11px`.

Content when expanded:
- **Model:** Groq · llama-3.3-70b-versatile
- **Approach:** Custom system prompt containing Samir's full experience, projects, and skills. Responses are scoped to his real profile — the AI won't fabricate credentials.
- **Guardrails:** Stays on-topic, redirects off-scope questions, no hallucinated experience.

Summary label: `⚙ How this AI works` in `var(--muted)` colour, 11px uppercase tracking.

---

## Out of Scope

- No changes to routing, layout structure, or section order
- No new API endpoints
- No changes to voice logic or chat context
- `.gitignore` addition: `.superpowers/`
