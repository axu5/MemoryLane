# Memory Lane AI - Service Blueprint

## Service Overview

**Memory Lane AI** is an AI-powered digital memory companion for families preserving the life stories of their older relatives. Rather than interviewing anyone, the service **passively listens** to natural conversations, then quietly turns them into lasting, shareable memories.

A tech-savvy family member records (or uploads) a recorded conversation with an elder. Afterward, the AI transcribes it, works out who and what it's about, and produces a prefilled draft — a story, the people involved, and themes. A human confirms it in a couple of clicks. Over time, isolated recordings become a connected web of memories, a browsable family timeline, and ultimately a **printed memory album** — the physical legacy at the heart of the service.

**Guiding principle — AI suggests, the human curates.** Every AI output is a *prefilled draft*; the human's job is to confirm and correct the details the AI might get wrong, never to author from scratch. The AI is a passive listener and post-processor — it **never interrupts or engages** during a conversation.

### Accounts, Families, and Roles

* An **account** is global; a **family** is a shared workspace (a family tree + its memories).
* Accounts and families are **many-to-many**: one person can belong to several families and hold a **different position in each** (a brother in one, a father in another). Families often split along mum's-side / dad's-side, but the model isn't rigid.
* Each family has one **primary admin** (creates the family, invites members, owns billing and destructive deletes). By default, **every member has read/write** access to that family's tree and memories — collaboration over gatekeeping.
* The **operator** is the family member who runs capture. The **storyteller** (often an elder) is the source of memories and a light-touch consumer — they can read and listen, but rarely operate the app.

---

# Service Goal

* Capture personal memories from natural conversation, before they're forgotten.
* Keep the experience passive and unintrusive — never interrogate, never interrupt.
* Turn scattered recordings, photos, and notes into connected, article-style life stories.
* Let multiple family members contribute their own recollections of the same events.
* Produce a lasting physical legacy — a printed memory album — for each family member.

---

# Customer Journey

| Step | Actor      | Customer Action                                       | Expected Experience           |
| ---- | ---------- | ----------------------------------------------------- | ----------------------------- |
| 1    | Admin      | Create a family and invite members                    | In control, set up            |
| 2    | Member     | Add the storyteller to the family tree (a stub is OK) | Low-friction start            |
| 3    | Operator   | Record a conversation, or upload existing audio       | Natural and unintrusive       |
| 4    | Operator   | Tag who is telling the story (the narrator)           | Quick, one tap                |
| 5    | —          | Leave the app while the AI processes in the background | Free to walk away             |
| 6    | Operator   | Get notified the memory is ready to review            | Anticipation                  |
| 7    | Operator   | Confirm prefilled summary, people, tags, date & place | Effortless and in control     |
| 8    | Operator   | Confirm a new memory, or add to an existing one       | Confident and accurate        |
| 9    | Member     | Read the AI-generated article with photos placed in   | Feels understood              |
| 10   | Member     | Add photos, notes, or another person's retelling      | Ownership and collaboration   |
| 11   | Anyone     | Discover related memories by people, themes, or search | Nostalgia and connection      |
| 12   | Storyteller| Read or listen to their own memories                  | Reflection and joy            |
| 13   | Member     | Receive gentle "what your family experienced" reminders | Delight                       |
| 14   | Buyer      | Auto-draft an album for a specific family member      | Pride                         |
| 15   | Buyer      | Curate the album and order a printed book             | Lasting legacy                |
| 16   | Family     | Keep contributing memories across the family over time | Continuous growth             |

---

# Physical Evidence

The user interacts with the following visible touchpoints throughout the service:

* Landing page
* Account profile and family switcher (one account, many families)
* Family workspace dashboard
* Family tree (with stub nodes that enrich over time)
* Record button and audio upload
* Narrator tag selector
* Review inbox (pending memories awaiting confirmation)
* Prefilled review card (summary, people chips, theme tags, date/place)
* Memory article with inline photos
* Recollection version tabs
* Media tab (raw supplementary uploads)
* Personal and family memory timeline
* People / theme / semantic search
* Gentle resurfacing notifications
* Album builder (auto-draft + curation)
* Print checkout and shipped physical book

---

# Customer Actions

* Create or switch between families
* Build the family tree lazily as people are mentioned
* Record a conversation or upload existing audio
* Tag the narrator
* Review and confirm prefilled memory drafts
* Resolve a new memory vs. a new recollection of an existing one
* Read article-style memories and listen to them read aloud
* Add photos, notes, or additional recollections
* Browse and search memories by people, themes, and meaning
* Auto-draft, curate, and order a printed album
* Continue contributing memories over time

---

# Onstage Actions (Visible Service Actions)

The customer can directly observe the following service activities:

* Welcome the operator and storyteller
* Capture audio passively, without interjecting
* Confirm a recording was received and is processing
* Notify when a memory is ready for review
* Present prefilled drafts — summary, people, themes, date, place
* Suggest a matching existing memory to add a recollection to
* Generate an article-style memory with photos placed inline
* Surface related memories and search results
* Send gentle, opt-in resurfacing reminders
* Auto-draft a person's album and lay out its pages
* Take print orders and confirm fulfillment

---

# Backstage Actions (Invisible Service Processes)

These activities occur behind the scenes and are invisible to the user:

* Account authentication and per-family access control
* Secure storage of audio, photos, and notes
* Speech transcription
* Extraction of time, place, people, and themes
* Semantic matching / event-identity resolution (same event vs. similar-but-different)
* Kin-term resolution through the narrator's position in the tree
* Theme normalization against the family's evolving vocabulary
* Canonical article (re)generation as recollections and media are added
* Vector indexing for semantic search
* Modeling memories as self-contained, fully-linked Convex documents
* Print-ready PDF generation
* Payment and print-on-demand fulfillment

---

# Support Processes

The service is supported by the following infrastructure:

* Convex database (memories as portable, render-once documents)
* Secure media storage
* Speech recognition
* AI language model (extraction, article generation)
* Computer vision (photo enrichment as a prefill source)
* Speech synthesis (article read-aloud on the consumption side only)
* Vector / semantic search
* People-graph and theme-vocabulary services
* Timeline management
* Privacy, access control, and multi-family membership
* Push notification service
* Stripe payments
* Print-on-demand vendor integration
* System monitoring and maintenance

---

## Scope Notes (v1)

**In scope:** passive capture (in-app record + universal audio upload), async review inbox (hidden until approved), prefill-and-confirm for memories / people / tags, article-style memories, recollections and media tabs, lazy family tree with stub nodes, multi-family accounts, people/theme/semantic discovery, gentle resurfacing, person/theme/era albums, print-on-demand checkout.

**Deferred:** telephony / in-app call recording (upload covers it), speaker diarization and auto-narrator detection, ambient long-session segmentation, external *digital* sharing (only printed books cross the family boundary), self-print PDF tier, full user-facing data portability (an architecture posture, not yet a promise).

**Open questions:** consent and privacy for recording elders and naming third parties; edit/delete governance when every member has write access.
