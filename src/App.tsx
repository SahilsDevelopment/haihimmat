import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link, NavLink, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { formatMoney, MAX_ADD_AMOUNT, MIN_ADD_AMOUNT, PREVIEW_OTP, REPORT_MAIL } from "./config";
import { initialsFor, projectedRank, rankEntries, topPage, type Entry, type Period, type RankedEntry } from "./rank";
import { readSession, SAMPLE_ACCOUNT, writeSession, type Session } from "./session";
import { readStoredTheme, resolveTheme, saveTheme, systemTheme, type ThemeChoice } from "./theme";

const PERIODS: { id: Period; label: string }[] = [
  { id: "all", label: "All time" },
  { id: "week", label: "This week" },
  { id: "month", label: "This month" },
  { id: "year", label: "This year" },
];

const SAMPLE_HISTORY = [
  { id: "h1", label: "Listing opened", amount: 12000, date: "12 Nov 2026" },
  { id: "h2", label: "Top up", amount: 24500, date: "28 Nov 2026" },
];

function assetUrl(path: string) {
  if (!path) return "";
  if (path.startsWith("http")) return path;
  return `${import.meta.env.BASE_URL}${path.replace(/^\.\//, "")}`;
}

function Avatar({ name, avatar, large }: { name: string; avatar?: string; large?: boolean }) {
  if (avatar) return <img className={`avatar${large ? " avatar-lg" : ""}`} src={assetUrl(avatar)} alt="" />;
  return <div className={`avatar-fallback${large ? " avatar-lg" : ""}`} aria-hidden="true">{initialsFor(name)}</div>;
}

function useEntries() {
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let stop = false;
    fetch(`${import.meta.env.BASE_URL}data/entries.json`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) throw new Error("Could not load sample entries.");
        const data = (await res.json()) as Entry[];
        if (!stop) setEntries(data);
      })
      .catch((err: Error) => {
        if (!stop) setError(err.message);
      });
    return () => {
      stop = true;
    };
  }, []);
  return { entries, error };
}

function ScrollToTop() {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname, location.search]);
  return null;
}

function useParallax() {
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches) return;
    const root = document.documentElement;
    const onScroll = () => root.style.setProperty("--scroll", String(window.scrollY));
    const onMove = (event: PointerEvent) => {
      root.style.setProperty("--px", String((event.clientX / window.innerWidth - 0.5) * 18));
      root.style.setProperty("--py", String((event.clientY / window.innerHeight - 0.5) * 14));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);
}

function Laurel({ rank }: { rank: number }) {
  return (
    <span className="laurel" aria-label={`Rank ${rank}`}>
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <path d="M17 36c-6-4-9-11-8-18 4 2 7 6 8 11" />
        <path d="M15 31c-4-3-6-8-6-13 3 1 6 4 7 8" />
        <path d="M31 36c6-4 9-11 8-18-4 2-7 6-8 11" />
        <path d="M33 31c4-3 6-8 6-13-3 1-6 4-7 8" />
        <circle cx="24" cy="24" r="8.5" />
      </svg>
      <b>{rank}</b>
    </span>
  );
}

function StageMark({ rank }: { rank: number }) {
  return (
    <div className="block">
      <span className="block-stars" aria-hidden="true">✦ ✦ ✦</span>
      <i>{rank}</i>
      <span className="block-wreath" aria-hidden="true">
        <svg viewBox="0 0 80 28">
          <path d="M30 22c-8-3-13-10-12-18 4 2 8 6 10 12" />
          <path d="M50 22c8-3 13-10 12-18-4 2-8 6-10 12" />
        </svg>
      </span>
    </div>
  );
}

function ReportButton({ id, name }: { id: string; name: string }) {
  return (
    <Link
      className="report-btn"
      to={`/legal/report?entry=${encodeURIComponent(id)}`}
      aria-label={`Report ${name}`}
      title={`Report ${name}`}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 21V4" />
        <path d="M6 5h10.5l-1.8 3.6L16.5 12H6" />
      </svg>
    </Link>
  );
}

function Layout({
  theme,
  onTheme,
  children,
}: {
  theme: ThemeChoice;
  onTheme: () => void;
  children: React.ReactNode;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  return (
    <div className="app">
      <div className="space" aria-hidden="true">
        <span className="spot" />
        <span className="spot-core" />
        <span className="spot-floor" />
      </div>
      <header className="topbar">
        <div className="bar-inner">
          <button className="round-btn" type="button" aria-label="Back" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/"))}>←</button>
          <Link className="brand brand-center" to="/" aria-label="HaiHimmat home">
            <img className="wordmark wordmark-light" src={assetUrl("logo-wordmark-light.svg")} alt="" />
            <img className="wordmark wordmark-dark" src={assetUrl("logo-wordmark-dark.svg")} alt="" />
          </Link>
          <nav className="topnav" aria-label="Primary">
            <NavLink to="/">Home</NavLink>
            <NavLink to="/board">Board</NavLink>
            <NavLink to="/add">Add</NavLink>
            <NavLink to="/account">Account</NavLink>
          </nav>
          <div className="bar-tools">
            <button className="theme-btn" type="button" onClick={onTheme} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}>
              {theme === "dark" ? "Light" : "Dark"}
            </button>
          </div>
          <button className="round-btn menu-btn" type="button" aria-label="Menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((value) => !value)}>☰</button>
        </div>
        {menuOpen ? (
          <nav className="menu-panel glass" aria-label="Menu">
            <NavLink to="/" onClick={() => setMenuOpen(false)}>Home</NavLink>
            <NavLink to="/board" onClick={() => setMenuOpen(false)}>Board</NavLink>
            <NavLink to="/add" onClick={() => setMenuOpen(false)}>Add</NavLink>
            <NavLink to="/account" onClick={() => setMenuOpen(false)}>Account</NavLink>
            <NavLink to="/login" onClick={() => setMenuOpen(false)}>Log in</NavLink>
          </nav>
        ) : null}
      </header>
      <p className="sample-badge">Sample data — preview</p>
      {children}
      <footer className="site-footer">
        <p>HaiHimmat. The listing total sets rank. Nothing of value is returned. Domain: [PLACEHOLDER DOMAIN].</p>
        <nav aria-label="Legal">
          <Link to="/legal/terms">Terms</Link>
          <Link to="/legal/refunds">Refunds</Link>
          <Link to="/legal/privacy">Privacy</Link>
          <Link to="/legal/pricing">Pricing</Link>
          <Link to="/legal/contact">About</Link>
          <Link to="/legal/grievance">Grievance</Link>
          <Link to="/legal/report">Report content</Link>
        </nav>
      </footer>
      <nav className="tabbar" aria-label="Mobile">
        <NavLink to="/">Home</NavLink>
        <NavLink to="/board">Board</NavLink>
        <NavLink to="/add">Add</NavLink>
        <NavLink to="/account">Account</NavLink>
      </nav>
    </div>
  );
}

function LandingPage() {
  const { entries } = useEntries();
  const top = useMemo(() => (entries ? rankEntries(entries).slice(0, 3) : []), [entries]);
  return (
    <main className="page landing">
      <section className="hero glass">
        <p className="kicker">Hai himmat?</p>
        <h1>Your listing, ranked by total.</h1>
        <p className="lede">HaiHimmat is a public listing board. Rank follows the listing total. This preview uses fictional sample data.</p>
        <div className="actions">
          <Link className="btn" to="/signup">Claim your spot</Link>
          <Link className="btn btn-ghost" to="/board">View leaderboard</Link>
        </div>
      </section>
      <section className="section">
        <h2>How it works</h2>
        <div className="how-grid">
          <article className="glass card"><b>1</b><h3>Create a listing</h3><p>Add a name, message, and optional link.</p></article>
          <article className="glass card"><b>2</b><h3>Add to your total</h3><p>Choose an amount. Rank updates from the new total.</p></article>
          <article className="glass card"><b>3</b><h3>Appear on the board</h3><p>The top 20 stay visible. Ties go to the earlier listing.</p></article>
        </div>
      </section>
      <section className="section">
        <h2>Current top 3</h2>
        <div className="mini-podium">
          {top.map((entry) => (
            <Link key={entry.id} className="glass card mini-card" to={`/e/${entry.id}`}>
              <Avatar name={entry.name} avatar={entry.avatar} />
              <strong>{entry.name}</strong>
              <span>{entry.handle}</span>
              <em>#{entry.rank} · {formatMoney(entry.amount)}</em>
            </Link>
          ))}
        </div>
      </section>
      <section className="glass card cta-band">
        <div>
          <h2>Claim your spot</h2>
          <p>New listings start with sign up, a short profile, and an amount.</p>
        </div>
        <Link className="btn" to="/signup">Claim your spot</Link>
      </section>
      <section className="section glass card">
        <h2>Pricing and rules</h2>
        <ul className="rules">
          <li>Minimum add amount {formatMoney(MIN_ADD_AMOUNT)}. Single add cap {formatMoney(MAX_ADD_AMOUNT)}.</li>
          <li>Rank uses the listing total. Equal totals keep the earlier timestamp ahead.</li>
          <li>The fee buys the listing only. A change in rank returns nothing of value.</li>
          <li>Payers confirm they are 18 or older and accept the draft terms before the pay step.</li>
          <li>Payments are not open in this preview.</li>
        </ul>
        <Link to="/legal/pricing">Read the draft pricing page</Link>
      </section>
    </main>
  );
}

function BoardPage() {
  const { entries, error } = useEntries();
  const params = useSearchParams()[0];
  const page = params.get("page") === "2" ? 2 : 1;
  const period = (PERIODS.some((item) => item.id === params.get("period")) ? params.get("period") : "all") as Period;
  const ranked = useMemo(() => (entries ? rankEntries(entries, period) : []), [entries, period]);
  const podium = [ranked[1], ranked[0], ranked[2]].filter(Boolean) as RankedEntry[];
  const rows = topPage(ranked, page);
  const session = readSession();
  const you = session?.entryId ? ranked.find((entry) => entry.id === session.entryId) : null;

  return (
    <main className="page board-page">
      {error ? <p className="error">{error}</p> : null}
      <section className="stage">
        <p className="kicker">Leaderboard</p>
        <h1>Top 20</h1>
        <div className="podium">
          {podium.map((entry) => (
            <article key={entry.id} className={`podium-slot slot-${entry.rank}`}>
              <Avatar name={entry.name} avatar={entry.avatar} large />
              <strong>{entry.name}</strong>
              <span>{formatMoney(entry.displayAmount)}</span>
              <StageMark rank={entry.rank} />
            </article>
          ))}
        </div>
      </section>
      <div className="board-split">
        <section className="sheet glass">
          <div className="tabs" role="tablist" aria-label="Sample period">
            {PERIODS.map((item) => (
              <Link key={item.id} role="tab" aria-selected={period === item.id} className={period === item.id ? "is-on" : ""} to={`/board?period=${item.id}&page=1`}>
                {item.label}
              </Link>
            ))}
          </div>
          <div className="rows">
            {rows.map((entry) => (
              <article key={entry.id} className="row">
                <Laurel rank={entry.rank} />
                <Avatar name={entry.name} avatar={entry.avatar} />
                <div>
                  <Link to={`/e/${entry.id}`}>{entry.name}</Link>
                  <small>{entry.handle}</small>
                </div>
                <b className="row-amount">{formatMoney(entry.displayAmount)}</b>
                <ReportButton id={entry.id} name={entry.name} />
              </article>
            ))}
          </div>
          <div className="pager">
            <Link className={page === 1 ? "is-on" : ""} aria-current={page === 1 ? "page" : undefined} to={`/board?period=${period}&page=1`}>Page 1</Link>
            <Link className={page === 2 ? "is-on" : ""} aria-current={page === 2 ? "page" : undefined} to={`/board?period=${period}&page=2`}>Page 2</Link>
          </div>
        </section>
        <aside className="side glass">
          <p className="kicker">Your listing</p>
          {you ? (
            <>
              <h2>{you.name}</h2>
              <p>#{you.rank} · {formatMoney(you.displayAmount)}</p>
            </>
          ) : (
            <>
              <h2>No listing yet</h2>
              <p>Sign in to see rank and total.</p>
            </>
          )}
          <Link className="btn" to="/add">Add to your total</Link>
        </aside>
      </div>
    </main>
  );
}

function AddPage() {
  const navigate = useNavigate();
  const { entries } = useEntries();
  const session = readSession();
  const [amount, setAmount] = useState(499);
  const [step, setStep] = useState<"amount" | "consent" | "locked">("amount");
  const [age, setAge] = useState(false);
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (session?.kind === "new" && !session.name) navigate("/setup");
  }, [navigate, session]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

  if (!session) {
    return (
      <main className="page narrow">
        <section className="glass card">
          <h1>Add to your total</h1>
          <p>Sign in to add to an existing listing, or create a new one.</p>
          <div className="actions">
            <Link className="btn" to="/login">Log in</Link>
            <Link className="btn btn-ghost" to="/signup">Sign up</Link>
          </div>
        </section>
      </main>
    );
  }

  const currentRank = entries
    ? projectedRank(entries, session.total, session.kind === "sample" ? "2026-11-18T12:40:00.000Z" : new Date().toISOString(), session.entryId)
    : null;
  const nextTotal = session.total + amount;
  const nextRank = entries
    ? projectedRank(entries, nextTotal, session.kind === "sample" ? "2026-11-18T12:40:00.000Z" : new Date().toISOString(), session.entryId)
    : null;

  function continueConsent(event: FormEvent) {
    event.preventDefault();
    if (amount < MIN_ADD_AMOUNT || amount > MAX_ADD_AMOUNT) {
      setError(`Enter an amount from ${formatMoney(MIN_ADD_AMOUNT)} to ${formatMoney(MAX_ADD_AMOUNT)}.`);
      return;
    }
    setError(null);
    setStep("consent");
  }

  function lockPay(event: FormEvent) {
    event.preventDefault();
    if (!age || !agree) {
      setError("Confirm that you are 18 or older and agree to the terms.");
      return;
    }
    setError(null);
    setStep("locked");
  }

  return (
    <main className="page narrow">
      <p className="kicker">{session.kind === "new" ? "New listing" : "Existing listing"}</p>
      <h1>Add to your total</h1>
      <p className="lede">This preview does not submit payment details.</p>
      {error ? <p className="error">{error}</p> : null}
      <section className="glass card stat-grid">
        <div><small>Current total</small><strong>{formatMoney(session.total)}</strong></div>
        <div><small>Current rank</small><strong>{currentRank ? `#${currentRank}` : "—"}</strong></div>
        <div><small>New total</small><strong>{formatMoney(nextTotal)}</strong></div>
        <div><small>Projected rank</small><strong>{nextRank ? `#${nextRank}` : "—"}</strong></div>
      </section>
      {step === "amount" ? (
        <form className="glass card form" onSubmit={continueConsent}>
          <div className="tiers">
            {[49, 99, 499, 999, 2499].map((tier) => (
              <button key={tier} className={`btn btn-ghost${amount === tier ? " is-on" : ""}`} type="button" onClick={() => setAmount(tier)}>{formatMoney(tier)}</button>
            ))}
          </div>
          <label>Amount to add
            <input type="number" min={MIN_ADD_AMOUNT} max={MAX_ADD_AMOUNT} value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
          </label>
          <p>Full price for this add: {formatMoney(amount)}. After this add the listing total would be {formatMoney(nextTotal)}, with projected rank #{nextRank ?? "—"}.</p>
          <button className="btn" type="submit">Review price and terms</button>
        </form>
      ) : null}
      {step === "consent" ? (
        <form className="glass card form" onSubmit={lockPay}>
          <p>Full price: {formatMoney(amount)}. This amount is non-refundable except as stated in the draft refund terms. A change in rank returns nothing of value.</p>
          <label className="check"><input type="checkbox" checked={age} onChange={(e) => setAge(e.target.checked)} /> I confirm I am 18 or older.</label>
          <label className="check"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /> I agree to the terms, including the listing and refund rules.</label>
          <button className="btn" type="submit">Continue to pay step</button>
        </form>
      ) : null}
      {step === "locked" ? (
        <section className="glass card locked">
          <h2>Payments opening soon</h2>
          <p>This preview does not take payment and does not send your details anywhere.</p>
          <p>Amount that would be added later: {formatMoney(amount)}</p>
          <button className="btn" type="button" disabled>Payments opening soon</button>
        </section>
      ) : null}
    </main>
  );
}

function AuthPage({ mode }: { mode: "login" | "signup" }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  function submit(event: FormEvent) {
    event.preventDefault();
    localStorage.setItem("haihimmat.pendingAuth", JSON.stringify({ mode, email }));
    navigate("/otp");
  }
  return (
    <main className="page narrow">
      <section className="glass card form">
        <p className="kicker">{mode === "login" ? "Welcome back" : "Create a listing"}</p>
        <h1>{mode === "login" ? "Log in" : "Sign up"}</h1>
        <p className="lede">Preview only. Nothing is sent to a server.</p>
        <form className="form" onSubmit={submit}>
          <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
          <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} /></label>
          <button className="btn" type="submit">Continue to OTP</button>
        </form>
        {mode === "login" ? (
          <button className="btn btn-ghost" type="button" onClick={() => { writeSession(SAMPLE_ACCOUNT); navigate("/account"); }}>
            Open sample account
          </button>
        ) : (
          <p><Link to="/login">Already have a preview account?</Link></p>
        )}
      </section>
    </main>
  );
}

function OtpPage() {
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const pending = JSON.parse(localStorage.getItem("haihimmat.pendingAuth") || "null") as { mode: "login" | "signup"; email: string } | null;
  function submit(event: FormEvent) {
    event.preventDefault();
    if (code !== PREVIEW_OTP) {
      setError("Use the preview code shown on this screen.");
      return;
    }
    if (pending?.mode === "signup") {
      writeSession({ kind: "new", name: "", handle: "", message: "", link: "", total: 0 });
      navigate("/setup");
      return;
    }
    writeSession(SAMPLE_ACCOUNT);
    navigate("/account");
  }
  return (
    <main className="page narrow">
      <form className="glass card form" onSubmit={submit}>
        <p className="kicker">One-time code</p>
        <h1>Enter OTP</h1>
        <p className="lede">Preview code: {PREVIEW_OTP}. No message is sent.</p>
        {error ? <p className="error">{error}</p> : null}
        <label>OTP<input inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value)} required /></label>
        <button className="btn" type="submit">Verify and continue</button>
      </form>
    </main>
  );
}

function SetupPage() {
  const navigate = useNavigate();
  const session = readSession();
  const [name, setName] = useState(session?.name ?? "");
  const [handle, setHandle] = useState(session?.handle ?? "");
  const [message, setMessage] = useState(session?.message ?? "");
  const [link, setLink] = useState(session?.link ?? "");
  function submit(event: FormEvent) {
    event.preventDefault();
    writeSession({ kind: "new", name, handle: handle.startsWith("@") ? handle : `@${handle}`, message, link, total: 0 });
    navigate("/add");
  }
  return (
    <main className="page narrow">
      <form className="glass card form" onSubmit={submit}>
        <p className="kicker">New listing</p>
        <h1>Set up your listing</h1>
        <label>Name<input value={name} onChange={(e) => setName(e.target.value)} required /></label>
        <label>Handle<input value={handle} onChange={(e) => setHandle(e.target.value)} required /></label>
        <label>Message<input value={message} onChange={(e) => setMessage(e.target.value)} required /></label>
        <label>Optional link<input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://example.com/you" /></label>
        <button className="btn" type="submit">Choose an amount</button>
      </form>
    </main>
  );
}

function AccountPage() {
  const navigate = useNavigate();
  const { entries } = useEntries();
  const [session, setSession] = useState<Session | null>(readSession());
  const [editing, setEditing] = useState(false);
  if (!session) {
    return (
      <main className="page narrow">
        <section className="glass card">
          <h1>Account</h1>
          <p>Log in to see a sample profile, or sign up to create a listing.</p>
          <div className="actions">
            <Link className="btn" to="/login">Log in</Link>
            <Link className="btn btn-ghost" to="/signup">Sign up</Link>
          </div>
        </section>
      </main>
    );
  }
  const rank = entries
    ? projectedRank(entries, session.total, "2026-11-18T12:40:00.000Z", session.entryId)
    : null;
  const entry = entries?.find((item) => item.id === session.entryId);
  return (
    <main className="page account-page">
      <section className="glass card profile-card">
        <Avatar name={session.name || "New listing"} avatar={entry?.avatar} large />
        <div>
          <p className="kicker">Profile</p>
          <h1>{session.name || "New listing"}</h1>
          <p>{session.handle}</p>
          <p>{session.message}</p>
          {session.link ? <Link to={`/leave?to=${encodeURIComponent(session.link)}`}>Visit link</Link> : null}
        </div>
      </section>
      <div className="account-split">
        <section className="glass card">
          <h2>Current total and rank</h2>
          <p className="stat">{formatMoney(session.total)}</p>
          <p>{session.total ? `#${rank}` : "Not ranked until a total is recorded."}</p>
          <Link className="btn" to="/add">Add to your total</Link>
        </section>
        <section className="glass card">
          <h2>Contribution history</h2>
          {session.kind === "sample" ? SAMPLE_HISTORY.map((item) => (
            <p key={item.id} className="history-row"><span>{item.label}<small>{item.date}</small></span><b>{formatMoney(item.amount)}</b></p>
          )) : <p>No contributions yet. Payments are not open in this preview.</p>}
        </section>
      </div>
      <section className="glass card">
        <div className="actions spread">
          <h2>Edit profile</h2>
          <button className="btn btn-ghost" type="button" onClick={() => setEditing((value) => !value)}>{editing ? "Close" : "Edit profile"}</button>
        </div>
        {editing ? (
          <form className="form" onSubmit={(event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            const next = {
              ...session,
              name: String(form.get("name") || session.name),
              message: String(form.get("message") || session.message),
              link: String(form.get("link") || ""),
            };
            writeSession(next);
            setSession(next);
            setEditing(false);
          }}>
            <label>Name<input name="name" defaultValue={session.name} /></label>
            <label>Message<input name="message" defaultValue={session.message} /></label>
            <label>Link<input name="link" defaultValue={session.link} /></label>
            <button className="btn" type="submit">Save preview profile</button>
          </form>
        ) : <p>Profile edits stay in this browser for the preview.</p>}
      </section>
      <button className="btn btn-ghost" type="button" onClick={() => { writeSession(null); navigate("/login"); }}>Log out</button>
    </main>
  );
}

function EntryPage() {
  const { id } = useParams();
  const { entries } = useEntries();
  const ranked = entries ? rankEntries(entries) : [];
  const entry = ranked.find((item) => item.id === id);
  if (!entry) return <main className="page narrow"><p>Listing not found in the sample data.</p></main>;
  return (
    <main className="page narrow">
      <article className="glass card profile-card">
        <Avatar name={entry.name} avatar={entry.avatar} large />
        <div>
          <p className="kicker">Sample listing #{entry.rank}</p>
          <h1>{entry.name}</h1>
          <p>{entry.handle}</p>
          <p>{entry.message}</p>
          <p>{formatMoney(entry.amount)}</p>
          {entry.link ? <Link to={`/leave?to=${encodeURIComponent(entry.link)}`}>Visit link</Link> : null}
          <div className="actions">
            <ReportButton id={entry.id} name={entry.name} />
            <a className="text-btn" href={`mailto:${REPORT_MAIL}?subject=${encodeURIComponent(`Report ${entry.name}`)}`}>Report by email</a>
          </div>
        </div>
      </article>
    </main>
  );
}

function LeavePage() {
  const target = useSearchParams()[0].get("to") ?? "";
  let safe = "";
  try {
    const url = new URL(target);
    if (url.protocol === "https:") safe = url.toString();
  } catch {
    safe = "";
  }
  return (
    <main className="page narrow">
      <section className="glass card">
        <h1>You are leaving HaiHimmat</h1>
        <p>This link is user-submitted. HaiHimmat does not endorse the destination.</p>
        {safe ? <a href={safe} rel="nofollow ugc sponsored noopener noreferrer">Continue to {safe}</a> : <p className="error">That link is not allowed.</p>}
      </section>
    </main>
  );
}

function ReportLegal() {
  const id = useSearchParams()[0].get("entry");
  const { entries } = useEntries();
  const entry = entries?.find((item) => item.id === id);
  return (
    <Legal title="Report content">
      {entry ? <p>Reporting sample listing {entry.name} ({entry.handle}).</p> : <p>Open Report on a listing to name it here.</p>}
      <p>Every listing has a Report control. This preview does not store reports. Write to {REPORT_MAIL}.</p>
    </Legal>
  );
}

function Legal({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="page narrow">
      <p className="legal-flag">PLACEHOLDER DRAFT for owner review. Not legal advice. Replace legal name, address, and phone before any public launch.</p>
      <article className="glass card"><h1>{title}</h1>{children}</article>
    </main>
  );
}

export function App() {
  const [theme, setTheme] = useState<ThemeChoice>(() => resolveTheme());
  useParallax();

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (!readStoredTheme()) setTheme(systemTheme());
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  return (
    <>
    <ScrollToTop />
    <Layout
      theme={theme}
      onTheme={() => setTheme((value) => {
        const next = value === "dark" ? "light" : "dark";
        saveTheme(next);
        return next;
      })}
    >
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/board" element={<BoardPage />} />
        <Route path="/add" element={<AddPage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/signup" element={<AuthPage mode="signup" />} />
        <Route path="/otp" element={<OtpPage />} />
        <Route path="/setup" element={<SetupPage />} />
        <Route path="/e/:id" element={<EntryPage />} />
        <Route path="/leave" element={<LeavePage />} />
        <Route path="/legal/terms" element={<Legal title="Terms of use"><p>HaiHimmat is a paid public listing board. Rank follows the listing total. Equal totals keep the earlier timestamp ahead. The fee buys the listing and nothing else. Payers must be 18 or older.</p><p>Operator: [PLACEHOLDER LEGAL NAME], [PLACEHOLDER ADDRESS], [PLACEHOLDER PHONE].</p></Legal>} />
        <Route path="/legal/refunds" element={<Legal title="Refund and cancellation"><p>Listing amounts are non-refundable except for a duplicate charge, a technical failure, a rejected listing, or a proven unauthorised payment.</p></Legal>} />
        <Route path="/legal/privacy" element={<Legal title="Privacy"><p>This preview keeps mock login state in the browser only. No advertising trackers are used.</p></Legal>} />
        <Route path="/legal/pricing" element={<Legal title="Pricing"><p>Minimum add amount {formatMoney(MIN_ADD_AMOUNT)}. Single add cap {formatMoney(MAX_ADD_AMOUNT)}. Prices use the configured currency. Payments are not open in this preview.</p></Legal>} />
        <Route path="/legal/contact" element={<Legal title="About and contact"><p>HaiHimmat. Legal name: [PLACEHOLDER LEGAL NAME]. Address: [PLACEHOLDER ADDRESS]. Phone: [PLACEHOLDER PHONE]. Domain: [PLACEHOLDER DOMAIN].</p></Legal>} />
        <Route path="/legal/grievance" element={<Legal title="Grievance officer"><p>Name: [PLACEHOLDER GRIEVANCE OFFICER NAME]. Email: [grievance-placeholder@example.com]. Phone: [PLACEHOLDER PHONE].</p></Legal>} />
        <Route path="/legal/report" element={<ReportLegal />} />
      </Routes>
    </Layout>
    </>
  );
}
