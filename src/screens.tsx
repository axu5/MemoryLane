"use client";

import {
  ArrowLeft,
  BookOpen,
  Check,
  ImageIcon,
  Loader2,
  Mic,
  Network,
  PenLine,
  Search,
  ShieldCheck,
  Sparkles,
  Square,
  Upload,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { AccountButton } from "@/src/components/account-button";
import { authClient } from "@/src/auth/client";
import {
  aggregatePeople,
  aggregateThemes,
  useApproveMemory,
  useIngestAudio,
  useMemories,
  useMemory,
} from "@/src/hooks/use-memories";
import { formatDuration, useRecorder } from "@/src/hooks/use-recorder";
import type { MemoryListItem, MemoryStatus } from "@/src/types/memory";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// App shell: auth gate shared by every route
// ---------------------------------------------------------------------------

export function AppShell({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  const { data: session, isPending } = authClient.useSession();

  if (isPending) {
    return (
      <main className="grid min-h-screen place-items-center bg-background px-4">
        <Loader2 className="size-6 animate-spin text-forest" />
      </main>
    );
  }

  if (!session) {
    return <SignIn />;
  }

  return <div className={cn("min-h-dvh bg-background", wide && "px-4 py-6")}>{children}</div>;
}

function SignIn() {
  const [loading, setLoading] = useState(false);
  return (
    <main className="mx-auto grid min-h-screen max-w-3xl place-items-center px-4 py-8">
      <section className="rounded-[2rem] border border-border bg-card/85 p-8 shadow-card backdrop-blur md:p-12">
        <Badge variant="gold">Sign in to continue</Badge>
        <h1 className="mt-5 font-display text-5xl leading-none text-forest md:text-7xl">Memory Lane starts with a trusted family account.</h1>
        <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground">Memory Lane is private to your family. Sign in with Google to record conversations, let AI draft memory articles, and keep every memory linked to your account.</p>
        <Button
          className="mt-8"
          size="lg"
          disabled={loading}
          onClick={() => {
            setLoading(true);
            authClient.signIn.social({ provider: "google", callbackURL: "/" });
          }}
        >
          {loading ? <Loader2 className="animate-spin" /> : null}
          Continue with Google
        </Button>
      </section>
    </main>
  );
}

// ---------------------------------------------------------------------------
// Shared chrome
// ---------------------------------------------------------------------------

function Screen({ children, hasNav = false }: { children: React.ReactNode; hasNav?: boolean }) {
  return (
    <div className="min-h-dvh w-full bg-background">
      <div className={cn("mx-auto w-full max-w-md px-4 pt-6", hasNav ? "pb-28" : "pb-10")}>{children}</div>
      {hasNav ? <BottomNav /> : null}
    </div>
  );
}

function TopBar({ label, back }: { label?: string; back?: string }) {
  return (
    <div className="mb-5 flex items-center justify-between">
      {back ? (
        <Button asChild variant="ghost" size="icon" className="bg-card shadow-card">
          <Link href={back} aria-label="Go back"><ArrowLeft /></Link>
        </Button>
      ) : (
        <div className="size-11" />
      )}
      {label ? <p className="text-sm font-black text-forest">{label}</p> : null}
      <AccountButton />
    </div>
  );
}

function BottomNav() {
  const pathname = usePathname();
  const items = [
    { Icon: Mic, label: "Record", href: "/", match: (p: string) => p === "/" || p.startsWith("/record") },
    { Icon: BookOpen, label: "Memories", href: "/memories", match: (p: string) => p.startsWith("/memories") },
    { Icon: Network, label: "Family Tree", href: "/family-tree", match: (p: string) => p.startsWith("/family-tree") },
  ];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card/95 backdrop-blur">
      <div className="mx-auto grid w-full max-w-md grid-cols-3 gap-1 p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        {items.map(({ Icon, label, href, match }) => (
          <Link
            key={label}
            href={href}
            className={cn(
              "grid place-items-center rounded-[1.4rem] py-2 text-[0.65rem] font-bold text-muted-foreground",
              match(pathname) && "bg-sage text-primary",
            )}
          >
            <Icon className="size-5" />
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

function Tabs({ active }: { active: string }) {
  const tabs = [
    ["Recent", "/memories"],
    ["Timeline", "/memories"],
    ["People", "/memories/people"],
    ["Themes", "/memories/themes"],
  ] as const;
  return (
    <div className="mt-4 grid grid-cols-4 rounded-full bg-card p-1 text-center text-xs font-black shadow-card">
      {tabs.map(([tab, href]) => (
        <Link key={tab} href={href} className={cn("rounded-full py-2 text-muted-foreground", tab === active && "bg-sage text-primary")}>
          {tab}
        </Link>
      ))}
    </div>
  );
}

function StatusBadge({ status }: { status: MemoryStatus }) {
  if (status === "needs_review") return <Badge variant="gold">Needs review</Badge>;
  if (status === "failed") return <Badge variant="outline">Failed</Badge>;
  if (status === "analyzed") return <Badge>Saved</Badge>;
  return <Badge variant="outline">Processing</Badge>;
}

function Loading({ label = "Loading..." }: { label?: string }) {
  return (
    <div className="mt-10 grid place-items-center gap-3 text-muted-foreground">
      <Loader2 className="size-6 animate-spin text-forest" />
      <p className="text-sm font-bold">{label}</p>
    </div>
  );
}

function EmptyState({ icon: Icon, title, body, cta }: { icon: typeof Mic; title: string; body: string; cta?: { href: string; label: string } }) {
  return (
    <Card className="mt-6">
      <CardContent className="grid place-items-center gap-3 p-8 text-center">
        <div className="grid size-14 place-items-center rounded-full bg-sage text-primary"><Icon className="size-7" /></div>
        <h3 className="font-display text-2xl text-forest">{title}</h3>
        <p className="text-sm leading-6 text-muted-foreground">{body}</p>
        {cta ? <Button asChild className="mt-1"><Link href={cta.href}>{cta.label}</Link></Button> : null}
      </CardContent>
    </Card>
  );
}

function MemoryCard({ memory }: { memory: MemoryListItem }) {
  return (
    <Link href={`/record/review?id=${memory.id}`} className="block">
      <Card className="mb-3">
        <CardContent className="flex gap-4 p-4">
          <div className="grid size-20 shrink-0 place-items-center rounded-2xl bg-sage text-primary"><ImageIcon /></div>
          <div className="min-w-0">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-display text-2xl leading-none text-forest">{memory.title}</h3>
            </div>
            <p className="mt-2 line-clamp-2 text-xs leading-5 text-muted-foreground">{memory.summary || "Draft memory awaiting review."}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <StatusBadge status={memory.status} />
              <Badge variant="outline">{memory.date}</Badge>
              {memory.themes[0] ? <Badge>{memory.themes[0]}</Badge> : null}
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

function MemoryRow({ id, title }: { id: number; title: string }) {
  return (
    <Link href={`/record/review?id=${id}`} className="mt-2 flex items-center gap-3 rounded-2xl bg-card p-3 text-sm font-black shadow-card">
      <div className="grid size-10 place-items-center rounded-xl bg-sage"><BookOpen className="size-5" /></div>
      {title}
    </Link>
  );
}

// ---------------------------------------------------------------------------
// Record flow
// ---------------------------------------------------------------------------

export function RecordHome() {
  const { data: session } = authClient.useSession();
  const { data: memories } = useMemories();
  const firstName = (session?.user?.name ?? "").split(" ")[0];
  const needsAttention = (memories ?? []).filter((m) => m.status === "needs_review");

  return (
    <Screen hasNav>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-bold text-gold">{firstName ? `Good afternoon, ${firstName}` : "Welcome back"}</p>
          <h1 className="font-display text-4xl leading-[0.9] text-forest">Capture a family memory</h1>
        </div>
        <AccountButton className="mt-2" />
      </div>
      <Card className="mt-5 text-center">
        <CardContent className="p-5">
          <p className="text-left text-sm leading-6 text-muted-foreground">Record a conversation or upload an audio file. AI will turn it into a memory article linked to your account.</p>
          <Link href="/record/recording" className="mx-auto my-6 grid size-28 place-items-center rounded-full bg-primary text-primary-foreground shadow-soft"><Mic className="size-10" /></Link>
          <p className="font-black">Start Recording</p>
          <p className="text-xs text-muted-foreground">Tap the microphone to begin</p>
        </CardContent>
      </Card>
      <AudioUploadCard />
      <Link href="/record/prompt" className="mt-4 block">
        <Card className="border-forest/40">
          <CardContent className="flex items-center gap-4 p-4">
            <div className="grid size-11 place-items-center rounded-full bg-primary text-white"><Sparkles /></div>
            <div className="flex-1"><p className="font-black">Use a Memory Prompt</p><p className="text-xs text-muted-foreground">Choose a question before recording</p></div>
          </CardContent>
        </Card>
      </Link>
      <div className="mt-5 flex justify-between text-sm font-black">
        <span>Needs Your Attention</span>
        <span className="text-muted-foreground">{needsAttention.length} item{needsAttention.length === 1 ? "" : "s"}</span>
      </div>
      {needsAttention.length === 0 ? (
        <p className="mt-2 rounded-2xl bg-card p-3 text-xs text-muted-foreground shadow-card">Nothing waiting. New recordings appear here until you review and save them.</p>
      ) : (
        needsAttention.map((memory) => (
          <Link key={memory.id} href={`/record/review?id=${memory.id}`} className="mt-2 flex items-center gap-3 rounded-2xl bg-card p-3 text-xs font-black shadow-card">
            <Check className="size-4 text-gold" />
            <span className="flex-1 truncate">{memory.title}</span>
            <Badge variant="gold">Review</Badge>
          </Link>
        ))
      )}
    </Screen>
  );
}

function AudioUploadCard() {
  const ingest = useIngestAudio();
  const router = useRouter();

  function handleUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    ingest.mutate(file, {
      onSuccess: (data) => router.push(`/record/review?id=${data.recordingId}`),
    });
  }

  const status = ingest.isPending
    ? "Uploading, transcribing, and drafting..."
    : ingest.isError
      ? ingest.error.message
      : "Audio is private to your family workspace.";

  return (
    <Card className="mt-4 border-primary/20 bg-sage/80">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-white"><Upload className="size-5" /></div>
          <div>
            <p className="font-black">Upload an audio file</p>
            <p className="text-xs leading-5 text-muted-foreground">AI generates a transcript, speakers, people, dates, places, themes, and a draft memory article.</p>
          </div>
        </div>
        <label className={cn("mt-3 flex h-11 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-border bg-card text-sm font-black shadow-card", ingest.isPending && "pointer-events-none opacity-60")}>
          {ingest.isPending ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
          {ingest.isPending ? "Processing..." : "Choose audio file"}
          <input className="sr-only" type="file" accept="audio/*" onChange={handleUpload} disabled={ingest.isPending} />
        </label>
        <p className={cn("mt-2 text-xs font-bold", ingest.isError ? "text-destructive" : "text-primary")}>{status}</p>
      </CardContent>
    </Card>
  );
}

export function PromptSelection() {
  return (
    <Screen hasNav>
      <TopBar label="Memory Prompt" back="/" />
      <h2 className="font-display text-4xl leading-none text-forest">What story would you like to tell?</h2>
      <p className="mt-2 text-sm text-muted-foreground">Choose a prompt or start freely.</p>
      <div className="my-4 flex flex-wrap gap-2"><Badge>Childhood</Badge><Badge variant="outline">Family</Badge><Badge variant="outline">Work</Badge><Badge variant="outline">Love</Badge></div>
      {["Describe your childhood home.", "Who showed you kindness when you were young?", "What family tradition do you remember most?", "Tell a story about your first job."].map((prompt) => (
        <Link key={prompt} href="/record/recording" className="block">
          <Card className="mb-3"><CardContent className="flex gap-3 p-4"><div className="grid size-10 place-items-center rounded-full bg-sage"><BookOpen className="size-4" /></div><p className="text-sm font-semibold">{prompt}<br /><span className="text-xs text-gold">Childhood</span></p></CardContent></Card>
        </Link>
      ))}
      <Button variant="secondary" className="w-full"><PenLine />Write my own prompt</Button>
    </Screen>
  );
}

export function RecordingScreen() {
  const recorder = useRecorder();
  const ingest = useIngestAudio();
  const router = useRouter();

  // Once recording stops and a blob exists, push it through the AI pipeline.
  useEffect(() => {
    if (recorder.state === "stopped" && recorder.blob && ingest.isIdle) {
      ingest.mutate(recorder.blob, {
        onSuccess: (data) => router.push(`/record/review?id=${data.recordingId}`),
      });
    }
  }, [recorder.state, recorder.blob, ingest, router]);

  const processing = ingest.isPending || (recorder.state === "stopped" && !ingest.isError);

  if (recorder.state === "stopped" && ingest.isError) {
    return (
      <Screen>
        <TopBar back="/" />
        <h2 className="mx-auto max-w-xs text-center font-display text-4xl leading-none text-forest">We couldn&apos;t process that recording</h2>
        <p className="mt-5 text-center text-sm text-destructive">{ingest.error.message}</p>
        <div className="mt-10 grid gap-3">
          <Button onClick={() => recorder.blob && ingest.mutate(recorder.blob, { onSuccess: (data) => router.push(`/record/review?id=${data.recordingId}`) })}>Try again</Button>
          <Button asChild variant="outline"><Link href="/">Back to record</Link></Button>
        </div>
      </Screen>
    );
  }

  if (processing) {
    return (
      <Screen>
        <TopBar back="/" />
        <h2 className="mx-auto max-w-xs text-center font-display text-4xl leading-none text-forest">Creating your memory article</h2>
        <p className="mt-5 text-center text-sm text-muted-foreground">Transcribing the conversation and finding people, dates, and themes.</p>
        <div className="mt-16 grid place-items-center"><Loader2 className="size-16 animate-spin text-primary" /></div>
        <div className="mt-16 flex gap-3 rounded-2xl bg-sage p-4 text-sm"><ShieldCheck className="size-5" />The article stays a draft until you review, confirm, and save it.</div>
      </Screen>
    );
  }

  return (
    <Screen>
      <TopBar label="Recording" back="/" />
      <Card><CardContent className="p-4"><p className="text-xs font-bold text-gold">Microphone capture</p><p className="font-display text-2xl text-forest">Tell your story aloud</p></CardContent></Card>
      <div className="mt-16 text-center font-mono text-5xl font-black tracking-widest text-forest">{formatDuration(recorder.seconds)}</div>
      <div className={cn("mx-auto mt-14 grid size-40 place-items-center rounded-full ring-[26px]", recorder.state === "recording" ? "bg-primary/15 ring-primary/15" : "bg-sage/70 ring-sage/45")}>
        {recorder.state === "idle" ? (
          <button type="button" onClick={recorder.start} className="grid size-20 place-items-center rounded-full bg-primary text-white shadow-soft"><Mic className="size-9" /></button>
        ) : (
          <button type="button" onClick={recorder.stop} className="grid size-20 place-items-center rounded-full bg-primary text-white shadow-soft"><Square className="size-8" /></button>
        )}
      </div>

      {recorder.error ? <p className="mt-8 text-center text-sm font-bold text-destructive">{recorder.error}</p> : null}

      <div className="mt-16 grid grid-cols-2 gap-3">
        {recorder.state === "recording" ? <Button variant="outline" onClick={recorder.pause}>Pause</Button> : null}
        {recorder.state === "paused" ? <Button variant="outline" onClick={recorder.resume}>Resume</Button> : null}
        {recorder.state === "idle" ? <Button variant="outline" onClick={recorder.start}>Start</Button> : null}
        <Button asChild variant="destructive"><Link href="/">Discard</Link></Button>
        <Button className="col-span-2" onClick={recorder.stop} disabled={recorder.state === "idle"}><Check />Finish &amp; create memory</Button>
      </div>
      <p className="mt-8 text-center text-xs text-muted-foreground">Recording is saved privately until you approve the memory article.</p>
    </Screen>
  );
}

export function ProcessingScreen() {
  return (
    <Screen>
      <TopBar back="/" />
      <h2 className="mx-auto max-w-xs text-center font-display text-4xl leading-none text-forest">How processing works</h2>
      <p className="mt-5 text-center text-sm text-muted-foreground">When you upload or finish a recording, these steps run automatically.</p>
      <Card className="mt-6"><CardContent className="p-5">{["Uploading recording", "Transcribing conversation", "Finding people, dates, and themes", "Writing article draft", "Ready for review"].map((step) => <div key={step} className="mt-3 flex items-center gap-3 text-sm"><Check className="size-4 text-primary" />{step}</div>)}</CardContent></Card>
      <div className="mt-5 flex gap-3 rounded-2xl bg-sage p-4 text-sm"><ShieldCheck className="size-5" />The article stays a draft until you review, confirm, and save it.</div>
      <Button asChild className="mt-5 w-full"><Link href="/">Back to recording</Link></Button>
    </Screen>
  );
}

export function ArticleReview() {
  return (
    <Suspense fallback={<Screen><Loading label="Opening draft..." /></Screen>}>
      <ArticleReviewInner />
    </Suspense>
  );
}

function ArticleReviewInner() {
  const params = useSearchParams();
  const idParam = params.get("id");
  const id = idParam ? Number(idParam) : null;
  const { data: memory, isLoading, isError } = useMemory(id);
  const approve = useApproveMemory();
  const router = useRouter();
  const [showTranscript, setShowTranscript] = useState(false);

  if (!id) {
    return (
      <Screen>
        <TopBar label="Draft review" back="/memories" />
        <EmptyState icon={BookOpen} title="No memory selected" body="Open a memory from your list to review its AI draft." cta={{ href: "/memories", label: "Go to memories" }} />
      </Screen>
    );
  }

  return (
    <Screen>
      <TopBar label={memory?.status === "analyzed" ? "Memory" : "Draft review"} back="/memories" />
      {isLoading ? <Loading label="Loading draft..." /> : null}
      {isError ? <EmptyState icon={BookOpen} title="Memory not found" body="This memory may have been removed or belongs to another account." cta={{ href: "/memories", label: "Back to memories" }} /> : null}
      {memory ? (
        <>
          <Card><CardContent className="flex items-center justify-between p-4"><div className="min-w-0"><p className="text-xs font-bold text-gold">AI-generated title</p><h2 className="truncate font-display text-3xl text-forest">{memory.title}</h2></div><StatusBadge status={memory.status} /></CardContent></Card>

          <Card className="mt-3"><CardHeader><div className="flex justify-between"><p className="font-black">Memory details</p>{memory.status === "needs_review" ? <Badge variant="gold">Needs confirmation</Badge> : null}</div></CardHeader><CardContent className="space-y-2 text-sm">
            <p><b>People mentioned</b><br />{memory.people.length ? memory.people.join(", ") : "None detected"}</p>
            <p><b>Date / period</b><br />{memory.date}</p>
            <p><b>Place</b><br />{memory.places.length ? memory.places.join(", ") : "Unknown"}</p>
          </CardContent></Card>

          {(memory.themes.length > 0 || memory.people.length > 0) ? (
            <Card className="mt-3 bg-sage"><CardContent className="p-4"><p className="font-black"><Sparkles className="mr-2 inline size-4" />AI found people and themes</p><div className="mt-3 flex flex-wrap gap-2">{[...memory.people, ...memory.themes].slice(0, 8).map((chip) => <Badge key={chip}>{chip}</Badge>)}</div></CardContent></Card>
          ) : null}

          {memory.speakers.length > 0 ? (
            <Card className="mt-3"><CardContent className="p-4"><p className="font-black">Inferred speakers</p><div className="mt-2 space-y-2">{memory.speakers.map((s) => <div key={s.id} className="rounded-xl bg-card p-2 text-xs shadow-card"><div className="flex justify-between"><b>{s.possibleName ?? s.label}</b><Badge variant="outline">{s.confidence}</Badge></div>{s.evidence[0] ? <p className="mt-1 text-muted-foreground">{s.evidence[0]}</p> : null}</div>)}</div></CardContent></Card>
          ) : null}

          <Card className="mt-3"><CardContent className="p-4"><p className="text-xs font-bold text-gold">AI-generated article draft</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6">{memory.article || memory.summary || "No draft text was generated."}</p></CardContent></Card>

          {memory.conversationalTranscript ? (
            <>
              <Button variant="outline" className="mt-3 w-full" onClick={() => setShowTranscript((v) => !v)}>{showTranscript ? "Hide transcript" : "View full transcript"}</Button>
              {showTranscript ? <Card className="mt-3"><CardContent className="whitespace-pre-wrap p-4 text-sm leading-6 text-muted-foreground">{memory.conversationalTranscript}</CardContent></Card> : null}
            </>
          ) : null}

          <Button
            className="mt-4 w-full"
            disabled={approve.isPending}
            onClick={() => approve.mutate({ id }, { onSuccess: () => router.push("/memories") })}
          >
            {approve.isPending ? <Loader2 className="animate-spin" /> : <Check />}
            {memory.status === "analyzed" ? "Saved — back to memories" : "Approve and save memory"}
          </Button>
        </>
      ) : null}
    </Screen>
  );
}

// ---------------------------------------------------------------------------
// Memories flow
// ---------------------------------------------------------------------------

export function MemoriesHome() {
  const { data: memories, isLoading } = useMemories();
  const [query, setQuery] = useState("");
  const [theme, setTheme] = useState<string | null>(null);

  const themeChips = useMemo(() => aggregateThemes(memories ?? []).slice(0, 5).map((t) => t.name), [memories]);
  const filtered = useMemo(() => {
    return (memories ?? []).filter((m) => {
      const matchesQuery = query.trim() === "" || `${m.title} ${m.summary}`.toLowerCase().includes(query.toLowerCase());
      const matchesTheme = !theme || m.themes.includes(theme);
      return matchesQuery && matchesTheme;
    });
  }, [memories, query, theme]);

  return (
    <Screen hasNav>
      <div className="flex items-center justify-between"><h2 className="font-display text-5xl text-forest">Memories</h2><AccountButton /></div>
      <div className="relative mt-5"><Search className="absolute left-4 top-3.5 size-5 text-muted-foreground" /><Input className="pl-11" placeholder="Search family memories" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
      <Tabs active="Recent" />
      <div className="my-4 flex flex-wrap gap-2">
        <button type="button" onClick={() => setTheme(null)}><Badge variant={theme === null ? "default" : "outline"}>All</Badge></button>
        {themeChips.map((t) => <button key={t} type="button" onClick={() => setTheme(t === theme ? null : t)}><Badge variant={theme === t ? "default" : "outline"}>{t}</Badge></button>)}
      </div>
      {isLoading ? <Loading label="Loading memories..." /> : null}
      {!isLoading && (memories ?? []).length === 0 ? (
        <EmptyState icon={Mic} title="No memories yet" body="Record a conversation or upload audio. Your AI-drafted memories will appear here, linked to your account." cta={{ href: "/", label: "Capture a memory" }} />
      ) : null}
      {filtered.map((memory) => <MemoryCard key={memory.id} memory={memory} />)}
    </Screen>
  );
}

export function PeopleView() {
  const { data: memories, isLoading } = useMemories();
  const peopleAgg = useMemo(() => aggregatePeople(memories ?? []), [memories]);

  return (
    <Screen hasNav>
      <TopBar label="People" back="/memories" />
      <h2 className="font-display text-4xl text-forest">People</h2>
      <p className="text-sm text-muted-foreground">Family members AI detected across your memories.</p>
      <Tabs active="People" />
      {isLoading ? <Loading label="Loading people..." /> : null}
      {!isLoading && peopleAgg.length === 0 ? (
        <EmptyState icon={UserPlus} title="No people yet" body="As you add memories, the people mentioned in them will be collected here." cta={{ href: "/", label: "Add a memory" }} />
      ) : (
        <>
          <div className="my-4 rounded-2xl bg-sage p-4 text-sm font-black">{peopleAgg.length} {peopleAgg.length === 1 ? "person" : "people"} across your memories</div>
          {peopleAgg.map((person) => (
            <Link key={person.name} href={`/family-tree/person?name=${encodeURIComponent(person.name)}`} className="block">
              <Card className="mb-3"><CardContent className="p-4">
                <div className="flex items-center gap-3"><div className="grid size-12 place-items-center rounded-full bg-gold font-black text-white">{person.name.charAt(0).toUpperCase()}</div><div><h3 className="font-display text-3xl leading-none text-forest">{person.name}</h3><p className="text-xs font-bold text-gold">{person.count} {person.count === 1 ? "memory" : "memories"}</p></div></div>
                {person.memories[0] ? <p className="mt-3 text-xs"><BookOpen className="mr-1 inline size-3" /> {person.memories[0].title}</p> : null}
              </CardContent></Card>
            </Link>
          ))}
        </>
      )}
    </Screen>
  );
}

export function ThemesView() {
  const { data: memories, isLoading } = useMemories();
  const themesAgg = useMemo(() => aggregateThemes(memories ?? []), [memories]);

  return (
    <Screen hasNav>
      <TopBar label="Themes" back="/memories" />
      <h2 className="font-display text-4xl text-forest">Themes</h2>
      <p className="text-sm text-muted-foreground">Recurring topics across your saved memories.</p>
      <Tabs active="Themes" />
      {isLoading ? <Loading label="Loading themes..." /> : null}
      {!isLoading && themesAgg.length === 0 ? (
        <EmptyState icon={Sparkles} title="No themes yet" body="AI tags each memory with themes. Add a memory to start seeing patterns." cta={{ href: "/", label: "Add a memory" }} />
      ) : (
        <>
          <div className="my-4 rounded-2xl bg-sage p-4 text-sm font-black">{themesAgg.length} {themesAgg.length === 1 ? "theme" : "themes"} found</div>
          {themesAgg.map((theme) => (
            <Card key={theme.name} className="mb-3"><CardContent className="flex gap-4 p-4">
              <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-sage"><Sparkles /></div>
              <div className="min-w-0"><h3 className="font-display text-3xl leading-none text-forest">{theme.name}</h3><p className="mt-1 text-xs text-gold">{theme.count} {theme.count === 1 ? "memory" : "memories"}</p><div className="mt-2 flex flex-wrap gap-2">{theme.memories.slice(0, 3).map((m) => <Badge key={m.id} variant="outline">{m.title}</Badge>)}</div></div>
            </CardContent></Card>
          ))}
        </>
      )}
    </Screen>
  );
}

// ---------------------------------------------------------------------------
// Family tree flow
// ---------------------------------------------------------------------------

export function FamilyTree() {
  const { data: memories, isLoading } = useMemories();
  const peopleAgg = useMemo(() => aggregatePeople(memories ?? []), [memories]);
  const [selected, setSelected] = useState(0);

  const person = peopleAgg[selected];

  return (
    <Screen hasNav>
      <div className="flex items-center justify-between"><h2 className="font-display text-5xl text-forest">Family Tree</h2><AccountButton /></div>
      {isLoading ? <Loading label="Loading your family..." /> : null}
      {!isLoading && peopleAgg.length === 0 ? (
        <EmptyState icon={Network} title="Your tree is empty" body="Record a family memory and AI will suggest the people in it. Confirmed people build your family tree." cta={{ href: "/", label: "Record a memory" }} />
      ) : person ? (
        <>
          <Card className="mt-5"><CardContent className="p-4">
            <p className="mb-3 text-xs font-bold text-muted-foreground">People in your memories — tap to focus</p>
            <div className="flex flex-wrap gap-2">
              {peopleAgg.map((p, index) => (
                <button key={p.name} type="button" onClick={() => setSelected(index)} className={cn("rounded-2xl border border-border px-3 py-2 text-xs font-black shadow-card", index === selected ? "bg-primary text-white" : "bg-card text-forest")}>
                  {p.name}
                  <span className="ml-1 opacity-70">· {p.count}</span>
                </button>
              ))}
            </div>
          </CardContent></Card>

          <div className="mt-4 rounded-[1.6rem] bg-primary p-5 text-white shadow-soft">
            <h3 className="font-display text-3xl">{person.name}</h3>
            <p className="text-sm text-white/80">Appears in {person.count} {person.count === 1 ? "memory" : "memories"}</p>
            <Link href={`/family-tree/person?name=${encodeURIComponent(person.name)}`} className="mt-3 inline-block text-xs font-black underline">View full profile</Link>
          </div>

          <h3 className="mt-4 font-black">{person.name}&apos;s memories</h3>
          {person.memories.map((m) => <MemoryRow key={m.id} id={m.id} title={m.title} />)}
          <Button asChild className="mt-4 w-full"><Link href="/record/recording"><Mic />Record a new memory</Link></Button>
        </>
      ) : null}
    </Screen>
  );
}

export function Profile() {
  return (
    <Suspense fallback={<Screen><Loading /></Screen>}>
      <ProfileInner />
    </Suspense>
  );
}

function ProfileInner() {
  const params = useSearchParams();
  const name = params.get("name");
  const { data: memories, isLoading } = useMemories();

  const related = useMemo(() => (memories ?? []).filter((m) => name && m.people.includes(name)), [memories, name]);
  const themes = useMemo(() => aggregateThemes(related).slice(0, 6).map((t) => t.name), [related]);

  if (!name) {
    return (
      <Screen>
        <TopBar label="Profile" back="/family-tree" />
        <EmptyState icon={UserPlus} title="No person selected" body="Open a person from the family tree or people list." cta={{ href: "/family-tree", label: "Go to family tree" }} />
      </Screen>
    );
  }

  return (
    <Screen>
      <TopBar label="Profile" back="/family-tree" />
      <Card><CardContent className="p-5 text-center">
        <div className="mx-auto grid size-28 place-items-center rounded-full bg-gold font-display text-5xl font-black text-white">{name.charAt(0).toUpperCase()}</div>
        <h2 className="mt-4 font-display text-4xl text-forest">{name}</h2>
        <p className="font-bold text-gold">{related.length} {related.length === 1 ? "memory" : "memories"}</p>
      </CardContent></Card>

      {themes.length > 0 ? (
        <Card className="mt-3"><CardContent className="p-4"><p className="font-black"><Sparkles className="mr-1 inline size-4 text-gold" />Themes connected to {name}</p><div className="mt-2 flex flex-wrap gap-2">{themes.map((t) => <Badge key={t}>{t}</Badge>)}</div></CardContent></Card>
      ) : null}

      <h3 className="mt-4 font-black">Memories mentioning {name}</h3>
      {isLoading ? <Loading /> : null}
      {!isLoading && related.length === 0 ? (
        <p className="mt-2 rounded-2xl bg-card p-3 text-sm text-muted-foreground shadow-card">No memories mention this person yet.</p>
      ) : (
        related.map((m) => <MemoryRow key={m.id} id={m.id} title={m.title} />)
      )}
      <Button asChild className="mt-4 w-full"><Link href="/record/recording"><Mic />Add a memory about {name}</Link></Button>
    </Screen>
  );
}

// ---------------------------------------------------------------------------
// Design system reference
// ---------------------------------------------------------------------------

export function SystemPanel() {
  return (
    <section className="mx-auto w-full max-w-5xl rounded-[2rem] border border-border bg-background p-8 shadow-card">
      <p className="text-sm font-bold text-muted-foreground">Design System - Memory Lane AI</p>
      <h2 className="mt-3 font-display text-5xl text-forest">Memory Lane AI</h2>
      <p className="mt-2 text-muted-foreground">A warm app system for recording, writing, and connecting family memories.</p>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <Card><CardHeader><CardTitle>Color palette</CardTitle></CardHeader><CardContent className="space-y-2 text-sm">{[["Deep forest", "bg-primary"], ["CTA green", "bg-[#2d744c]"], ["Warm cream", "bg-background"], ["Light sage", "bg-sage"], ["Muted gold", "bg-gold"]].map(([name, cls]) => <div key={name} className="flex items-center gap-3"><span className={cn("size-7 rounded-lg border border-border", cls)} />{name}</div>)}</CardContent></Card>
        <Card><CardHeader><CardTitle>Memory card</CardTitle><CardDescription>Editorial title, summary, status, and date.</CardDescription></CardHeader><CardContent><Button asChild><Link href="/memories"><BookOpen />Open memories</Link></Button></CardContent></Card>
        <Card><CardHeader><CardTitle>Start here</CardTitle><CardDescription>Record a family story to begin building your shared archive.</CardDescription></CardHeader><CardContent><Button asChild><Link href="/"><Mic />Start recording</Link></Button></CardContent></Card>
      </div>
    </section>
  );
}
