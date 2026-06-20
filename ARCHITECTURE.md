# Memory Lane AI — Mobile Architecture (iOS-first React Native)

> Source documents: [README.md](README.md), [Designs/DESIGN_PROGRESS.md](Designs/DESIGN_PROGRESS.md), and the Pencil design file [Designs/Memory-Lane-design-draft.pen](Designs/Memory-Lane-design-draft.pen). This document translates the **actual** Pencil screens, components, and design tokens into a concrete React Native implementation plan. Where the README and the Pencil file differ in scope, the **Pencil file is the source of truth for UI/navigation** and the README is the source of truth for product scope and service principles.

**Core product principle — AI suggests, the human curates.** Every AI output (article text, title, tags, dates, people, family relationships, summaries) is a **draft / suggestion** until a human confirms it. The architecture below makes this a first-class concept: AI output is stored separately from approved data, carries an explicit status (`pending`, `confirmed`, `edited`, `ignored`, `decided_later`), and never mutates the approved family tree or memory archive without an explicit confirmation action.

---

## 1. Product Architecture Summary

### What the app does

Memory Lane AI is an iOS-first React Native app for **preserving family memories from natural conversation**. A tech-savvy family member (the *operator*) records or uploads a conversation with an elder (the *storyteller*). The audio is processed by AI on the backend, which transcribes it, extracts people / dates / places / themes, and writes a **draft memory article**. The operator reviews the draft, confirms or edits the AI's suggestions, and approves it. Approved memories are browsable by recent / timeline / people / themes, and are linked to people in a lazily-built **family tree**.

The app is a **passive capture + async review** product, not a real-time assistant. The AI never interrupts a conversation; it only post-processes recordings.

### Why iOS-first

The Pencil design is an iPhone concept (390 pt-wide artboards, 36 pt corner radii, frosted bottom tab bar, status-bar treatment). The first release targets iPhone and is architected around iOS platform behavior:

- **iOS audio session** behavior (recording category, interruption handling, background audio constraints).
- **iOS permissions** model (microphone, photo library, notifications) with `Info.plist` usage strings.
- **iOS file/audio picker** (`UIDocumentPickerViewController`) and **photo picker** (`PHPicker`) semantics.
- **iOS push notifications** via APNs for the "memory ready to review" loop.
- **iOS safe areas**, Dynamic Type, large tap targets, and the native bottom-tab look.
- **TestFlight** as the distribution path for the MVP.

Android is a **deferred** target (see §18). The architecture keeps platform-specific behavior behind a thin `platform/` boundary so Android can be added later without rewriting feature code.

### Main product loop

```mermaid
flowchart TD
    A[Record or upload audio] --> B[Add optional details<br/>narrator, people, date, place, language]
    B --> C[AI processes recording<br/>upload → transcribe → extract → draft]
    C --> D[AI creates a DRAFT memory article<br/>+ suggestions for people / tags / tree links]
    D --> E[User reviews, edits, confirms suggestions]
    E -->|Approve| F[Memory is saved<br/>status: approved]
    E -->|Save as draft| G[Memory stays a draft]
    F --> H[Memory is linked to people in the family tree]
    H --> A
```

This is the same loop stated in the README's "Current MVP Summary" and the DESIGN_PROGRESS overview:

> Record or upload audio → AI processes it → AI drafts a memory article → user reviews and approves → memory connects to the family tree.

### Main app areas

Four areas, three of which are bottom tabs (matching the Pencil **Frosted Bottom Tab Bar** component, which has exactly three items: **Record / Memories / Family Tree**). Settings/profile is **not** a tab.

| Area | Surface | Entry point |
| --- | --- | --- |
| **Record** | Bottom tab | Capture / upload + "Needs Your Attention" inbox |
| **Memories** | Bottom tab | Browse approved memories (Recent / Timeline / People / Themes) |
| **Family Tree** | Bottom tab | Visual tree, person profiles, AI tree suggestions |
| **Settings / Profile** | Top-right profile/settings icon → modal/stack | Account, data storage policy, subscription |

The "account" and "settings" icons appear top-right on Record Home, Memories Home, and Family Tree Main in the Pencil file (`user` icon button / `settings` button). Settings is reached from there, never from the tab bar.

---

## 2. Design-Driven Architecture

This section maps the **actual Pencil frames** to app modules and screens. Every screen below exists as a top-level frame in [Designs/Memory-Lane-design-draft.pen](Designs/Memory-Lane-design-draft.pen).

### 2.1 Record Flow (module: `recording` + `aiReview`)

| Pencil frame | Screen | Notes from the design |
| --- | --- | --- |
| `Record Flow - Record Home` | `RecordHomeScreen` | Greeting ("Good afternoon, Oleksandr"), heading "Capture a family memory", **Start Card** (large forest mic circle + "Start Recording" + **Upload Audio** secondary button), **Memory Prompt Card** ("Use a Memory Prompt"), and **"Needs Your Attention"** section with three item types: *Recording ready for review*, *Missing narrator* (chevron → MissingNarrator), *AI suggestions waiting*. Has bottom tab bar. |
| `Record Flow - Missing Narrator` | `MissingNarratorScreen` | Handles recordings that need a narrator before AI processing. No tab bar (focused task). |
| `Record Flow - Prompt Selection` | `PromptSelectionScreen` | Optional guided prompts (Childhood, Family, Work…) or free recording. Has tab bar. |
| `Record Flow - Recording Screen` | `RecordingScreen` | Minimal capture screen, pause/stop/finish. No tab bar (full-focus). |
| `Record Flow - Add Recording Details` | `AddRecordingDetailsScreen` | Optional metadata form using the **Form Field** component: *Narrator*, *Other people mentioned*, *Approximate date or period*, *Place*, *Language*. AI note: "AI suggested fields are private until you approve the draft." Actions: **Process Recording** (primary) / **Skip for now** (secondary). |
| `Record Flow - Processing Screen` | `ProcessingScreen` | "Creating your memory article" + "You can leave the app. We'll notify you when the article is ready." Uses the **Processing State** component and a step list: *Uploading recording → Transcribing conversation → Finding people, dates, and themes → Writing article draft → Ready for review*. Trust note: "The article stays a draft until you review, confirm, and save it." |
| `Record Flow - Article Review` | `ArticleReviewScreen` | The heart of "AI suggests, human curates". Nav shows "Draft review" / "Draft until approved". Sections: photo upload area, **editable generated title** ("Peach Jam Sundays"), **Memory details** metadata card with a "Needs confirmation" badge (Narrator / People mentioned / Date / Place / Tags), **AI Suggestions card** (chips + **Confirm / Edit / Ignore** actions), the **generated article body** (editable), **View Full Transcript** / **Listen to Original Recording**, then the CTA stack: **Approve and Save Memory** / **Save as Draft** / **Delete Recording**. |

### 2.2 Memories Flow (module: `memories`)

| Pencil frame | Screen | Notes from the design |
| --- | --- | --- |
| `Memories Flow - Memories Home` | `MemoriesHomeScreen` | Heading "Memories" + account button, **search bar** ("Search family memories"), a **grouping control** (Recent / Timeline / People / Themes — segmented pills), **filter chips** (All, Childhood, Family, Work, Places, With photos, Needs review), and a list of **Memory Card** components. Has tab bar. |
| `Memories Flow - Timeline View` | `TimelineViewScreen` | Memories grouped by decade; supports approximate / unknown dates. Reached via the grouping control. Has tab bar. |
| `Memories Flow - People View` | `PeopleViewScreen` | Memories grouped by person, distinguishing *told by* vs *about*. Has tab bar. |
| `Memories Flow - Themes View` | `ThemesViewScreen` | Memories grouped by recurring themes (Childhood, Family traditions, Work, Places). Has tab bar. |
| `Memories Flow - Memory Article Detail` | `MemoryArticleScreen` | Editorial reading layout (Newsreader display type for the title, Inter/ink body). No tab bar. |
| `Memories Flow - Edit Memory` | `EditMemoryScreen` | Post-approval editing of text, metadata, photos, people links. No tab bar. |

> Note: in the Pencil file, Timeline / People / Themes are **separate top-level frames** but are conceptually the four view modes of `MemoriesHomeScreen`'s grouping control. The architecture models them as one tab stack with a shared view-mode state (see §4) so the segmented control swaps the list renderer without losing search/filter state.

### 2.3 Family Tree Flow (modules: `familyTree` + `aiReview`)

| Pencil frame | Screen | Notes from the design |
| --- | --- | --- |
| `Family Tree Flow - Family Tree Main` | `FamilyTreeScreen` | Heading "Family Tree" + settings button, a **zoomable canvas** with **Person Node** cards (photo dot + first name + relation), **empty/add nodes** (Add parent / Add partner / Add child), **zoom controls** (e.g. "82%"), a **Full screen** button, an **AI suggestions** button (its `metadata.target` points at the AI suggestions frame), plus a **selected-person panel** (stats: memories / photos / relatives), linked memories, and a "Record about \<person\>" button. Has tab bar. |
| `Family Tree Flow - Full Screen Tree` | `FullScreenTreeScreen` | Expanded canvas with zoom controls. Has tab bar. |
| `Family Tree Flow - AI Family Tree Suggestions` | `AIFamilyTreeSuggestionsScreen` | Heading "AI found possible family connections", a **trust notice**: "AI never changes the family tree without your confirmation.", and **AI Suggestion Card**s with a confidence badge ("AI suggested · mentioned 4 times" / "needs confirmation" / "possible duplicate") and four actions: **Add as new / Link existing / Ignore / Decide later**. No tab bar. |
| `Family Tree Flow - Add Edit Person` | `AddEditPersonScreen` | Manual person entry/edit form (relationship fields). No tab bar. |
| `Family Tree Flow - Person Profile` | `PersonProfileScreen` | Hero (large photo, full name e.g. "Maria Koval", relation "Aunt to Oleksandr", Born/Died), an **AI Biography Summary card** ("This AI-generated summary is a draft until a family member confirms it"), a **Photo album**, **Memories told by this person**, **Memories about this person**, and actions **Add memory about this person** / **Edit profile**. No tab bar. |

### 2.4 Design System (module: `designSystem`)

The Pencil `Design System - Memory Lane AI` frame plus 9 reusable components define the visual language:

| Pencil component | Maps to |
| --- | --- |
| `Component - Primary Button` | `Button` (variant: `primary`) — forest-cta fill, white label, used for "Approve and Save Memory", "Process Recording", etc. |
| `Component - Secondary Button` | `Button` (variant: `secondary`) — sage fill / forest label, used for "Upload Audio", "Save as Draft", "Skip for now". |
| `Component - Person Chip` | `Chip` (variant: `person`) |
| `Component - Form Field` | `FormField` |
| `Component - Memory Card` | `MemoryCard` |
| `Component - AI Suggestion Card` | `AISuggestionCard` |
| `Component - Processing State` | `ProcessingState` |
| `Component - Frosted Bottom Tab Bar` | `BottomTabBar` (custom tab bar, frosted/`background_blur`, pill shape, 3 tabs) |
| `Component - Empty State` | `EmptyState` |

Design tokens captured from the Pencil variables (`get_variables`): warm **cream** background, deep **forest** brand, **forest-cta** action green, **gold** accent, **sage** surfaces, editorial type (Newsreader display + Inter UI + Geist Mono for data). Full token table in §10.

These design areas are treated as **separate but connected modules**: `designSystem` owns the primitives; each feature module composes them. The bottom tab bar, AI suggestion card, and processing state are shared across multiple flows and therefore live in `designSystem` / `components`, not inside a single feature.

---

## 3. Recommended Tech Stack

### Decision: Expo (managed workflow + Dev Client + EAS) — recommended

**Use Expo with a custom Dev Client, not bare React Native.** Justification for this MVP:

- Every native capability the Pencil flows need is available as an Expo module: audio recording/playback (`expo-audio`), document/audio picker (`expo-document-picker`), photo picker (`expo-image-picker`), push notifications (`expo-notifications`), background-capable uploads (`expo-file-system`), secure token storage (`expo-secure-store`), haptics, and blur (`expo-blur` for the frosted tab bar).
- **EAS Build + EAS Submit** is the fastest path to **TestFlight**, which is the MVP's distribution target.
- **EAS Update** (OTA) lets the team ship UI fixes during the Phase-1/Phase-2 static-screen and mock-data work without a full App Store cycle.
- A **Dev Client** removes the only real downside of managed Expo — it lets you add any native module (config plugin or autolinked) if a future need (e.g. waveform visualization) isn't covered by an Expo module.

Bare React Native would only be justified if the MVP needed a native capability with no Expo module or config plugin; nothing in the Pencil scope does. If that changes, `expo prebuild` ejects to bare without rewriting JS.

### Language

**TypeScript, strict mode.** The data model (§6) is the spine of the app — a typed model is how we keep AI *suggestions* and *approved* data from being confused at compile time (e.g. an `AISuggestion<T>` can never be passed where an approved entity is expected).

### Stack table

| Concern | Package | What it's for | Why it fits Memory Lane |
| --- | --- | --- | --- |
| Runtime/platform | `expo` (SDK, managed + Dev Client) | App runtime, native module access, OTA, EAS Build | iOS-first, TestFlight via EAS, all required native modules available |
| Language | `typescript` | Static typing | Enforce draft-vs-approved separation at the type level |
| Navigation | `@react-navigation/native` + `@react-navigation/native-stack` + `@react-navigation/bottom-tabs` | Root/auth/tab/stack/modal navigation | Native iOS stack feel; custom tab bar; modal review flow (§4) |
| Server state / async data | `@tanstack/react-query` | Fetch/cache/mutations, polling processing-job status, optimistic updates | Processing jobs, memory lists, suggestions are server state with caching + background refetch |
| Client/UI state | `zustand` | Recording session state, draft-in-progress UI, view-mode (Recent/Timeline/People/Themes), auth snapshot | Lightweight, no boilerplate; survives screen transitions in a flow |
| Forms | `react-hook-form` | Add Recording Details, Add/Edit Person, Edit Memory, Article Review edits | Performant, controlled inputs map cleanly to the **Form Field** component |
| Validation | `zod` + `@hookform/resolvers` | Form schemas **and** runtime validation of API responses | One schema validates the form and parses the API payload (and types the AI extraction) |
| Styling | Custom token-based design system in plain TS + RN `StyleSheet`, with `expo-blur` for frosted surfaces | Tokens, themed primitives, frosted tab bar/cards | Pencil already defines a tight token set + 9 components; a thin typed theme maps 1:1. (Alternative: `@shopify/restyle` or NativeWind — see note below.) |
| Icons | `lucide-react-native` | All iconography | The Pencil file uses **lucide** icons throughout (`mic`, `book-open`, `network`, `sparkles`, `chevron-right`, `circle-check`, `user-round-plus`, …) — a 1:1 mapping |
| Audio recording/playback | `expo-audio` | Capture audio, configure iOS audio session, play original recording | "Start Recording", "Listen to Original Recording" |
| Audio upload / document picker | `expo-document-picker` | "Upload Audio" of existing files | Upload flow on Record Home |
| Image picker | `expo-image-picker` (`PHPicker` under the hood) | Memory photos, person photos | "Add memory photos", Person Profile photo album |
| File / upload | `expo-file-system` | Resumable/background uploads of audio + images to storage | Large audio uploads must survive app backgrounding |
| Local storage (kv) | `react-native-mmkv` | Fast persistent cache (view mode, drafts, query cache persistence) | Synchronous, fast; good for UI prefs and offline cache |
| Secure storage | `expo-secure-store` | Auth tokens / session secrets in the iOS Keychain | Sensitive family data; tokens never in plain storage |
| Notifications | `expo-notifications` | APNs push: "memory is ready to review"; gentle resurfacing reminders | Step 6 of the customer journey; "We'll notify you when the article is ready" |
| Backend comms | Typed `fetch` wrapper + `zod` parsing, consumed via TanStack Query (or **Convex client** if Convex backend) | API calls | Thin, typed; Zod-validated responses |
| Auth | **Clerk** (`@clerk/clerk-expo`) **or** Convex Auth, with **Sign in with Apple** (`expo-apple-authentication`) | Account creation/sign-in, session | Apple Sign In is effectively required on iOS; Clerk has first-class Expo support |
| AI processing | **Backend-only**: Claude (`claude-opus-4-8`) for extraction + article generation; a speech-to-text provider for transcription | Transcribe, extract, draft | Client never calls AI directly (privacy + key safety); see §7 |
| Database / backend | **Convex** (recommended) or a small REST service | DB, serverless functions, **reactive** job status | README names "Convex database or equivalent"; Convex reactivity removes job-status polling |
| File / media storage | Convex file storage **or** S3 + signed URLs | Audio + photos | Private by default; signed, time-limited access |
| Testing | `jest` + `@testing-library/react-native`; `msw` for API mocking; `maestro` for iOS E2E flows | Unit/component/integration/E2E | Component tests + flow tests for record→review→approve |
| Linting/formatting | `eslint` (`@typescript-eslint`, `eslint-plugin-react-native`) + `prettier` | Code quality | Standard, CI-enforceable |

**Styling note.** The Pencil design is a small, opinionated token set with 9 components — a plain typed theme (`src/design-system/*.ts`) plus a handful of styled primitives is the lowest-friction, most faithful translation, and matches the file list the design implies (§10). If the team prefers utility classes, **NativeWind** maps the tokens to Tailwind config; if it prefers typed style props, **@shopify/restyle** maps the theme object directly. Either is a drop-in for the `designSystem` module without affecting feature code.

---

## 4. App Navigation Architecture

### Navigators

- **RootNavigator** (native stack, headerless): decides between the auth/onboarding stack and the main app based on auth state, and hosts the global **modal stack** for review/edit flows.
- **AuthStack**: onboarding + account creation/sign-in (designed later — not in the Pencil file yet; see §18 note).
- **MainTabs** (custom bottom tab bar = `BottomTabBar` component): three tabs only — **Record / Memories / Family Tree**.
- Each tab owns a **native stack**.
- **ReviewModalStack** (presented modally over the tabs): the Article Review + Edit flows and Add/Edit Person, so they appear as focused, dismissible tasks (matching the "no tab bar" focused screens in the Pencil file).
- **SettingsStack** (presented modally from the top-right profile/settings icon).

Tabs vs. focused screens follow the Pencil file exactly: screens **with** the frosted tab bar stay inside their tab stack; screens **without** it (Recording, Add Details, Processing, Article Review, Memory Detail, Edit Memory, Add/Edit Person, Person Profile, AI Tree Suggestions, Missing Narrator) are pushed as focused screens / modals.

### Navigation tree

```
RootNavigator (native stack)
├── AuthStack                         [unauthenticated]
│   ├── OnboardingScreen              (deferred design)
│   ├── SignInScreen                  (Sign in with Apple)
│   └── CreateFamilyWorkspaceScreen   (deferred design)
│
├── MainTabs (custom BottomTabBar: Record · Memories · Family Tree)
│   ├── RecordTab (native stack)
│   │   ├── RecordHomeScreen          [tab bar]
│   │   ├── PromptSelectionScreen     [tab bar]
│   │   ├── RecordingScreen           [focused]
│   │   ├── AddRecordingDetailsScreen [focused]
│   │   ├── ProcessingScreen          [focused]
│   │   └── MissingNarratorScreen     [focused]
│   │
│   ├── MemoriesTab (native stack)
│   │   ├── MemoriesHomeScreen        [tab bar]  (view mode: Recent | Timeline | People | Themes)
│   │   │     ├─ TimelineView (renderer)
│   │   │     ├─ PeopleView (renderer)
│   │   │     └─ ThemesView (renderer)
│   │   └── MemoryArticleScreen       [focused]
│   │
│   └── FamilyTreeTab (native stack)
│       ├── FamilyTreeScreen          [tab bar]
│       ├── FullScreenTreeScreen      [tab bar / immersive]
│       └── PersonProfileScreen       [focused]
│
├── ReviewModalStack (modal presentation over tabs)
│   ├── ArticleReviewScreen           (from Processing complete / Needs Attention)
│   ├── EditMemoryScreen              (from Memory Article Detail)
│   ├── AddEditPersonScreen           (from Family Tree / Person Profile)
│   └── AIFamilyTreeSuggestionsScreen (from Family Tree "AI suggestions" button)
│
└── SettingsStack (modal presentation; opened from top-right profile/settings icon)
    ├── ProfileSettingsScreen
    ├── AccountDetailsScreen
    ├── DataStoragePolicyScreen
    └── SubscriptionScreen
```

Why `ArticleReviewScreen` and `AIFamilyTreeSuggestionsScreen` are in a **modal stack**, not a tab: both are reached from multiple tabs (Record's "ready for review", Memories' "Needs review" filter, the Record Home "Needs Your Attention" inbox; the tree's "AI suggestions" button). A shared modal stack lets any tab present them without duplicating routes.

> The Pencil file even encodes navigation intent in `metadata` (e.g. the Family Tree "Open AI suggestions" button carries `metadata: { type: "navigation", target: <AI suggestions frame id> }`). Treat that metadata as the spec for which screen each control routes to.

---

## 5. Feature Modules

Each feature module is self-contained: `screens/`, `components/`, `hooks/`, `services/`, `types/`. Shared primitives live in `designSystem` / `components`.

### `recording`
- **Purpose:** capture/upload audio, attach optional details, create a recording + processing job.
- **Screens:** RecordHome, PromptSelection, Recording, AddRecordingDetails, Processing, MissingNarrator.
- **Components:** `StartCard`, `MemoryPromptCard`, `NeedsAttentionList` + `AttentionItem`, `RecordButton`/`MicCircle`, `RecordingControls` (pause/stop/finish), `RecordingTimer`, `PromptCategoryCard`.
- **Hooks:** `useAudioRecorder()`, `useUploadAudio()`, `useRecordingDraft()` (zustand-backed in-flight details), `useNeedsAttention()`.
- **Services:** `recordingService` (create recording, upload audio, attach details), `audioSession` (iOS audio category config).
- **Data models:** `Recording`, `ProcessingJob`, `MemoryPrompt`.

### `memories`
- **Purpose:** browse/search/filter approved memories; read; edit post-approval.
- **Screens:** MemoriesHome (with Recent/Timeline/People/Themes renderers), MemoryArticle, EditMemory.
- **Components:** `MemoryCard`, `MemoriesGroupingControl` (segmented), `FilterChipRow`, `SearchBar`, `TimelineDecadeSection`, `PersonGroupSection`, `ThemeGroupSection`, `MemoryArticleBody`, `MetadataCard`.
- **Hooks:** `useMemories(filter, grouping)`, `useMemory(id)`, `useUpdateMemory()`, `useMemorySearch(query)`.
- **Services:** `memoryService`.
- **Data models:** `MemoryArticle`, `Tag`, `MediaAsset`, `PersonMention`.

### `familyTree`
- **Purpose:** view/edit the lazily-built family tree and person profiles.
- **Screens:** FamilyTree, FullScreenTree, PersonProfile, AddEditPerson.
- **Components:** `TreeCanvas` (zoom/pan), `PersonNode`, `AddNode` (Add parent/partner/child), `ZoomControls`, `SelectedPersonPanel`, `PersonProfileHero`, `LinkedMemoryRow`, `PhotoAlbumRow`.
- **Hooks:** `useFamilyTree()`, `usePerson(id)`, `useUpsertPerson()`, `useRelationships()`.
- **Services:** `familyTreeService`.
- **Data models:** `FamilyMember`, `Relationship`, `FamilyWorkspace`.

### `aiReview`
- **Purpose:** the curation layer — present AI suggestions and apply user decisions. Shared by Article Review (people/tags) and AI Family Tree Suggestions (connections).
- **Screens:** ArticleReview, AIFamilyTreeSuggestions.
- **Components:** `AISuggestionCard`, `SuggestionActions` (Confirm/Edit/Ignore for article; Add as new/Link existing/Ignore/Decide later for tree), `NeedsConfirmationBadge`, `EditableGeneratedTitle`, `GeneratedArticleBody`, `SuggestionChips`, `TrustNotice`.
- **Hooks:** `useArticleDraft(recordingId)`, `useDecideSuggestion()`, `useApproveMemory()`, `useTreeSuggestions()`.
- **Services:** `aiReviewService` (fetch draft + suggestions, post decisions, approve).
- **Data models:** `MemoryDraft`, `AISuggestion`, `Transcript`.

### `settings`
- **Purpose:** account, data policy, subscription (top-right, not a tab).
- **Screens:** ProfileSettings, AccountDetails, DataStoragePolicy, Subscription.
- **Components:** `SettingsRow`, `PolicySection`, `SubscriptionPlanCard`.
- **Hooks:** `useCurrentUser()`, `useSubscription()`.
- **Services:** `settingsService`, `subscriptionService`.
- **Data models:** `User`, `SubscriptionStatus`, `SubscriptionPlan`.

### `auth`
- **Purpose:** onboarding, sign-in, family workspace bootstrap.
- **Screens:** Onboarding, SignIn, CreateFamilyWorkspace (designs deferred).
- **Components:** `AppleSignInButton`.
- **Hooks:** `useAuth()`, `useSignInWithApple()`.
- **Services:** `authService` (wraps Clerk/Convex Auth + `expo-secure-store`).
- **Data models:** `User`, `FamilyWorkspace`.

### `notifications`
- **Purpose:** register for APNs, route "ready to review" + resurfacing notifications.
- **Components:** none (headless) + a `NotificationsProvider`.
- **Hooks:** `usePushRegistration()`, `useNotificationRouting()`.
- **Services:** `notificationService`.
- **Data models:** `NotificationItem`.

### `media`
- **Purpose:** audio/photo capture, picking, upload, playback — shared by recording, aiReview, memories, familyTree.
- **Components:** `PhotoUploadArea`, `AudioPlayer` (for "Listen to Original Recording").
- **Hooks:** `usePickAudio()`, `usePickImages()`, `useMediaUpload()`, `useAudioPlayer()`.
- **Services:** `mediaService` (upload via `expo-file-system`, signed URLs).
- **Data models:** `MediaAsset`.

### `designSystem`
- **Purpose:** tokens + primitives shared everywhere.
- **Components:** `Button`, `Card`, `Chip`, `FormField`, `EmptyState`, `ProcessingState`, `BottomTabBar`, `ScreenContainer` (safe-area + cream background + status bar), `SectionHeader`.
- **Hooks:** `useTheme()`.
- **Files:** `colors.ts`, `typography.ts`, `spacing.ts`, `radius.ts`, `shadows.ts`, `theme.ts` (§10).

---

## 6. Data Model

TypeScript model. **Hard rule:** AI output is represented by `AISuggestion<T>` and `MemoryDraft`, stored separately from approved entities; the family tree and approved memories are only mutated by an explicit user decision.

### Identity & shared types

```ts
export type ID = string;
export type ISODate = string; // e.g. "2026-06-20T10:00:00Z"

/** A date that may be exact, approximate, a period, or unknown — Timeline View must handle all. */
export type FuzzyDate =
  | { kind: "exact"; date: ISODate }
  | { kind: "approximate"; label: string; year?: number; decade?: number } // "Summer 1978"
  | { kind: "period"; label: string; startYear?: number; endYear?: number } // "early childhood"
  | { kind: "unknown" };

export type ReviewStatus = "draft" | "pending_review" | "approved" | "archived";

export type SuggestionStatus =
  | "pending"
  | "confirmed"
  | "edited"
  | "ignored"
  | "decided_later";
```

### User, workspace, roles

```ts
export type FamilyRole = "primary_admin" | "operator" | "member";

export interface User {
  id: ID;
  displayName: string;
  email: string;
  avatar?: MediaAsset;
  activeWorkspaceId: ID;
  createdAt: ISODate;
}

export interface FamilyWorkspace {
  id: ID;
  name: string;
  primaryAdminId: ID;          // README: each family has one primary admin
  memberIds: ID[];
  createdAt: ISODate;
  dataStoragePolicyVersion: string;
}
```

### Family tree

```ts
export interface FamilyMember {
  id: ID;
  workspaceId: ID;
  firstName: string;
  lastName?: string;
  displayRelation?: string;     // "grandmother", "Aunt to Oleksandr" (Person Profile)
  born?: FuzzyDate;
  died?: FuzzyDate;
  photo?: MediaAsset;
  /** AI-generated biography summary is a DRAFT until confirmed. */
  aiSummary?: AISuggestion<{ text: string }>;
  confirmedSummary?: string;
  createdBy: "user" | "ai_confirmed"; // never "ai" alone — AI cannot create approved people
  createdAt: ISODate;
}

export type RelationshipType =
  | "parent" | "child" | "partner" | "sibling" | "other";

export interface Relationship {
  id: ID;
  workspaceId: ID;
  fromMemberId: ID;
  toMemberId: ID;
  type: RelationshipType;
  /** True only after a user confirms an AI-suggested link. */
  confirmed: boolean;
  createdAt: ISODate;
}
```

### Recording & processing

```ts
export interface Recording {
  id: ID;
  workspaceId: ID;
  audio: MediaAsset;            // the uploaded/recorded file
  source: "in_app" | "upload";
  durationSec?: number;
  /** Optional details captured on AddRecordingDetails (all optional, all editable later). */
  narratorMemberId?: ID;        // may be missing → "Missing narrator" attention item
  mentionedMemberIds?: ID[];
  approxDate?: FuzzyDate;
  place?: string;
  language?: string;            // default shown as "English" in the design
  promptId?: ID;                // if a Memory Prompt was used
  createdAt: ISODate;
  /** A recording can exist BEFORE any approved memory article. */
  resultingDraftId?: ID;
}

export type ProcessingStage =
  | "uploading"        // "Uploading recording"
  | "transcribing"     // "Transcribing conversation"
  | "extracting"       // "Finding people, dates, and themes"
  | "drafting"         // "Writing article draft"
  | "ready";           // "Ready for review"

export type ProcessingState =
  | "queued" | "running" | "succeeded" | "failed" | "canceled";

export interface ProcessingJob {
  id: ID;
  recordingId: ID;
  workspaceId: ID;
  state: ProcessingState;
  stage: ProcessingStage;       // drives the Processing screen step list
  progress?: number;            // 0..1
  error?: { code: string; message: string; retryable: boolean };
  attempts: number;
  createdAt: ISODate;
  updatedAt: ISODate;
}
```

### Transcript

```ts
export interface Transcript {
  id: ID;
  recordingId: ID;
  language: string;
  fullText: string;             // "View Full Transcript"
  /** Optional lightweight segments; speaker diarization is NOT an MVP requirement. */
  segments?: { startSec: number; endSec: number; text: string }[];
}
```

### Memory draft, approved memory, suggestions

```ts
/** AI output wrapper. AI data NEVER lives on an approved entity directly. */
export interface AISuggestion<T> {
  id: ID;
  status: SuggestionStatus;     // pending | confirmed | edited | ignored | decided_later
  value: T;                     // what the AI proposed
  editedValue?: T;              // what the user changed it to (status === "edited")
  confidenceLabel?: string;     // "mentioned 4 times", "possible duplicate", "needs confirmation"
  decidedAt?: ISODate;
}

export interface PersonMention {
  /** Resolves a name the AI found to a person; may be a new suggestion or an existing member. */
  mention: string;              // "Aunt Lila"
  matchedMemberId?: ID;         // set once linked to an existing FamilyMember
  relation: "told_by" | "about"; // People View distinguishes these
}

export interface Tag {
  id: ID;
  label: string;                // "Family tradition", "food", "summer"
  workspaceId: ID;              // normalized against the family's evolving vocabulary
}

/** The reviewable draft produced by the AI pipeline. Lives until approved or deleted. */
export interface MemoryDraft {
  id: ID;
  recordingId: ID;
  workspaceId: ID;
  status: ReviewStatus;         // "draft" | "pending_review"
  transcriptId: ID;

  // Editable AI-generated fields, each a suggestion the user confirms/edits.
  title: AISuggestion<{ text: string }>;          // "Peach Jam Sundays"
  body: AISuggestion<{ markdown: string }>;        // the generated article
  narrator: AISuggestion<{ memberId?: ID; name?: string }>;
  peopleMentioned: AISuggestion<{ people: PersonMention[] }>;
  date: AISuggestion<{ value: FuzzyDate }>;        // "June 1978"
  place: AISuggestion<{ text: string }>;           // "Ruth's kitchen"
  tags: AISuggestion<{ tags: string[] }>;          // chips on review

  /** Photos can be attached during review; they stay attached to the draft. */
  photos: MediaAsset[];
  createdAt: ISODate;
  updatedAt: ISODate;
}

/** The approved, browsable memory. Created only by an explicit Approve action. */
export interface MemoryArticle {
  id: ID;
  workspaceId: ID;
  status: ReviewStatus;         // "approved" | "archived"
  recordingId: ID;
  transcriptId: ID;

  title: string;
  bodyMarkdown: string;
  narratorMemberId?: ID;        // a person can have memories TOLD BY them...
  aboutMemberIds: ID[];         // ...and memories ABOUT them (People View / Person Profile)
  date: FuzzyDate;
  place?: string;
  tags: Tag[];
  photos: MediaAsset[];         // a memory can have photos

  approvedBy: ID;
  approvedAt: ISODate;
  createdAt: ISODate;
  updatedAt: ISODate;
}
```

### Media, notifications, subscription

```ts
export interface MediaAsset {
  id: ID;
  workspaceId: ID;
  kind: "audio" | "image";
  storageKey: string;           // private storage; access via signed URL
  mimeType: string;
  sizeBytes?: number;
  width?: number;               // images
  height?: number;
  durationSec?: number;         // audio
  createdAt: ISODate;
}

export type NotificationKind =
  | "memory_ready"              // "memory is ready to review"
  | "missing_narrator"
  | "ai_suggestions_waiting"
  | "resurfacing";              // gentle, opt-in reminders

export interface NotificationItem {
  id: ID;
  workspaceId: ID;
  kind: NotificationKind;
  title: string;
  body: string;
  /** Deep-link target so tapping routes to the right screen. */
  route: { name: string; params?: Record<string, unknown> };
  read: boolean;
  createdAt: ISODate;
}

export type SubscriptionPlanId = "free" | "plus" | "family";

export interface SubscriptionPlan {
  id: SubscriptionPlanId;
  name: string;
  // Open question (README): how plan affects storage / recording length / AI limits.
  monthlyRecordingMinutes?: number;
  storageGb?: number;
}

export interface SubscriptionStatus {
  workspaceId: ID;
  planId: SubscriptionPlanId;
  state: "active" | "trialing" | "past_due" | "canceled";
  renewsAt?: ISODate;
}
```

### Modeling requirements — how each is satisfied

| Requirement | How the model satisfies it |
| --- | --- |
| A recording can exist before an approved article | `Recording` is independent; `resultingDraftId` is optional |
| A memory can be draft / pending review / approved / archived | `ReviewStatus` on both `MemoryDraft` and `MemoryArticle` |
| A memory can have photos | `photos: MediaAsset[]` on draft and article |
| A memory links to several people | `aboutMemberIds: ID[]` + `narratorMemberId` |
| A person has memories *told by* and *about* them | `narratorMemberId` (told by) and `aboutMemberIds` (about); `PersonMention.relation` |
| AI suggestions stored separately from approved data | `AISuggestion<T>` wrapper; `MemoryDraft` ≠ `MemoryArticle` |
| Suggestion statuses pending/confirmed/edited/ignored/decided_later | `SuggestionStatus` |
| AI tree changes don't auto-modify the approved tree | `Relationship.confirmed` is `false` until a user acts; AI proposals live as `AISuggestion`, never as `Relationship`/`FamilyMember` directly |

---

## 7. AI Processing Architecture

The pipeline is **backend-owned**. The client uploads audio and then observes job status; it never calls a transcription or LLM provider directly (privacy + API-key safety).

```mermaid
sequenceDiagram
    participant App as iOS App
    participant API as Backend (Convex / REST)
    participant Store as Media Storage
    participant STT as Speech-to-Text
    participant LLM as Claude (claude-opus-4-8)

    App->>API: create Recording (+ optional details)
    App->>Store: upload audio (expo-file-system, resumable)
    App->>API: create ProcessingJob(recordingId)
    Note over App: User may leave the app
    API->>STT: transcribe(audio)  [stage: transcribing]
    STT-->>API: Transcript
    API->>LLM: extract people/dates/places/tags/themes (structured output) [extracting]
    LLM-->>API: structured extraction (JSON, schema-validated)
    API->>LLM: generate draft article from transcript + extraction [drafting]
    LLM-->>API: draft title + body
    API->>API: build MemoryDraft + AISuggestions (status: pending) [ready]
    API-->>App: push "memory is ready to review" (APNs)
    App->>API: open ArticleReview → fetch draft + suggestions
    App->>API: decide suggestions (confirm/edit/ignore/decide_later)
    App->>API: Approve → create MemoryArticle (approved); link people
```

### Steps (mapped to the Processing screen stages)

1. **User records or uploads audio** (`recording` module).
2. **Audio uploaded to secure storage** via `expo-file-system` (resumable, background-tolerant).
3. **Processing job created** (`ProcessingJob`, `state: queued`).
4. **Transcription** (`stage: transcribing`) — STT provider (e.g. Whisper-class / Deepgram).
5. **Extraction** (`stage: extracting`) — Claude with **structured outputs** (`output_config.format` + a Zod/JSON schema) returns people, dates, places, tags, themes as validated JSON. Kin-term resolution uses the narrator's position in the tree (README backstage).
6. **Draft article generation** (`stage: drafting`) — Claude writes the editorial article from transcript + confirmed/known context. Use `claude-opus-4-8` with adaptive thinking; stream long output server-side.
7. **Suggestions created** for people and family-tree links as `AISuggestion`s with `status: pending` and confidence labels ("mentioned 4 times", "possible duplicate").
8. **User reviews** the draft in `ArticleReviewScreen`.
9. **User confirms / edits / ignores / postpones** each suggestion (and reviews tree links in `AIFamilyTreeSuggestionsScreen`).
10. **Approved memory saved** — backend creates a `MemoryArticle` from the draft + decisions, links people, normalizes tags.

### Responsibilities

- **Client:** capture/upload audio; create recording + job; show progress (poll or subscribe); render draft + suggestions; collect decisions; trigger approve; handle retries/permissions/offline.
- **Backend:** orchestrate STT + Claude; persist transcript/draft/suggestions; enforce that approval is the only path from draft → article; send push; manage retries and idempotency; hold all provider keys.

### Job states, errors, retries, notifications, privacy

- **Job states:** `queued → running → succeeded | failed | canceled`, with a `stage` for the UI step list.
- **Error states:** `error.retryable` distinguishes transient (STT/LLM timeout, 429/5xx) from terminal (corrupt/empty audio, unsupported format). The Processing screen and the "Needs Your Attention" inbox surface failures.
- **Retry behavior:** transient failures retried server-side with backoff (bounded attempts); the client offers a manual "Retry" for terminal-but-recoverable cases (e.g. re-upload).
- **Notifications:** on `ready`, push "memory is ready to review" deep-linking to `ArticleReviewScreen`; on missing narrator, an attention item / notification.
- **Privacy:** audio + transcripts are sensitive family data — private by default, encrypted at rest, accessed via signed URLs; AI providers are called server-side only; drafts are never surfaced as final memories (§15).

> **Reactive alternative (Convex):** with Convex, `ProcessingJob` is a reactive query — the client subscribes and the Processing screen updates with no polling, and re-renders the inbox automatically when a draft becomes ready. With a REST backend, TanStack Query polls the job-status endpoint while the screen is focused.

---

## 8. State Management Strategy

| State kind | Where | Tool | Examples |
| --- | --- | --- | --- |
| Local UI state | Component | `useState`/`useReducer` | Expanded/collapsed rows, sheet open/closed, zoom gesture transient state |
| Form state | Screen | `react-hook-form` + `zod` | Add Recording Details, Add/Edit Person, Edit Memory, inline edits in Article Review |
| Server/cache state | Global | `@tanstack/react-query` | Memories list, memory detail, family tree, draft + suggestions, processing-job status, subscription |
| Persistent local state | Device | `react-native-mmkv` | Memories view mode (Recent/Timeline/People/Themes), last filter chips, query-cache persistence, onboarding-seen flag |
| Upload / processing state | Global | `zustand` + TanStack Query | In-flight audio upload progress; in-progress recording session; job polling/subscription |
| Auth state | Global | `zustand` (snapshot) + `expo-secure-store` (tokens) | Signed-in user, active workspace, token (token in Keychain, never in MMKV) |

### Patterns

- **TanStack Query** owns anything that comes from the backend, including processing-job status (polling or, with Convex, subscription). Mutations (`useApproveMemory`, `useDecideSuggestion`, `useUpsertPerson`) use optimistic updates + invalidation so the curation UI feels instant.
- **Zustand** owns ephemeral cross-screen flow state that isn't server data: the recording session (timer, paused), the in-flight "recording draft" details before they're saved, and the Memories view-mode selection. Small, flat stores per concern (`useRecordingStore`, `useViewModeStore`, `useAuthStore`).
- **React Hook Form + Zod** for every form; the same Zod schema validates the form and parses the matching API response, keeping client and server shapes in sync.
- **MMKV** persists UI preferences and the React Query cache (offline-friendly browsing of already-fetched memories).
- **Draft vs approved at the state layer:** drafts/suggestions are their own query keys (`['draft', recordingId]`, `['treeSuggestions', workspaceId]`) and are never merged into the approved caches (`['memories']`, `['familyTree']`) until an approve/confirm mutation succeeds.

---

## 9. File and Folder Structure

```
memory-lane/
├── app.config.ts                 # Expo config (iOS bundle id, permissions strings, plugins)
├── eas.json                      # EAS Build/Submit profiles (dev, preview, production → TestFlight)
├── package.json
├── tsconfig.json
└── src/
    ├── app/                      # App entry, providers, root composition
    │   ├── App.tsx
    │   ├── providers/            # QueryClientProvider, NotificationsProvider, ThemeProvider, AuthProvider
    │   └── bootstrap.ts          # audio session init, MMKV init, query-cache hydration
    │
    ├── navigation/               # Navigators + route param types
    │   ├── RootNavigator.tsx
    │   ├── MainTabs.tsx
    │   ├── ReviewModalStack.tsx
    │   ├── SettingsStack.tsx
    │   ├── linking.ts            # deep links for push notifications
    │   └── types.ts              # typed route params per stack
    │
    ├── features/
    │   ├── recording/
    │   │   ├── screens/
    │   │   │   ├── RecordHomeScreen.tsx
    │   │   │   ├── PromptSelectionScreen.tsx
    │   │   │   ├── RecordingScreen.tsx
    │   │   │   ├── AddRecordingDetailsScreen.tsx
    │   │   │   ├── ProcessingScreen.tsx
    │   │   │   └── MissingNarratorScreen.tsx
    │   │   ├── components/        # StartCard, MemoryPromptCard, NeedsAttentionList, RecordingControls...
    │   │   ├── hooks/             # useAudioRecorder, useUploadAudio, useNeedsAttention
    │   │   ├── services/          # recordingService.ts, audioSession.ts
    │   │   └── types.ts
    │   ├── memories/
    │   │   ├── screens/           # MemoriesHomeScreen, MemoryArticleScreen, EditMemoryScreen
    │   │   ├── components/        # MemoriesGroupingControl, FilterChipRow, TimelineDecadeSection...
    │   │   ├── hooks/             # useMemories, useMemory, useMemorySearch, useUpdateMemory
    │   │   ├── services/          # memoryService.ts
    │   │   └── types.ts
    │   ├── familyTree/
    │   │   ├── screens/           # FamilyTreeScreen, FullScreenTreeScreen, PersonProfileScreen, AddEditPersonScreen
    │   │   ├── components/        # TreeCanvas, PersonNode, AddNode, ZoomControls, SelectedPersonPanel...
    │   │   ├── hooks/             # useFamilyTree, usePerson, useUpsertPerson
    │   │   ├── services/          # familyTreeService.ts
    │   │   └── types.ts
    │   ├── aiReview/
    │   │   ├── screens/           # ArticleReviewScreen, AIFamilyTreeSuggestionsScreen
    │   │   ├── components/        # AISuggestionCard, SuggestionActions, EditableGeneratedTitle, TrustNotice...
    │   │   ├── hooks/             # useArticleDraft, useDecideSuggestion, useApproveMemory, useTreeSuggestions
    │   │   ├── services/          # aiReviewService.ts
    │   │   └── types.ts
    │   ├── settings/
    │   │   ├── screens/           # ProfileSettingsScreen, AccountDetailsScreen, DataStoragePolicyScreen, SubscriptionScreen
    │   │   ├── components/
    │   │   ├── hooks/
    │   │   └── services/          # settingsService.ts, subscriptionService.ts
    │   └── auth/
    │       ├── screens/           # OnboardingScreen, SignInScreen, CreateFamilyWorkspaceScreen
    │       ├── components/        # AppleSignInButton
    │       ├── hooks/             # useAuth, useSignInWithApple
    │       └── services/          # authService.ts
    │
    ├── components/                # Cross-feature reusable UI (composes design-system primitives)
    │   ├── ui/                    # Button, Card, Chip, EmptyState, ProcessingState, BottomTabBar, ScreenContainer
    │   ├── cards/                 # MemoryCard, AISuggestionCard, PersonNode
    │   └── forms/                 # FormField, FuzzyDateField, PeoplePickerField
    │
    ├── design-system/
    │   ├── colors.ts
    │   ├── typography.ts
    │   ├── spacing.ts
    │   ├── radius.ts
    │   ├── shadows.ts
    │   └── theme.ts               # assembles tokens + light/dark (Mode) variants
    │
    ├── services/                  # cross-cutting services
    │   ├── notifications/         # notificationService.ts (expo-notifications + APNs)
    │   └── media/                 # mediaService.ts (expo-file-system uploads, signed URLs)
    │
    ├── api/                       # transport layer
    │   ├── client.ts             # typed fetch wrapper (or Convex client)
    │   ├── endpoints.ts          # REST-like endpoint map (§12)
    │   └── schemas/              # zod schemas mirroring src/types (response validation)
    │
    ├── hooks/                     # generic shared hooks (useDebounce, useSafeAreaPadding, useAppState)
    ├── store/                     # zustand stores (useAuthStore, useRecordingStore, useViewModeStore)
    ├── types/                     # the data model from §6 (one file per domain or index.ts)
    ├── utils/                     # fuzzyDate.ts, formatDate.ts, grouping.ts, result.ts
    ├── assets/                    # fonts (Inter, Newsreader, Geist Mono), images, lottie
    ├── config/                    # env.ts, featureFlags.ts, constants.ts
    └── tests/                     # test setup, msw handlers, factories, maestro flows
```

### Where things belong

- `src/app` — entry, provider composition, one-time bootstrap (audio session, MMKV, cache hydration).
- `src/navigation` — all navigators + typed route params + push deep-link config.
- `src/features/*` — one folder per feature module (§5); screens/components/hooks/services/types co-located.
- `src/components/ui` — design-system primitives wired into RN (`Button`, `Card`, `Chip`, `BottomTabBar`, `ProcessingState`, `EmptyState`, `ScreenContainer`).
- `src/components/cards` — composite cards reused across features (`MemoryCard`, `AISuggestionCard`, `PersonNode`).
- `src/components/forms` — `FormField` and domain fields (`FuzzyDateField`, `PeoplePickerField`).
- `src/design-system` — pure token modules + `theme.ts` (§10).
- `src/services` — cross-cutting (notifications, media upload).
- `src/api` — transport + Zod response schemas (mirror `src/types`).
- `src/store` — zustand stores.
- `src/types` — the §6 model (single source of truth).
- `src/utils` — pure helpers (fuzzy-date formatting, grouping for Timeline/People/Themes).
- `src/assets` / `src/config` / `src/tests` — fonts/media, env/flags, test infra.

### Example files (concrete)

- `src/features/recording/screens/RecordHomeScreen.tsx`
- `src/features/recording/screens/PromptSelectionScreen.tsx`
- `src/features/recording/screens/RecordingScreen.tsx`
- `src/features/aiReview/screens/ArticleReviewScreen.tsx`
- `src/features/memories/screens/MemoriesHomeScreen.tsx`
- `src/features/memories/screens/MemoryArticleScreen.tsx`
- `src/features/familyTree/screens/FamilyTreeScreen.tsx`
- `src/features/familyTree/screens/PersonProfileScreen.tsx`
- `src/features/aiReview/screens/AIFamilyTreeSuggestionsScreen.tsx`
- `src/components/ui/Button.tsx`
- `src/components/ui/Card.tsx`
- `src/components/ui/Chip.tsx`
- `src/components/cards/MemoryCard.tsx`
- `src/components/cards/PersonNode.tsx`
- `src/components/cards/AISuggestionCard.tsx`
- `src/features/recording/services/recordingService.ts`
- `src/features/aiReview/services/aiReviewService.ts` (a.k.a. `aiProcessingService`)
- `src/features/memories/services/memoryService.ts`
- `src/features/familyTree/services/familyTreeService.ts`

---

## 10. Design System Implementation

Tokens are taken directly from the Pencil `get_variables` output. The file defines a **Mode** theme axis (Light / Dark) plus a warm brand palette; the brand colors below are the source of truth for the cream/forest editorial look.

### Token structure

```ts
// src/design-system/colors.ts
export const palette = {
  cream:        "#F7F1E6",  // app background
  beige:        "#E8DDC9",
  forest:       "#1B3A28",  // primary brand / headings on cream
  forestCta:    "#2D5E3A",  // primary action fill
  gold:         "#B9924A",  // accent / "AI suggested" labels
  ink:          "#17261D",  // long-form body text
  line:         "#D9CFBE",  // hairline borders / input strokes
  muted:        "#68796B",  // secondary text
  sage:         "#E9F1E5",  // soft surfaces / secondary button fill
  sageStrong:   "#C8DBBC",  // stronger sage (thumbnails, borders)
  whiteGlass:   "#FFFFFFCC",// frosted card/overlay fill
  white:        "#FFFFFF",
  black:        "#000000",
  // semantic (from --color-* tokens)
  error:        "#8C1C00",
  errorSurface: "#F1E4E1",  // destructive "Delete Recording" surface
  success:      "#004D1A",
  warning:      "#B9924A",
} as const;
```

```ts
// src/design-system/typography.ts
export const fonts = {
  display: "Newsreader",  // editorial titles ("Capture a family memory", article titles)
  ui:      "Inter",       // UI text, labels, buttons
  data:    "GeistMono",   // numeric/data (durations, counts)
} as const;

export const type = {
  displayXL: { fontFamily: fonts.display, fontSize: 36, lineHeight: 36 * 1.02 }, // headings
  titleLg:   { fontFamily: fonts.display, fontSize: 31, lineHeight: 31 * 1.05 }, // generated title
  bodyArticle:{ fontFamily: fonts.ui, fontSize: 16, lineHeight: 16 * 1.48 },     // article body
  body:      { fontFamily: fonts.ui, fontSize: 16, lineHeight: 16 * 1.42 },
  label:     { fontFamily: fonts.ui, fontSize: 14, fontWeight: "700" },
  caption:   { fontFamily: fonts.ui, fontSize: 12, fontWeight: "800" },          // "AI suggested" labels
} as const;
```

```ts
// src/design-system/spacing.ts
export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, screen: 20 } as const;

// src/design-system/radius.ts  (Pencil: --radius-m=16, --radius-pill=999; cards use ~22–28)
export const radius = { none: 0, m: 16, card: 22, cardLg: 28, screen: 36, pill: 999 } as const;

// src/design-system/shadows.ts  (soft forest-tinted shadows seen on cards/tab bar)
export const shadows = {
  card:   { shadowColor: "#1B3A28", shadowOpacity: 0.07, shadowRadius: 20, shadowOffset: { width: 0, height: 8 } },
  raised: { shadowColor: "#1B3A28", shadowOpacity: 0.10, shadowRadius: 34, shadowOffset: { width: 0, height: 14 } },
  tabBar: { shadowColor: "#1B3A28", shadowOpacity: 0.14, shadowRadius: 30, shadowOffset: { width: 0, height: 12 } },
} as const;
```

```ts
// src/design-system/theme.ts
import { palette } from "./colors";
import { type, fonts } from "./typography";
import { spacing } from "./spacing";
import { radius } from "./radius";
import { shadows } from "./shadows";

export const lightTheme = {
  mode: "light" as const,
  color: {
    background: palette.cream,
    surface: palette.whiteGlass,
    surfaceSolid: palette.white,
    textPrimary: palette.forest,
    textBody: palette.ink,
    textMuted: palette.muted,
    accent: palette.gold,
    actionPrimary: palette.forestCta,
    actionPrimaryLabel: palette.white,
    actionSecondary: palette.sage,
    actionSecondaryLabel: palette.forest,
    border: palette.line,
    destructive: palette.error,
    destructiveSurface: palette.errorSurface,
  },
  type, fonts, spacing, radius, shadows,
};

// Dark variant maps to the Pencil "Mode: Dark" token values.
export type Theme = typeof lightTheme;
```

### Component variants (from the 9 Pencil components)

- **Button** — `primary` (forest-cta fill, white label; "Approve and Save Memory", "Process Recording"), `secondary` (sage fill, forest label; "Upload Audio", "Save as Draft", "Skip for now"), `destructive` (errorSurface fill, error label; "Delete Recording"). Each accepts a leading lucide icon (matching `descendants` icon overrides in the Pencil instances).
- **Card** — `default` (white-glass + soft shadow + radius `card`), `suggestion` (cream-tinted fill `#FDFBF6CC` + gold hairline border — the AI Suggestion/Article AI card), `hero` (radius `cardLg` + `raised` shadow + background blur — Start Card, Person Profile hero, Processing card).
- **Chip** — `filter` (selected = forest-cta fill/white; unselected = white-glass + line border — Memories filter chips), `person` (Person Chip), `suggested` (sage fill — AI suggested tag chips), `badge` (Needs confirmation / confidence badges).
- **FormField** — `text`, with label + helper/placeholder slots (Add Recording Details, Add/Edit Person); domain variants `FuzzyDateField`, `PeoplePickerField`.
- **BottomTabBar** — frosted pill (`background_blur` via `expo-blur`, fill `whiteGlass`, radius `pill`, `tabBar` shadow), exactly 3 items (Record/`mic`, Memories/`book-open`, Family Tree/`network`); active item = sage pill + forest-cta icon/label, inactive = muted.

### Safe areas & iOS layout notes

- `ScreenContainer` wraps every screen: `react-native-safe-area-context` top/bottom insets, cream background, and the status-bar style (forest content on cream). Pencil screens reserve a 62 pt status-bar row — model it as safe-area top inset, not a fixed height.
- The frosted tab bar sits above the bottom inset; focused screens (Recording, Article Review, etc.) omit it and use the bottom inset for their CTA stack.
- Tap targets ≥ 44×44 pt (the design's circular buttons are 44–58 pt).
- Cards use the `card`/`raised` shadows above; the frosted look = `expo-blur` `BlurView` behind a translucent fill.

---

## 11. Screen-by-Screen Implementation Notes

> For each screen: **Purpose · Data · Components · User actions · Navigation · Service calls · Edge cases.**

### Record

**Record Home** (`RecordHomeScreen`)
- **Purpose:** capture entry point + attention inbox.
- **Data:** current user (greeting), `useNeedsAttention()` (counts + items), recent recordings/jobs.
- **Components:** greeting/heading, `StartCard` (MicCircle + Upload Audio button), `MemoryPromptCard`, `NeedsAttentionList` (`AttentionItem` × {ready for review, missing narrator, AI suggestions waiting}), `BottomTabBar`, top-right account button.
- **Actions:** tap mic → Recording; Upload Audio → document picker → Recording-details path; Use a Memory Prompt → PromptSelection; tap attention item → its target screen; tap account → SettingsStack.
- **Navigation:** RecordingScreen / PromptSelectionScreen / AddRecordingDetails / ArticleReview / MissingNarrator / SettingsStack.
- **Service calls:** `recordingService.listNeedsAttention()`, `settingsService.getCurrentUser()`.
- **Edge cases:** mic permission not granted (prompt); no attention items (hide section / `EmptyState`); offline (cached counts, disable upload with a notice).

**Missing Narrator** (`MissingNarratorScreen`)
- **Purpose:** add the narrator a recording needs before/after processing.
- **Data:** the recording, family members for selection.
- **Components:** narrator `PeoplePickerField`, explanatory copy, primary continue button.
- **Actions:** select existing member, add a new member inline, or skip.
- **Navigation:** back to Record Home or forward to Processing/Review.
- **Service calls:** `recordingService.setNarrator(recordingId, memberId)`; optionally `familyTreeService.createMember()`.
- **Edge cases:** no members yet (offer "Add person"); user skips (recording remains flagged in the inbox).

**Prompt Selection** (`PromptSelectionScreen`)
- **Purpose:** optionally pick a guided prompt before recording.
- **Data:** prompt categories (Childhood, Family, Work, …).
- **Components:** `PromptCategoryCard` grid, "record freely" option.
- **Actions:** pick a prompt or skip → Recording.
- **Navigation:** RecordingScreen (with optional `promptId`).
- **Service calls:** `recordingService.listPrompts()` (or static config for MVP).
- **Edge cases:** prompts fail to load → fall back to free recording.

**Recording** (`RecordingScreen`)
- **Purpose:** capture audio with pause/stop/finish.
- **Data:** recording session state (`useRecordingStore`): elapsed time, paused.
- **Components:** `MicCircle`/level indicator, `RecordingTimer`, `RecordingControls`.
- **Actions:** pause/resume, stop, finish → AddRecordingDetails.
- **Navigation:** AddRecordingDetailsScreen.
- **Service calls:** `useAudioRecorder()` (expo-audio); on finish, `recordingService.createRecording()` + start upload.
- **Edge cases:** permission denied (block + deep link to Settings); interruption (incoming call) — persist partial; very long recording (chunked/background upload); low storage.

**Add Recording Details** (`AddRecordingDetailsScreen`)
- **Purpose:** optional metadata to improve the AI draft ("You can skip and edit later").
- **Data:** family members (for narrator/people), languages.
- **Components:** `FormField` × {Narrator, Other people mentioned, Approximate date/period (`FuzzyDateField`), Place, Language}, AI note, Process Recording / Skip for now.
- **Actions:** fill fields; Process Recording → create job → Processing; Skip → create job with no details.
- **Navigation:** ProcessingScreen.
- **Service calls:** `recordingService.attachDetails()`, `aiReviewService.createJob(recordingId)`.
- **Edge cases:** all fields optional; upload still in progress (allow submit; backend waits for upload to complete before transcribing); offline (queue job creation).

**Processing** (`ProcessingScreen`)
- **Purpose:** show async progress; reassure the user they can leave.
- **Data:** `ProcessingJob` (poll or Convex subscription) → `stage`/`progress`.
- **Components:** `ProcessingState`, step list (Uploading → Transcribing → Finding people/dates/themes → Writing draft → Ready), trust note.
- **Actions:** leave the app (allowed); when ready, "Review now".
- **Navigation:** ArticleReviewScreen on `ready` (also reachable later via push / inbox).
- **Service calls:** `aiReviewService.getJob(jobId)` (or reactive subscription).
- **Edge cases:** job fails (show error + Retry); app backgrounded (processing continues server-side; push on completion); network drop (resume polling on reconnect).

**Article Review** (`ArticleReviewScreen`)
- **Purpose:** the curation screen — review/edit the draft and confirm AI suggestions; approve or save as draft.
- **Data:** `MemoryDraft` + its `AISuggestion`s + `Transcript` ref + audio ref.
- **Components:** nav ("Draft review" / "Draft until approved"), `PhotoUploadArea`, `EditableGeneratedTitle`, `MetadataCard` + `NeedsConfirmationBadge`, `AISuggestionCard` (`SuggestionActions`: Confirm/Edit/Ignore) + `SuggestionChips`, `GeneratedArticleBody` (editable), View Full Transcript / Listen to Original Recording, CTA stack (Approve and Save Memory / Save as Draft / Delete Recording).
- **Actions:** edit title/body/metadata; confirm/edit/ignore each suggestion; add photos; approve / save draft / delete.
- **Navigation:** on approve → Memory Article Detail (or back to inbox); transcript → transcript view; play original audio.
- **Service calls:** `aiReviewService.getDraft()`, `decideSuggestion()`, `updateDraftField()`, `approveMemory()`, `deleteRecording()`; `mediaService.uploadImages()`.
- **Edge cases:** unsaved edits on exit (confirm dialog); partial confirmation then leave (persist as draft); approve while a suggestion is still `pending` (require explicit resolve or treat unresolved as ignored — surface this); draft generation failed (show retry, no fake article).

### Memories

**Memories Home** (`MemoriesHomeScreen`)
- **Purpose:** browse/search/filter approved memories with four view modes.
- **Data:** `useMemories(filter, grouping)`, search results, view mode (`useViewModeStore`).
- **Components:** `SearchBar`, `MemoriesGroupingControl` (Recent/Timeline/People/Themes), `FilterChipRow` (All, Childhood, Family, Work, Places, With photos, Needs review), `MemoryCard` list, `BottomTabBar`, account button.
- **Actions:** search, switch view mode, toggle filters, open a memory.
- **Navigation:** MemoryArticleScreen; SettingsStack.
- **Service calls:** `memoryService.list()`, `memoryService.search()`.
- **Edge cases:** no memories (`EmptyState` → "Record your first memory"); no search results (empty state); "Needs review" filter routes drafts/pending to review, not detail.

**Timeline / People / Themes Views** (renderers within `MemoriesHomeScreen`)
- **Purpose:** alternate groupings of the same memory set.
- **Data:** memories grouped by decade (`FuzzyDate`), by person (told-by/about), or by theme/tag.
- **Components:** `TimelineDecadeSection` / `PersonGroupSection` / `ThemeGroupSection`, each rendering `MemoryCard`s.
- **Actions:** open a memory; in People view, jump to a `PersonProfileScreen`.
- **Navigation:** MemoryArticleScreen / PersonProfileScreen.
- **Service calls:** same list query, grouped client-side via `utils/grouping.ts`.
- **Edge cases:** unknown/approximate dates (Timeline must bucket "Unknown" and approximate decades); a person with zero memories; an untagged memory (Themes "Other").

**Memory Article Detail** (`MemoryArticleScreen`)
- **Purpose:** editorial reading view of an approved memory.
- **Data:** `useMemory(id)` (article + photos + linked people).
- **Components:** display title (Newsreader), photos, body, metadata, linked people chips, play original / transcript, edit entry.
- **Actions:** read, play audio, open a linked person, edit.
- **Navigation:** EditMemoryScreen; PersonProfileScreen.
- **Service calls:** `memoryService.get(id)`.
- **Edge cases:** missing photos; deleted linked person; long article performance.

**Edit Memory** (`EditMemoryScreen`)
- **Purpose:** post-approval edits to text/metadata/photos/people.
- **Data:** the approved `MemoryArticle`, members for linking.
- **Components:** `FormField`s, body editor, photo manager, `PeoplePickerField`, save/cancel.
- **Actions:** edit fields, add/remove photos, change people links, save.
- **Navigation:** back to Memory Article Detail.
- **Service calls:** `memoryService.update(id, patch)`; `mediaService` for photos.
- **Edge cases:** unsaved changes guard; concurrent edit conflict; re-linking people updates People View/Person Profile.

### Family Tree

**Family Tree Main** (`FamilyTreeScreen`)
- **Purpose:** visual tree + add nodes + selected-person summary.
- **Data:** `useFamilyTree()` (members + relationships), selected member.
- **Components:** `TreeCanvas`, `PersonNode`, `AddNode` (parent/partner/child), `ZoomControls`, `SelectedPersonPanel` (stats, linked memories, Record about \<person\>), Full screen + AI suggestions buttons.
- **Actions:** pan/zoom, select a person, add a node, open full screen, open AI suggestions, record about a person.
- **Navigation:** FullScreenTreeScreen, AIFamilyTreeSuggestionsScreen (modal), PersonProfileScreen, AddEditPersonScreen, RecordingScreen (about a person), SettingsStack.
- **Service calls:** `familyTreeService.getTree()`, `getPersonSummary()`.
- **Edge cases:** empty tree (`EmptyState` → "Add the storyteller"); single node; very large tree (virtualize/zoom-to-fit); add-node taps that need a relationship type.

**Full Screen Tree** (`FullScreenTreeScreen`)
- **Purpose:** immersive zoom/pan canvas.
- **Data:** same tree query.
- **Components:** `TreeCanvas` (full bleed), `ZoomControls`, close.
- **Actions:** pan/zoom, select, close.
- **Navigation:** back to Family Tree Main / PersonProfile.
- **Service calls:** reuses `useFamilyTree()`.
- **Edge cases:** gesture performance; orientation; reset-zoom.

**AI Family Tree Suggestions** (`AIFamilyTreeSuggestionsScreen`)
- **Purpose:** review AI-detected possible connections — **nothing changes without confirmation**.
- **Data:** `useTreeSuggestions()` (`AISuggestion`s with confidence labels).
- **Components:** heading, `TrustNotice` ("AI never changes the family tree without your confirmation"), `AISuggestionCard` list with actions **Add as new / Link existing / Ignore / Decide later**.
- **Actions:** for each suggestion, add as new member, link to existing, ignore, or decide later.
- **Navigation:** Link existing → member picker; Add as new → may open AddEditPerson prefilled; back to tree.
- **Service calls:** `aiReviewService.getTreeSuggestions()`, `decideSuggestion(id, decision)`; on accept, `familyTreeService.upsertMember()` / `createRelationship(confirmed: true)`.
- **Edge cases:** "possible duplicate" suggestions (must show the candidate match to avoid duplicate people); empty (no suggestions → empty state); deciding later keeps it pending; never auto-mutates the tree.

**Add / Edit Person** (`AddEditPersonScreen`)
- **Purpose:** manual member create/edit with relationship fields.
- **Data:** member being edited (or empty), existing members for relationships.
- **Components:** `FormField`s (first/last name, relation, born/died `FuzzyDateField`), photo picker, relationship selectors, save/cancel.
- **Actions:** fill, attach photo, set relationships, save/delete.
- **Navigation:** back to Family Tree / Person Profile.
- **Service calls:** `familyTreeService.upsertMember()`, `createRelationship()`, optional delete.
- **Edge cases:** duplicate-name warning; deleting a person linked to memories (warn + reassign/unlink); circular relationships.

**Person Profile** (`PersonProfileScreen`)
- **Purpose:** a person enriched by memories, photos, and an AI biography draft.
- **Data:** `usePerson(id)` → member + AI summary draft + photos + memories told-by/about.
- **Components:** `PersonProfileHero` (photo, name, relation, born/died), `AIBiographySummaryCard` (draft until confirmed — `aiReview`), `PhotoAlbumRow`, "Memories told by this person", "Memories about this person", actions (Add memory about this person / Edit profile).
- **Actions:** confirm/edit AI summary, open a memory, add a memory about them, edit profile.
- **Navigation:** MemoryArticleScreen, RecordingScreen (about this person), AddEditPersonScreen.
- **Service calls:** `familyTreeService.getPerson()`, `aiReviewService.decideSummary()`, `memoryService.listForPerson(id)`.
- **Edge cases:** no memories yet (empty sections); no photos; AI summary missing/unconfirmed (clearly labeled draft); died date unknown.

---

## 12. Backend and API Assumptions

Kept MVP-simple. Presented as REST-like endpoints; with **Convex**, each maps to a query/mutation/action and processing-job status is a reactive subscription instead of a poll. All responses are Zod-validated client-side (`src/api/schemas`).

### Auth & user
- `POST /auth/apple` — exchange Apple credential → session.
- `GET /me` — current `User` + `activeWorkspaceId`.

### Family workspace
- `GET /workspaces/:id` — `FamilyWorkspace`.
- `POST /workspaces` — create (onboarding).

### Recordings & audio
- `POST /recordings` — create `Recording` (optional details) → returns upload target.
- `POST /media/upload-url` — signed URL for resumable audio/image upload (or Convex storage URL).
- `PATCH /recordings/:id/details` — attach narrator/people/date/place/language.
- `PATCH /recordings/:id/narrator` — set narrator (Missing Narrator).
- `GET /recordings/needs-attention` — inbox items (ready for review / missing narrator / suggestions waiting).
- `DELETE /recordings/:id` — delete recording (Article Review "Delete Recording").

### Processing
- `POST /recordings/:id/process` — create `ProcessingJob`.
- `GET /jobs/:id` — job `state`/`stage`/`progress` (poll; Convex: subscribe).
- `POST /jobs/:id/retry` — retry a failed job.

### Memory drafts (AI output)
- `GET /drafts/:recordingId` — `MemoryDraft` + `AISuggestion`s + transcript ref.
- `PATCH /drafts/:id` — edit title/body/metadata fields.
- `POST /drafts/:id/suggestions/:suggestionId/decide` — `{ decision: "confirm" | "edit" | "ignore" | "decide_later", editedValue? }`.
- `POST /drafts/:id/approve` — create `MemoryArticle` (approved); link people; normalize tags.
- `POST /drafts/:id/save` — keep as draft.

### Approved memories
- `GET /memories` — list (filters: tag, person, withPhotos, needsReview; grouping hint).
- `GET /memories/search?q=` — simple title/tag/person/date search.
- `GET /memories/:id` — detail.
- `PATCH /memories/:id` — edit.
- `GET /people/:id/memories` — told-by / about lists.

### Family members & relationships
- `GET /tree` — members + relationships.
- `POST /members` / `PATCH /members/:id` / `DELETE /members/:id`.
- `POST /relationships` / `DELETE /relationships/:id` (created with `confirmed: true`).

### AI suggestions (tree)
- `GET /tree/suggestions` — pending tree `AISuggestion`s with confidence labels.
- `POST /tree/suggestions/:id/decide` — `{ decision: "add_new" | "link_existing" | "ignore" | "decide_later", targetMemberId? }`.
- `POST /people/:id/summary/decide` — confirm/edit the AI biography summary.

### Media
- `POST /media/upload-url` — signed upload (audio/images).
- `GET /media/:id/url` — signed read URL (private).

### Notifications
- `POST /push/register` — register APNs token.
- `GET /notifications` — list `NotificationItem`s.
- `POST /notifications/:id/read`.

### Subscription
- `GET /subscription` — `SubscriptionStatus`.
- `GET /plans` — `SubscriptionPlan[]`.

> Client service functions mirror these: `recordingService`, `aiReviewService` (aka `aiProcessingService`), `memoryService`, `familyTreeService`, `mediaService`, `notificationService`, `settingsService`/`subscriptionService`, `authService`.

---

## 13. Permissions and iOS Considerations

- **Microphone** — request just-in-time on the first record; `NSMicrophoneUsageDescription` ("Memory Lane records conversations to turn them into memory articles."). Handle denied → explain + deep link to Settings.
- **Photo library** — `expo-image-picker` (`PHPicker`) needs no broad permission for picking, but set `NSPhotoLibraryUsageDescription`; request only when adding photos.
- **File / audio upload** — `expo-document-picker` (UIDocumentPicker) for "Upload Audio"; sandbox-copy the picked file before upload.
- **Push notifications** — request after the first recording is submitted (contextual, higher opt-in); APNs via `expo-notifications`; `NSUserNotificationsUsageDescription` copy oriented around "we'll notify you when your memory is ready."
- **Background upload limitations** — iOS suspends JS in the background; use `expo-file-system` background-capable uploads (or chunked + resumable) so large audio survives backgrounding; design for "upload may finish after the app is closed."
- **Processing continues on backend when app is closed** — the job runs server-side; the app re-syncs job state on next foreground and relies on push for "ready."
- **Safe areas** — `react-native-safe-area-context` everywhere via `ScreenContainer`; never hardcode the 62 pt status row.
- **iOS status bar** — dark (forest) content on the cream background; `expo-status-bar` style per screen.
- **Large tap targets** — ≥ 44 pt; the design's 44–58 pt circular controls already comply.
- **Accessibility** — Dynamic Type (scale Inter/Newsreader sizes), VoiceOver labels on icon-only buttons (mic, account, settings, chevrons), sufficient contrast (forest/ink on cream passes; verify gold/muted on small text), reduce-motion for processing animations.
- **Data privacy expectations for family recordings** — see §15; surface the data storage policy from Settings; private-by-default.

---

## 14. Error, Empty, and Loading States

Render via the `EmptyState` and `ProcessingState` design-system components, plus inline error banners; keep the warm, reassuring tone of the design.

| State | Where | Treatment |
| --- | --- | --- |
| No memories yet | Memories Home | `EmptyState` → "Record your first family memory" CTA to Record |
| No family members yet | Family Tree | `EmptyState` → "Add the storyteller" CTA to Add Person |
| No recordings yet | Record Home | Hide "Needs Your Attention"; show Start Card prominently |
| Missing narrator | Record Home inbox / MissingNarrator | Gold attention item with chevron → MissingNarrator |
| Upload failed | Recording / Processing | Inline error + Retry; keep local audio until success |
| Recording permission denied | Recording | Blocking explainer + "Open Settings" |
| Processing failed | Processing / inbox | Error card + Retry; never show a fabricated article |
| AI draft generation failed | Processing / Article Review | Explicit failure; offer Retry; do not present an empty/placeholder draft as real |
| Network unavailable | Global | Offline banner; serve MMKV-cached memories; disable mutations with notice |
| No search results | Memories search | `EmptyState` → "No memories match" + clear-filters |
| AI suggestions pending | Article Review / AI Tree Suggestions | "Needs confirmation" badges + pending chips; require resolution before/at approve |
| Unsaved edits | Article Review / Edit Memory / Add-Edit Person | Confirm-on-exit dialog; offer Save as Draft |
| Loading | All lists/detail | Skeleton cards using `Card` shapes; `ProcessingState` for jobs |

---

## 15. Security and Privacy Notes

- **Audio = sensitive family data.** Store private by default; encrypt at rest; access only via short-lived signed URLs. Never expose a raw public media URL.
- **AI content can be wrong.** Names, relationships, dates can be incorrect — which is exactly why approval is mandatory and AI output is visually marked "draft / needs confirmation" everywhere it appears.
- **User confirmation is mandatory** before important data is treated as fact: approving a memory, confirming people/relationships, accepting a tree suggestion, confirming a person's AI biography. The data model enforces it (`AISuggestion`, `Relationship.confirmed`, `ReviewStatus`).
- **Recordings private by default** — scoped to the family workspace; no external sharing in MVP.
- **Drafts ≠ final memories** — drafts never appear in the approved Memories browse surfaces; "Needs review" routes to review, not to a normal article view.
- **Deletion behavior must be clear** — "Delete Recording" on Article Review and destructive deletes (primary admin) must confirm and explain what is removed (recording, transcript, draft, derived suggestions). Define cascade rules explicitly.
- **Consent is an open question** (README) — recording elders and naming third parties needs a consent stance before any sharing/export feature; the Data Storage Policy screen is the surface for this and must be reachable from Settings.
- **Data storage policy accessible from Settings** — `DataStoragePolicyScreen`, versioned (`FamilyWorkspace.dataStoragePolicyVersion`).
- **Keys & auth** — provider keys (STT/Claude) live only on the backend; client holds only a session token in `expo-secure-store` (Keychain).

---

## 16. Testing Strategy

| Layer | Tooling | What to test |
| --- | --- | --- |
| Components | `jest` + `@testing-library/react-native` | `Button`/`Card`/`Chip`/`FormField` variants; `AISuggestionCard` renders the right actions per context; `MemoryCard`; `ProcessingState` step states; `BottomTabBar` active states |
| Navigation | RNTL + a test navigator | Tab routing; modal presentation of Article Review / AI Tree Suggestions; deep links from notifications route correctly |
| Forms | RNTL + `react-hook-form` + `zod` | Add Recording Details (all-optional/skippable), Add/Edit Person (relationships), Edit Memory; `FuzzyDateField` parsing |
| Recording flow | RNTL + mocked `expo-audio` | record → finish → details → create job → Processing transitions; permission-denied path |
| Memory approval flow | RNTL + `msw` | review → confirm/edit/ignore suggestions → approve creates a `MemoryArticle`; "Save as Draft" keeps draft; "Delete Recording" cascade |
| Family tree suggestions | RNTL + `msw` | Add as new / Link existing / Ignore / Decide later; **assert the approved tree is unchanged** until a confirm decision; duplicate-match surfaced |
| Services / API | `jest` + `msw` | service functions hit the right endpoints; Zod schemas reject malformed payloads |
| Data model validation | `jest` + `zod` | round-trip parse of every domain type; invariant: AI fields only on draft/suggestion types, never on approved entities |
| E2E (iOS) | `maestro` | full happy path on a simulator/TestFlight build: record → process (mocked) → approve → browse → link person |

CI: typecheck + lint + unit/component + Maestro smoke on PRs; EAS build on main.

---

## 17. MVP Implementation Roadmap

**Phase 1 — Foundation & static screens**
- Expo + TypeScript + EAS project; ESLint/Prettier; fonts (Inter/Newsreader/Geist Mono).
- `design-system` tokens + primitives (`Button`, `Card`, `Chip`, `FormField`, `EmptyState`, `ProcessingState`, `BottomTabBar`, `ScreenContainer`) from §10.
- Navigation skeleton (Root/Tabs/ReviewModal/Settings) per §4.
- Build every Pencil screen statically with the components (pixel-faithful, no data).

**Phase 2 — Mock data & the UI loop**
- Local mock data + MMKV; wire screens with TanStack Query against `msw`/mock services.
- Recording capture/upload UI (`expo-audio`, `expo-document-picker`) with mocked backend.
- Memories browsing (Recent/Timeline/People/Themes, search, filters) on mock data.
- Family tree (canvas, nodes, person profile) on mock data.
- Article Review fully interactive against a mock draft + suggestions (confirm/edit/ignore; approve creates a mock article).

**Phase 3 — Backend & AI processing**
- Stand up Convex (or REST) + media storage; real audio upload (resumable/background).
- Processing job creation + status (subscription/poll); Processing screen driven by real `stage`.
- STT + Claude (`claude-opus-4-8`) pipeline: extraction (structured outputs) + draft generation.
- Article Review against real drafts; approve → real `MemoryArticle`.

**Phase 4 — Curation, tree linking, settings, notifications**
- AI Family Tree Suggestions (Add as new/Link existing/Ignore/Decide later) with the no-auto-mutate guarantee.
- People linking (told-by/about) + Person Profile AI summary confirm flow.
- Settings stack (account, data storage policy, subscription) from the top-right icon.
- APNs push: "memory ready to review" + gentle resurfacing; deep linking.

**Phase 5 — Polish, accessibility, testing, TestFlight**
- Empty/error/loading states everywhere (§14); offline behavior.
- Accessibility pass (Dynamic Type, VoiceOver, contrast, reduce-motion).
- Test suites (§16) + Maestro happy path; performance pass on tree + long articles.
- EAS Build → TestFlight; OTA via EAS Update for fixes.

---

## 18. Deferred / Future Architecture

These are **out of MVP scope** and must not shape the core architecture beyond leaving room. Per the README "Removed / Deferred" section and the task constraints:

- **Printed books / album builder / print checkout / print-on-demand fulfillment** — large product/payment/logistics surface; revisit after the archive has value.
- **Landing page / public website** — marketing, not the app loop.
- **Public / external sharing** — privacy + consent surface; family-private only for now.
- **Complex multi-family switching** — one account ↔ one active workspace in MVP; the model uses `activeWorkspaceId` so multi-family can be layered later.
- **Full album builder / auto-drafted albums** — depends on a mature archive.
- **Advanced semantic search & vector indexing** — MVP ships simple title/tag/person/date search; semantic search is additive later.
- **Read-aloud / speech synthesis** — accessibility-nice but not required; original audio playback covers the need for now.
- **Recollection version tabs** — one article per recording in MVP; versioning is additive.
- **Speaker diarization & automatic narrator detection** — MVP uses manual narrator assignment / confirmation (`Recording.narratorMemberId`, Missing Narrator flow).
- **Ambient long-session segmentation** — MVP handles intentional recordings and uploaded files.
- **In-app / telephony call recording** — upload covers existing recordings.

Architectural hooks that keep these cheap later: `activeWorkspaceId` (multi-family), `FuzzyDate` + tags (timeline/semantic search), `Transcript.segments` (optional, ready for diarization), `MediaAsset` (book/album export), `SubscriptionStatus`/`SubscriptionPlan` (tiering).

---

## 19. Final Engineering Recommendation

Start concretely, in this order:

1. **Build the design tokens and static screens first.** Encode the Pencil tokens (§10) and the 9 components, then reproduce every Pencil screen statically. This locks the visual language and surfaces layout/safe-area issues early.
2. **Build navigation exactly to the Pencil flows.** Three tabs (Record/Memories/Family Tree), focused screens and the Article Review / AI Suggestions modal stack, Settings from the top-right icon — not a tab. Encode each control's navigation target (the Pencil `metadata.target` is the spec).
3. **Use mock data first.** Wire TanStack Query + Zustand + React Hook Form against `msw`/mock services so the entire record → review → approve → browse → link loop works before any backend exists.
4. **Implement recording/upload second.** `expo-audio` + `expo-document-picker` + `expo-file-system` (resumable/background) against the mock backend.
5. **Add backend + AI processing after the UI loop is clear.** Convex (or REST) + media storage; STT + Claude (`claude-opus-4-8`, structured outputs for extraction); processing-job status by subscription/poll. The AI pipeline is backend-only.
6. **Keep AI output as draft data until confirmed — always.** `AISuggestion<T>`, `MemoryDraft` vs `MemoryArticle`, `Relationship.confirmed`. The family tree and approved archive are mutated only by an explicit user decision. This single rule is the backbone of "AI suggests, the human curates."
```
