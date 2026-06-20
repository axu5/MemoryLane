# Memory Lane AI - Service Blueprint

## Service Overview

**Memory Lane AI** is an AI-powered digital memory companion for families preserving the life stories of their older relatives. Rather than interviewing anyone, the service **passively listens** to natural conversations, then quietly turns them into lasting, shareable memories.

A tech-savvy family member records (or uploads) a recorded conversation with an elder. Afterward, the AI transcribes it, works out who and what it's about, and produces a prefilled draft — a story, the people involved, and themes. A human confirms it in a couple of clicks. Over time, isolated recordings become a connected web of memories and a browsable family timeline.

**Guiding principle — AI suggests, the human curates.** Every AI output is a *prefilled draft*; the human's job is to confirm and correct the details the AI might get wrong, never to author from scratch. The AI is a passive listener and post-processor — it **never interrupts or engages** during a conversation.

### Accounts, Families, and Roles

* An **account** is used by a family member to access the app and manage their family memory workspace.
* A **family** is a shared workspace containing a family tree and its memories.
* Each family has one **primary admin** who creates the family, manages account details, reviews data settings, and handles destructive deletes.
* The **operator** is the family member who runs capture. The **storyteller** often an elder, is the source of memories and a light-touch consumer — they can read their own memories, but rarely operate the app.

---

# Service Goal

* Capture personal memories from natural conversation, before they're forgotten.
* Keep the experience passive and unintrusive — never interrogate, never interrupt.
* Turn scattered recordings, photos, and notes into connected, article-style life stories.
* Connect memories to family members through a simple family tree.
* Help families browse, review, and preserve meaningful stories over time.

---

# Customer Journey

| Step | Actor    | Customer Action                                        | Expected Experience       |
| ---- | -------- | ------------------------------------------------------ | ------------------------- |
| 1    | Admin    | Create an account and family workspace                 | In control, set up        |
| 2    | Member   | Add the storyteller to the family tree                 | Low-friction start        |
| 3    | Operator | Record a conversation, or upload existing audio        | Natural and unintrusive   |
| 4    | Operator | Tag who is telling the story, if known                 | Quick, optional           |
| 5    | —        | Leave the app while the AI processes in the background | Free to walk away         |
| 6    | Operator | Get notified the memory is ready to review             | Anticipation              |
| 7    | Operator | Confirm prefilled summary, people, tags, date & place  | Effortless and in control |
| 8    | Operator | Review and approve the generated memory article        | Confident and accurate    |
| 9    | Member   | Read the AI-generated article with photos              | Feels understood          |
| 10   | Member   | Add photos, notes, or corrections                      | Ownership and control     |
| 11   | Anyone   | Discover related memories by people, themes, or date   | Nostalgia and connection  |
| 12   | Family   | Keep contributing memories across the family over time | Continuous growth         |

---

# Physical Evidence

The user interacts with the following visible touchpoints throughout the service:

* Account profile and settings
* Family workspace
* Family tree with profile nodes that enrich over time
* Record button and audio upload
* Narrator tag selector
* Review inbox / pending memories awaiting confirmation
* Prefilled review card with summary, people chips, theme tags, date, and place
* Memory article with photos
* Personal and family memory timeline
* People and theme browsing
* Gentle resurfacing notifications
* Data storage policy and subscription management

---

# Customer Actions

* Create an account and family workspace
* Build the family tree lazily as people are mentioned
* Record a conversation or upload existing audio
* Tag the narrator
* Review and confirm prefilled memory drafts
* Read article-style memories
* Add photos, notes, or corrections
* Browse and search memories by people, themes, dates, and tags
* Review account details, data storage policy, and subscription settings
* Continue contributing memories over time

---

# Onstage Actions (Visible Service Actions)

The customer can directly observe the following service activities:

* Welcome the operator and storyteller
* Capture audio passively, without interjecting
* Confirm a recording was received and is processing
* Notify when a memory is ready for review
* Present prefilled drafts — summary, people, themes, date, place
* Generate an article-style memory
* Suggest people, tags, dates, and family connections for confirmation
* Surface related memories and search results
* Send gentle, opt-in resurfacing reminders

---

# Backstage Actions (Invisible Service Processes)

These activities occur behind the scenes and are invisible to the user:

* Account authentication and family access control
* Secure storage of audio, photos, and notes
* Speech transcription
* Extraction of time, place, people, and themes
* Kin-term resolution through the narrator's position in the tree
* Theme normalization against the family's evolving vocabulary
* Article generation and regeneration when the user edits details
* Modeling memories as self-contained, fully-linked documents
* Push notification handling
* Privacy, access control, and data deletion logic
* System monitoring and maintenance

---

# Support Processes

The service is supported by the following infrastructure:

* Convex database or equivalent backend database
* Secure media storage
* Speech recognition
* AI language model for extraction and article generation
* Computer vision for photo enrichment as a prefill source
* People-graph and theme-vocabulary services
* Timeline management
* Privacy and access control
* Push notification service
* Subscription management
* System monitoring and maintenance

---

## Scope Notes (v1)

**In scope:** passive capture through in-app recording and audio upload, async review inbox, prefill-and-confirm for memories / people / tags / dates / places, article-style memories, photo upload at the top of memory articles, lazy family tree with profile nodes, person profiles, memory browsing by recent / timeline / people / themes, simple search and filtering, gentle resurfacing reminders, account settings, data storage policy, and subscription management.

**Deferred:** telephony / in-app call recording, speaker diarization and auto-narrator detection, ambient long-session segmentation, landing page, printed books, album builder, print checkout, external digital sharing, full multi-family switching, advanced semantic search, read-aloud, recollection version tabs, media tab for raw supplementary uploads, self-print PDF tier, full user-facing data portability, payment and print-on-demand fulfillment.

**Open questions:** consent and privacy for recording elders and naming third parties; edit/delete governance; how much family collaboration is needed in the first version; how subscription should affect storage, recording length, and AI processing limits.

---

# Removed / Deferred Parts and Justifications

This section documents the parts removed from the original maximalistic service blueprint and explains why they are not included in the first MVP scope.

## 1. Landing page

**Removed from v1:** landing page and website touchpoints.

**Justification:** The current priority is the mobile app experience. A website can be created later to explain the product and drive downloads, but it is not required to validate the core app flow.

---

## 2. Printed memory album and book ordering

**Removed from v1:** printed memory album, album builder, print checkout, shipped physical book, print-ready PDF generation, print-on-demand vendor integration.

**Justification:** Printed books are a strong future monetization and legacy feature, but they add significant product, design, payment, logistics, and vendor complexity. The MVP should first prove that users want to record memories, review AI-generated articles, and connect them to family members.

---

## 3. Auto-drafted albums

**Removed from v1:** auto-drafting an album for a specific family member, person/theme/era albums, and album page layout.

**Justification:** Albums depend on having enough approved memories first. This feature makes more sense after users have already built a meaningful archive.

---

## 4. Full multi-family account model

**Removed from v1:** many-to-many account/family membership, family switcher, and different roles across multiple families.

**Justification:** Multi-family logic is useful later, but it increases onboarding, permissions, navigation, and database complexity. For the first version, one account with one active family workspace is enough.

---

## 5. Broad read/write family collaboration

**Removed from v1:** default read/write access for every family member.

**Justification:** Collaboration rules create governance issues: who can edit memories, delete people, approve AI suggestions, or change sensitive family information. For v1, the primary admin/operator model is simpler and safer.

---

## 6. Recollection version tabs

**Removed from v1:** multiple recollections of the same event and version tabs.

**Justification:** Supporting several versions of the same memory requires event-matching logic, conflict handling, and more complex UI. The MVP can start with one article per recording and allow edits later.

---

## 7. Media tab for raw supplementary uploads

**Removed from v1:** separate media tab for raw supplementary uploads.

**Justification:** Photos are still supported, but only as simple memory article attachments. A separate media library would add another content-management area before the core recording-to-article flow is validated.

---

## 8. Advanced semantic search

**Removed from v1:** people / theme / semantic search and vector indexing as a core user-facing feature.

**Justification:** Basic search and filtering by title, tags, people, and dates is enough for the first version. Semantic search can be added later when there is more content in the archive.

---

## 9. Speech synthesis / read-aloud

**Removed from v1:** listening to memories read aloud by synthetic speech.

**Justification:** Read-aloud is useful for accessibility and elder users, but it is not required for the first product loop. The original audio can still be preserved and listened to.

---

## 10. Event-identity resolution

**Removed from v1:** resolving whether a recording is a new memory or another recollection of an existing event.

**Justification:** This is technically complex and could create incorrect merges. In v1, each approved recording can become its own memory article unless the user manually edits or links it later.

---

## 11. Payment and print-on-demand fulfillment

**Removed from v1:** Stripe payments and print-on-demand fulfillment.

**Justification:** Payments may still be needed for subscription management, but print-related payment and fulfillment are not part of the first mobile app scope.

---

## 12. Full user-facing data portability

**Removed from v1:** full export/data portability promise.

**Justification:** Data portability is important architecturally, but promising a complete export feature in v1 could create legal and technical obligations before the core product is stable.

---

## 13. External digital sharing

**Removed from v1:** sharing memories outside the family boundary.

**Justification:** Sharing introduces privacy, consent, and permission concerns. The first version should focus on private family preservation.

---

## 14. Speaker diarization and auto-narrator detection

**Removed from v1:** automatic speaker separation and automatic narrator detection.

**Justification:** These features are useful but error-prone. The MVP should let users manually assign the narrator or confirm AI suggestions.

---

## 15. Ambient long-session segmentation

**Removed from v1:** automatically splitting long ambient recordings into separate memories.

**Justification:** This requires advanced segmentation and may produce confusing results. The first version should work with intentional recordings and uploaded audio files.

---

## 16. Telephony / in-app call recording

**Removed from v1:** phone call recording or in-app call recording.

**Justification:** Call recording adds platform, legal, and consent complexity. Audio upload covers the main need for existing recordings.

---

# Current MVP Summary

The revised v1 scope focuses on one clear product loop:

**Record or upload audio → AI creates a draft article → user reviews and confirms → memory is saved → memory connects to family members.**

This makes the product easier to design, build, test, and explain while preserving the long-term vision of a richer family memory archive.
