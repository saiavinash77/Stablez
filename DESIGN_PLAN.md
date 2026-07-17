# Stablez Design System & UX Plan
## Astryx-Inspired Redesign v1.0

---

## 1. Design Philosophy

### Core Principle
> "The candidate is already stressed. The UI should feel like a calm, professional command center — not another confusing job board."

### Emotional Goals
| User | Feeling We Want |
|------|----------------|
| Laid-off candidate | "This platform respects my time and skills" |
| Recruiter | "I can trust these scores. This saves me hours" |
| Job switcher | "I'm investing in myself, not begging for jobs" |

### Visual Language (Astryx-Compatible)
- **Surface hierarchy**: Deep base → Elevated cards → Floating actions
- **Typography**: Inter (already loaded), clear scale from caption to display
- **Motion**: Subtle, purposeful. No bounce. No jank.
- **Shape**: `rounded-2xl` for cards, `rounded-full` for pills, `rounded-xl` for inputs
- **Spacing**: 4px grid. Comfortable (16-24px) inside cards, generous (32-48px) between sections

---

## 2. Color System (Dark-First)

Since the entire app is already dark, we commit to it fully.

| Token | Hex | Usage |
|-------|-----|-------|
| `--bg-base` | `#07070a` | Deepest background |
| `--bg-surface` | `#0f0f16` | Cards, panels |
| `--bg-surface-raised` | `#16161f` | Hover states, active items |
| `--border-subtle` | `#1e1e2a` | Card borders |
| `--border-default` | `#2a2a3a` | Input borders, dividers |
| `--text-primary` | `#f0f0f5` | Headlines, primary text |
| `--text-secondary` | `#8a8a9a` | Labels, metadata |
| `--text-tertiary` | `#5a5a6a` | Disabled, placeholders |
| `--accent` | `#f59e0b` | Primary actions, scores, highlights |
| `--accent-glow` | `rgba(245,158,11,0.15)` | Hover glows, focus rings |
| `--success` | `#22c55e` | Verified, strengths, positive |
| `--warning` | `#f97316` | Areas to improve, caution |
| `--danger` | `#ef4444` | Errors, proctoring alerts |
| `--info` | `#3b82f6` | Links, secondary actions |

### Score Color Logic
| Score | Color | Badge Style |
|-------|-------|-------------|
| 18-20 | `#22c55e` | Solid green, white text |
| 14-17 | `#f59e0b` | Solid amber, black text |
| 10-13 | `#f97316` | Solid orange, white text |
| <10 | `#ef4444` | Solid red, white text |

---

## 3. Typography Scale

| Token | Size | Weight | Line Height | Usage |
|-------|------|--------|-------------|-------|
| Display | 48px | 700 | 1.1 | Landing hero, score number |
| H1 | 32px | 700 | 1.2 | Page titles |
| H2 | 24px | 600 | 1.3 | Section headers |
| H3 | 18px | 600 | 1.4 | Card titles |
| Body | 14px | 400 | 1.6 | Paragraphs, descriptions |
| Caption | 12px | 500 | 1.5 | Labels, metadata, timestamps |
| Mono | 13px | 400 | 1.5 | Timestamps, code, scores |

---

## 4. Component Specs

### Card
```
bg: bg-surface
border: 1px solid border-subtle
border-radius: 16px (rounded-2xl)
padding: 24px
hover: border-color shifts to border-default, subtle shadow
```

### Button (Primary)
```
bg: accent (#f59e0b)
text: black
border-radius: 12px (rounded-xl)
padding: 12px 24px
font-weight: 600
hover: brightness(1.1), scale(1.02)
active: scale(0.98)
```

### Button (Secondary / Ghost)
```
bg: transparent
border: 1px solid border-default
text: text-primary
border-radius: 12px
hover: bg-surface-raised
```

### Badge (Score)
```
bg: dynamic by score
text: white or black (contrast)
border-radius: 999px (rounded-full)
padding: 4px 12px
font-weight: 700
font-size: 12px
```

### Input
```
bg: bg-base
border: 1px solid border-subtle
border-radius: 12px
padding: 12px 16px
focus: border-accent, ring 2px accent-glow
placeholder: text-tertiary
```

### Progress Bar
```
bg-track: border-subtle
bg-fill: accent or dynamic
border-radius: 999px
height: 8px
```

---

## 5. Layout Architecture

### Global Shell
```
┌──────────────────────────────────────────┐
│  Sidebar (collapsed on mobile)            │
│  ┌─ Logo                                │
│  ├─ Nav Items (icon + label)            │
│  ├─ Divider                             │
│  ├─ Secondary Actions                   │
│  └─ User Card (avatar + name + role)    │
│                                          │
│  ┌────────────────────────────────────┐ │
│  │  Top Bar (breadcrumb + actions)    │ │
│  ├────────────────────────────────────┤ │
│  │                                    │ │
│  │  Main Content Area                 │ │
│  │                                    │ │
│  └────────────────────────────────────┘ │
└──────────────────────────────────────────┘
```

**Key Decision**: Sidebar navigation (not top nav) for persistent context. Candidates and recruiters get different nav items.

### Responsive Breakpoints
| Name | Width | Behavior |
|------|-------|----------|
| Mobile | < 768px | Sidebar hidden, bottom tab bar |
| Tablet | 768-1024px | Sidebar collapses to icons only |
| Desktop | > 1024px | Full sidebar, spacious layout |

---

## 6. Page-by-Page UX Changes

### A. Scorecard Page ( recruiter-facing — THE most important page)

**Current Problems:**
- Plain layout, no visual hierarchy
- Score circle is small and doesn't feel like a credential
- No "Share" or "Download" CTAs
- Transcript is a wall of text
- Radar chart is isolated, no context

**UX Improvements:**
1. **Certificate Header**: Large score display with grade badge, like a diploma
2. **Dimension Breakdown**: Progress bars with scores, not just radar chart
3. **Recruiter CTA Banner**: "Interested in this candidate?" section (when viewed by recruiter)
4. **Share Actions**: "Copy Link", "Download PDF", "Share to LinkedIn"
5. **Transcript Accordion**: Collapsible Q&A pairs, not open wall
6. **Role Fit Callout**: Prominent banner with recommendation

**Visual:** Dark certificate-style card with subtle gradient border glow on the score section.

---

### B. Voice Interview Page (core magic moment)

**Current Problems:**
- Orb is a CSS div, not visually stunning
- No countdown timer for responses
- Transcript is plain text, hard to scan
- Proctoring bar is cramped at bottom
- No "skip/repeat question" affordance

**UX Improvements:**
1. **Immersive Orb**: Larger, with animated ring states (idle pulse, speaking wave, listening ring)
2. **Question Card**: Current question displayed prominently, not just in transcript
3. **Response Timer**: Optional countdown per question (shows preparation)
4. **Better Transcript**: AI messages left, user messages right — chat bubble style
5. **Floating Proctor**: Compact status dots in top-right corner, not bottom bar
6. **Emergency Exit**: "I need a break" button (pauses, doesn't penalize)

**Visual:** Full-bleed dark experience. Orb is the hero. Everything else is peripheral.

---

### C. Candidate Dashboard (daily hub)

**Current Problems:**
- Stats cards are flat, no visual spark
- "Quick Actions" are just a row of buttons — no hierarchy
- No progress indicator for "how close am I to being interview-ready?"
- Interview history is a plain list
- No sense of "what should I do next?"

**UX Improvements:**
1. **Welcome + Next Action Hero**: Big banner saying "Complete your voice interview to unlock your scorecard" or "Your scorecard is ready — share it!"
2. **Stats with Sparklines**: Mini trend charts for score over time
3. **Progress Rail**: Visual stepper (Onboarded → Interview Ready → Score Earned → Profile Shared)
4. **Interview History as Timeline**: Vertical timeline with score badges, not a flat list
5. **Community Activity Teaser**: "3 new posts in React Engineers" widget
6. **AI Coach Quick Prompt**: One-tap "Help me prepare for system design interviews"

**Visual:** Dashboard = command center. Everything points to "what's next."

---

### D. Recruiter Dashboard (density + scanability)

**Current Problems:**
- Table is cramped and hard to scan
- No candidate cards with visual identity
- Search is just two inputs, no filters
- Shortlist is separate section, not integrated
- No "saved search" or alert concept

**UX Improvements:**
1. **Candidate Cards (not table)**: Avatar, name, score badge, top 3 skills, one-line bio, action buttons
2. **Filter Sidebar**: Skills multi-select, score range slider, experience level, layoff recency
3. **Saved Searches**: "Ex-Meta React Devs, Score > 15" — save and get alerts
4. **Shortlist Drawer**: Slide-out panel for shortlisted candidates, not a separate section
5. **Bulk Actions**: Select multiple → "Add to Campaign", "Export CSV", "Email Scorecards"
6. **Analytics Mini-Charts**: Visual trend of pipeline (viewed → shortlisted → interviewed → hired)

**Visual:** Dense but organized. Recruiters scan fast. Cards > tables.

---

### E. Communities / Feed (social polish)

**Current Problems:**
- Composer is just a textarea — no rich context
- Posts lack visual weight
- No "trending" or "hot" sorting
- Comments are cramped
- No reactions beyond like

**UX Improvements:**
1. **Composer with Context**: Show "Posting to [Community Name]" with topic suggestions
2. **Post Cards with Elevation**: Distinct visual layers, better avatar treatment
3. **Engagement Bar**: Like, Comment, Share, Bookmark
4. **Comment Thread**: Nested replies with "Reply" affordance
5. **Trending Topics Sidebar**: "#layoff-support", "#interview-tips", "#hiring-now"
6. **Pinned Posts**: Community admins can pin important announcements

**Visual:** Social but professional. Not Twitter, not LinkedIn — somewhere focused.

---

### F. Landing Page (emotional hook)

**Current Problems:**
- Clean but generic
- No social proof ("500+ laid-off engineers assessed")
- No trust signals (partner logos, press mentions)
- Single CTA, no secondary paths
- No "see a sample scorecard" teaser

**UX Improvements:**
1. **Emotional Hero**: "The layoff wasn't your fault. Your next chapter starts here." + animated stats counter
2. **Sample Scorecard Teaser**: Interactive preview — "See what recruiters see"
3. **Social Proof Band**: "Trusted by recruiters at [logos]" + "500+ verified candidates"
4. **How It Works (Interactive)**: Step-by-step with progress animation
5. **Testimonials**: Real quotes (or realistic placeholders) from candidates and recruiters
6. **Dual CTA**: "I'm Laid Off" (warm, empathetic) + "I'm Hiring" (professional, direct)

**Visual:** Dark with warm amber accents. Professional but human.

---

## 7. Animation & Motion Specs

| Animation | Duration | Easing | Trigger |
|-----------|----------|--------|---------|
| Page load fade | 300ms | ease-out | On mount |
| Card hover lift | 200ms | ease-in-out | Mouse enter |
| Button press | 100ms | ease-out | Active |
| Orb pulse | 2s | ease-in-out | Infinite loop |
| Score count-up | 1s | ease-out | On viewport |
| Toast slide-in | 300ms | cubic-bezier(0.16, 1, 0.3, 1) | On event |
| Modal backdrop | 200ms | ease-out | On open |
| Sidebar collapse | 250ms | ease-in-out | On toggle |

---

## 8. Accessibility Checklist

- [ ] All interactive elements have focus rings (accent color, 2px)
- [ ] Color is not the only indicator (scores have labels + icons)
- [ ] Text meets WCAG AA contrast (4.5:1 for body, 3:1 for large)
- [ ] Keyboard navigation works throughout (Tab order, Enter to activate)
- [ ] Reduced motion support (`@media (prefers-reduced-motion: reduce)`)
- [ ] Screen reader labels on all icon-only buttons
- [ ] ARIA live regions for toast notifications

---

## 9. File Structure

```
frontend/
├── app/
│   ├── globals.css                 # Design tokens + Tailwind
│   ├── layout.tsx                  # Root layout with Inter font
│   ├── page.tsx                    # Landing page (redesigned)
│   ├── candidate/
│   │   ├── dashboard/
│   │   │   └── page.tsx            # Redesigned
│   │   ├── feed/
│   │   │   └── page.tsx            # Redesigned
│   │   └── ...
│   ├── recruiter/
│   │   └── dashboard/
│   │       └── page.tsx            # Redesigned
│   ├── interview/
│   │   └── [sessionId]/
│   │       ├── page.tsx            # Redesigned
│   │       └── interview.css       # Updated
│   ├── scorecard/
│   │   └── [sessionId]/
│   │       ├── page.tsx            # Redesigned
│   │       └── scorecard.css       # Updated
│   └── ...
├── components/
│   ├── ui/                         # Design system components
│   │   ├── AppShell.tsx            # Sidebar + main layout
│   │   ├── Card.tsx                # Surface card
│   │   ├── Badge.tsx               # Score/status badge
│   │   ├── Button.tsx              # Primary/secondary/ghost
│   │   ├── ProgressBar.tsx         # Score visualization
│   │   ├── Avatar.tsx              # User avatar with initials
│   │   ├── EmptyState.tsx          # Illustrative empty states
│   │   ├── Toast.tsx               # Notification toast
│   │   └── Skeleton.tsx            # Loading skeletons
│   ├── candidate/
│   │   ├── CandidateNav.tsx        # Sidebar nav for candidates
│   │   ├── ScoreCard.tsx           # Mini scorecard widget
│   │   └── InterviewTimeline.tsx   # History timeline
│   └── recruiter/
│       ├── RecruiterNav.tsx        # Sidebar nav for recruiters
│       ├── CandidateCard.tsx       # Search result card
│       └── FilterPanel.tsx         # Search filters
├── lib/
│   ├── api.ts                      # (existing, no change)
│   └── utils.ts                    # cn() helper, formatters
└── public/
    └── (assets)
```

---

## 10. Implementation Order

| Phase | Pages | Effort |
|-------|-------|--------|
| 1 | Design tokens, globals.css, AppShell, shared components | 1 day |
| 2 | Scorecard (most impactful for recruiters) | 1 day |
| 3 | Candidate Dashboard + Recruiter Dashboard | 2 days |
| 4 | Voice Interview + Feed | 2 days |
| 5 | Landing page + Polish | 1 day |

**Total: ~1 week of focused work.**

---

*Plan v1.0 — Built for Stablez by AI Designer*
