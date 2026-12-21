# Top 5% Portfolio — Approach B Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement 6 targeted changes to move the portfolio from 7.8 → 9.0 by adding real adoption data, surfacing the voice feature, signalling AI engineering depth, and adding transparency.

**Architecture:** Pure content and UI changes across 5 existing components. No new files, no new API endpoints, no routing changes. Each task is independently deployable and verifiable at http://localhost:5173.

**Tech Stack:** React 18, TypeScript, Framer Motion, Tailwind CSS, Vite

---

### Task 1: Qalyst + Vynora content updates

**Files:**
- Modify: `src/components/Projects.tsx`

- [ ] **Step 1: Update Qalyst metrics**

Find the Qalyst project (`num: '04'`) and replace:
```ts
metrics: [{ val: 'Jira', label: 'Connected' }, { val: 'AI', label: 'Plans + Tests' }, { val: 'Zero', label: 'Manual Writing' }],
```
With:
```ts
metrics: [{ val: 'Jira', label: 'Connected' }, { val: 'AI', label: 'Plans + Tests' }, { val: '25', label: 'Active Users' }],
```

- [ ] **Step 2: Update Qalyst desc**

Replace:
```ts
desc: 'Eliminated planning docs and test spreadsheets entirely by connecting AI directly to Jira — developers get implementation plans, QA gets test scenarios, results auto-sync back as Jira comments with full traceability.',
```
With:
```ts
desc: 'Used by 25 engineers, QA, and managers at Mahindra — eliminates planning docs and test spreadsheets by connecting AI directly to Jira. Implementation plans and test scenarios auto-sync back as Jira comments with full traceability.',
```

- [ ] **Step 3: Update Vynora desc**

Find the Vynora project (`num: '03'`) and replace:
```ts
desc: 'AI-native HR platform in active development at Mahindra — 20 LLM-powered modules covering Skills Gap Analysis, Interview Copilot, Bias Detection, Policy Q&A, and more. 100% in-house infrastructure, zero third-party cloud exposure.',
```
With (no change needed — this was already updated correctly in a prior session. Verify it reads exactly as above. If not, apply the fix.)

- [ ] **Step 4: Verify in browser**

Open http://localhost:5173, scroll to Projects.
- Qalyst card: third metric chip shows `25 · ACTIVE USERS` (not "Zero · Manual Writing")
- Qalyst desc leads with "Used by 25 engineers..."
- Vynora desc contains "in active development at Mahindra"

- [ ] **Step 5: Commit**

```bash
git add src/components/Projects.tsx
git commit -m "content: add Qalyst 25-user adoption metric and update Vynora status"
```

---

### Task 2: Hero subtitle — signal AI Systems

**Files:**
- Modify: `src/components/Hero.tsx`

- [ ] **Step 1: Update subtitle text**

Find the `<motion.p>` italic subtitle. It currently contains:
```tsx
Frontend Engineer — React Specialist &amp; Performance Obsessive
```
Replace with:
```tsx
Frontend Engineer — React · Performance · AI Systems
```

- [ ] **Step 2: Verify in browser**

Open http://localhost:5173. The italic line below "Samir Saurabh" should read:
`Frontend Engineer — React · Performance · AI Systems`

- [ ] **Step 3: Commit**

```bash
git add src/components/Hero.tsx
git commit -m "content: update hero subtitle to include AI Systems"
```

---

### Task 3: Skills — replace Collaboration with AI Engineering

**Files:**
- Modify: `src/components/Skills.tsx`

- [ ] **Step 1: Replace the last skill card**

In `src/components/Skills.tsx`, find the last entry in `SKILLS` (the Collaboration card):
```ts
{ icon: '🤝', name: 'Collaboration', desc: 'Bridging design and engineering in agile teams — from Figma handoff to production.', tags: ['Figma', 'Agile/Scrum', 'Jira', 'REST APIs'] },
```
Replace with:
```ts
{ icon: '🧠', name: 'AI Engineering', desc: 'Building LLM-powered features with structured prompt engineering, streaming APIs, and responsible AI guardrails.', tags: ['Prompt Engineering', 'LLM APIs', 'Streaming', 'Groq', 'Eval Frameworks', 'DPDP Compliance'] },
```

- [ ] **Step 2: Verify in browser**

Scroll to Skills section. The 6th card should show:
- Icon: 🧠
- Title: "AI Engineering"
- Tags: Prompt Engineering, LLM APIs, Streaming, Groq, Eval Frameworks, DPDP Compliance
- Hover animation still works (card lifts on hover)

- [ ] **Step 3: Commit**

```bash
git add src/components/Skills.tsx
git commit -m "feat: replace Collaboration skill with AI Engineering card"
```

---

### Task 4: Voice CTA — persistent idle pulse rings + language badge

**Files:**
- Modify: `src/components/AvatarHero.tsx`

- [ ] **Step 1: Add idle pulse rings inside the avatar container**

In `src/components/AvatarHero.tsx`, find the avatar container div and the two existing ambient ring divs:
```tsx
<div ref={containerRef} className="relative" style={{ width: 'min(220px, 80vw)', height: 'min(220px, 80vw)' }}>
  {/* Ambient base rings */}
  <div className="avatar-ring-1" />
  <div className="avatar-ring-2" />
```

Immediately after the two ambient ring divs, add:
```tsx
  {/* Idle invitation rings — hidden when voice is active */}
  {!isVoiceActive && !reduceMotion && (
    <>
      <motion.div
        animate={{ scale: [1, 1.06, 1], opacity: [0.5, 0.12, 0.5] }}
        transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
        style={{
          position: 'absolute', inset: -10, borderRadius: '50%',
          border: '1.5px solid rgba(34,211,238,0.35)',
          pointerEvents: 'none',
        }}
      />
      <motion.div
        animate={{ scale: [1, 1.08, 1], opacity: [0.3, 0.08, 0.3] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
        style={{
          position: 'absolute', inset: -20, borderRadius: '50%',
          border: '1px solid rgba(34,211,238,0.18)',
          pointerEvents: 'none',
        }}
      />
    </>
  )}
```

Note: `isVoiceActive`, `reduceMotion`, and `motion` are already defined/imported in this file.

- [ ] **Step 2: Add language badge below the voice CTA button**

Find the idle state inside the speech bubble — the `{isSupported ? ( ... ) : ( ... )}` block. The current supported branch is:
```tsx
{isSupported ? (
  <button
    onClick={startVoiceExperience}
    className="meet-samir-btn"
    aria-label="Start voice conversation"
  >
    <MicIcon />
    Click to meet me
  </button>
) : (
```

Wrap the button in a fragment and add the badge directly after it:
```tsx
{isSupported ? (
  <>
    <button
      onClick={startVoiceExperience}
      className="meet-samir-btn"
      aria-label="Start voice conversation"
    >
      <MicIcon />
      Click to meet me
    </button>
    <p style={{
      fontSize: 10, color: 'var(--muted)', textAlign: 'center',
      letterSpacing: '0.12em', textTransform: 'uppercase', margin: '2px 0 0',
    }}>
      Voice AI · EN + HI
    </p>
  </>
) : (
```

- [ ] **Step 3: Verify in browser**

Open http://localhost:5173:
- Two soft concentric rings pulse around the avatar in idle state
- Below "Click to meet me": `VOICE AI · EN + HI` in muted uppercase
- Click the button to start voice — idle rings disappear, voice-state rings appear
- Stop voice — idle rings return

- [ ] **Step 4: Commit**

```bash
git add src/components/AvatarHero.tsx
git commit -m "feat: add idle pulse rings and language badge to voice CTA"
```

---

### Task 5: AI Chat — "How this AI works" expandable

**Files:**
- Modify: `src/components/AIChat.tsx`

- [ ] **Step 1: Add expandable block inside the chat box**

In `src/components/AIChat.tsx`, find the `chat-box` motion.div. It ends with:
```tsx
          <div className="chat-input-area">
            ...
          </div>
        </motion.div>
```

Insert the following between the closing `</div>` of `chat-input-area` and the closing `</motion.div>`:
```tsx
        <details style={{ borderTop: '1px solid var(--border)' }}>
          <summary style={{
            padding: '10px 14px', fontSize: 11, color: 'var(--muted)',
            letterSpacing: '0.08em', textTransform: 'uppercase', cursor: 'pointer',
            listStyle: 'none', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            userSelect: 'none',
          }}>
            <span>⚙ How this AI works</span>
            <span style={{ fontSize: 10, opacity: 0.5 }}>▾</span>
          </summary>
          <div style={{ padding: '0 14px 12px', display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontSize: 11, color: 'var(--muted)', lineHeight: 1.6 }}>
              <span style={{ color: 'var(--text)', fontWeight: 600 }}>Model: </span>
              Groq · llama-3.3-70b-versatile
            </div>
            <div style={{ fontSize: 11, color: 'var(--muted)', lineHeight: 1.6 }}>
              <span style={{ color: 'var(--text)', fontWeight: 600 }}>Approach: </span>
              Custom system prompt containing Samir's full experience, projects, and skills. Responses are scoped to his real profile — the AI won't fabricate credentials.
            </div>
            <div style={{ fontSize: 11, color: 'var(--muted)', lineHeight: 1.6 }}>
              <span style={{ color: 'var(--text)', fontWeight: 600 }}>Guardrails: </span>
              Stays on-topic, redirects off-scope questions, no hallucinated experience.
            </div>
          </div>
        </details>
```

- [ ] **Step 2: Verify in browser**

Scroll to the AI Chat section at http://localhost:5173:
- Bottom of the chat box shows `⚙ HOW THIS AI WORKS ▾` as a subtle collapsed row
- Clicking expands to show Model, Approach, Guardrails content
- Clicking again collapses it
- Sending a chat message still works, streaming still works

- [ ] **Step 3: Commit**

```bash
git add src/components/AIChat.tsx
git commit -m "feat: add 'How this AI works' expandable to chat section"
```

---

### Task 6: Housekeeping — .gitignore

**Files:**
- Modify: `.gitignore`

- [ ] **Step 1: Add .superpowers entry**

Open `.gitignore` and add this line at the end:
```
.superpowers/
```

- [ ] **Step 2: Commit**

```bash
git add .gitignore
git commit -m "chore: ignore .superpowers brainstorm directory"
```

---

### Task 7: Final verification + push

- [ ] **Step 1: Full walkthrough at http://localhost:5173**

Check each change:
1. **Hero:** Subtitle reads "Frontend Engineer — React · Performance · AI Systems"
2. **Hero avatar:** Two soft pulse rings around avatar in idle, "VOICE AI · EN + HI" below button
3. **Skills:** 6th card = "🧠 AI Engineering" with 6 tags
4. **Projects — Qalyst:** Metric shows "25 · Active Users", desc leads with "Used by 25 engineers..."
5. **Projects — Vynora:** Desc says "in active development at Mahindra"
6. **AI Chat:** "⚙ HOW THIS AI WORKS" expandable at bottom of chat box, expands/collapses correctly

- [ ] **Step 2: Push**

```bash
git push origin main
```
