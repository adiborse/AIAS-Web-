import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Bell,
  Building2,
  CheckCircle2,
  CreditCard,
  Fingerprint,
  Gauge,
  Landmark,
  LockKeyhole,
  LogOut,
  Menu,
  ReceiptText,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  TerminalSquare,
  UserCheck,
  WalletCards
} from "lucide-react";
import { startAuthentication, startRegistration } from "@simplewebauthn/browser";
import { api } from "./lib/api";
import { behaviorEvent, captureKeyRhythm, capturePointer, environmentEvent, sessionHeartbeat } from "./lib/signals";
import type { AuditLog, Decision, TrustSnapshot } from "../shared/types";
import type { Scenario } from "../shared/types";
import "./styles.css";

type View = "home" | "banking" | "security";

const transactions = [
  { id: "t1", name: "Salary credit", date: "Today", amount: "+$4,850.00", type: "in" },
  { id: "t2", name: "Rent payment", date: "Yesterday", amount: "-$1,420.00", type: "out" },
  { id: "t3", name: "Card purchase", date: "Jun 5", amount: "-$84.18", type: "out" },
  { id: "t4", name: "Savings transfer", date: "Jun 4", amount: "-$500.00", type: "out" }
];

export default function App() {
  const [view, setView] = useState<View>("home");
  const [username, setUsername] = useState("demo@securebank.local");
  const [displayName, setDisplayName] = useState("Aarav Sharma");
  const [session, setSession] = useState<TrustSnapshot | null>(null);
  const [message, setMessage] = useState("Use a passkey to access your account. No OTP required.");
  const [busy, setBusy] = useState(false);
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [audit, setAudit] = useState<AuditLog[]>([]);
  const [challengeAnswer, setChallengeAnswer] = useState("");

  const decisionTone = useMemo(() => toneForDecision(session?.decision), [session?.decision]);
  const trustPercent = session ? Math.round(session.score * 100) : 0;

  useEffect(() => {
    api.scenarios().then((data) => setScenarios(data.scenarios)).catch(() => undefined);
    loadAudit();
  }, []);

  useEffect(() => {
    if (!session) return;
    const timer = window.setInterval(async () => {
      const result = await api.addTrustEvent(sessionHeartbeat(session.sessionId));
      setSession(result.session);
      loadAudit();
    }, 15000);
    return () => window.clearInterval(timer);
  }, [session?.sessionId]);

  async function register() {
    setBusy(true);
    setMessage("Creating your secure passkey...");
    try {
      const { options } = await api.registerOptions(username, displayName);
      const response = await startRegistration(options);
      await api.verifyRegister(username, response);
      setMessage("Passkey created. You can now sign in without OTP.");
      loadAudit();
    } catch (error) {
      setMessage(readError(error));
    } finally {
      setBusy(false);
    }
  }

  async function login() {
    setBusy(true);
    setMessage("Checking your passkey...");
    try {
      const { options } = await api.loginOptions(username);
      const response = await startAuthentication(options);
      const result = await api.verifyLogin(username, response);
      setSession(result.session);
      setView("banking");
      setMessage("Signed in securely. AIAS is now protecting your banking session.");
      loadAudit();
    } catch (error) {
      setMessage(readError(error));
    } finally {
      setBusy(false);
    }
  }

  function logout() {
    setSession(null);
    setView("home");
    setMessage("You signed out. Your next session will require passkey verification.");
  }

  async function sendLiveSignals() {
    if (!session) return;
    const behavior = await api.addTrustEvent(behaviorEvent(session.sessionId));
    const environment = await api.addTrustEvent(environmentEvent(session.sessionId));
    setSession(environment.session ?? behavior.session);
    setMessage("Security context refreshed in the background.");
    loadAudit();
  }

  async function runScenario(scenario: Scenario) {
    if (!session) return;
    let latest = session;
    for (const event of scenario.events) {
      const result = await api.addTrustEvent({ ...event, sessionId: session.sessionId });
      latest = result.session;
    }
    setSession(latest);
    setMessage(`${scenario.name} simulated. Current decision: ${latest.decision}.`);
    loadAudit();
  }

  async function completeChallenge() {
    if (!session) return;
    const result = await api.challenge(session.sessionId, challengeAnswer || "confirmed locally");
    setSession(result.session);
    setChallengeAnswer("");
    setMessage("Security check completed. You can continue banking.");
    loadAudit();
  }

  async function runProtectedAction(label: string, score: number) {
    if (!session) {
      setMessage("Please sign in before using banking actions.");
      return;
    }

    const result = await api.addTrustEvent({
      sessionId: session.sessionId,
      type: "session",
      label,
      score,
      confidence: 0.78,
      metadata: { protectedAction: true }
    });
    setSession(result.session);
    setMessage(`${label}. Security decision: ${result.session.decision}.`);
    loadAudit();
  }

  async function loadAudit() {
    const data = await api.audit().catch(() => ({ logs: [] }));
    setAudit(data.logs);
  }

  return (
    <main onPointerMove={capturePointer}>
      <header className="topbar">
        <button className="menuButton" title="Menu">
          <Menu size={18} />
        </button>
        <div className="brand">
          <div className="brandMark">
            <Landmark size={20} />
          </div>
          <div>
            <strong>SecureBank</strong>
            <span>Personal Banking</span>
          </div>
        </div>
        <nav className="navLinks" aria-label="Primary">
          <button className={view === "home" ? "activeNav" : ""} onClick={() => setView("home")}>Home</button>
          <button className={view === "banking" ? "activeNav" : ""} onClick={() => setView(session ? "banking" : "home")}>Accounts</button>
          <button className={view === "security" ? "activeNav" : ""} onClick={() => setView(session ? "security" : "home")}>Security</button>
        </nav>
        <div className="topActions">
          <button className="iconButton" onClick={() => session && api.getSession(session.sessionId).then(setSession)} disabled={!session} title="Refresh">
            <RefreshCw size={18} />
          </button>
          <button className="iconButton" title="Notifications">
            <Bell size={18} />
          </button>
          {session ? (
            <button className="signOutButton" onClick={logout}>
              <LogOut size={16} />
              Sign out
            </button>
          ) : null}
        </div>
      </header>

      {view === "home" ? (
        <HomePage
          username={username}
          displayName={displayName}
          message={message}
          busy={busy}
          setUsername={setUsername}
          setDisplayName={setDisplayName}
          register={register}
          login={login}
        />
      ) : null}

      {view === "banking" && session ? (
        <BankingDashboard
          session={session}
          decisionTone={decisionTone}
          trustPercent={trustPercent}
          message={message}
          runProtectedAction={runProtectedAction}
          sendLiveSignals={sendLiveSignals}
          completeChallenge={completeChallenge}
          challengeAnswer={challengeAnswer}
          setChallengeAnswer={setChallengeAnswer}
          setView={setView}
        />
      ) : null}

      {view === "security" && session ? (
        <SecurityCenter
          session={session}
          decisionTone={decisionTone}
          scenarios={scenarios}
          audit={audit}
          runScenario={runScenario}
          sendLiveSignals={sendLiveSignals}
        />
      ) : null}
    </main>
  );
}

function HomePage(props: {
  username: string;
  displayName: string;
  message: string;
  busy: boolean;
  setUsername: (value: string) => void;
  setDisplayName: (value: string) => void;
  register: () => void;
  login: () => void;
}) {
  return (
    <section className="homeShell">
      <div className="homeCopy">
        <p className="eyebrow">Online banking</p>
        <h1>Bank securely without waiting for OTP codes</h1>
        <p className="summary">
          SecureBank uses passkeys and continuous risk checks to protect transfers, payments, cards, and account changes in the background.
        </p>
        <div className="featureRow">
          <div>
            <ShieldCheck size={18} />
            <strong>Passkey sign-in</strong>
            <span>No SMS dependency</span>
          </div>
          <div>
            <Activity size={18} />
            <strong>Live risk checks</strong>
            <span>Protection after login</span>
          </div>
          <div>
            <LockKeyhole size={18} />
            <strong>Step-up only when needed</strong>
            <span>Less interruption</span>
          </div>
        </div>
      </div>

      <div className="loginCard">
        <div className="panelTitle compactTitle">
          <Fingerprint size={20} />
          <h2>Sign in to SecureBank</h2>
        </div>
        <label>
          Email or username
          <input value={props.username} onChange={(event) => props.setUsername(event.target.value)} onKeyDown={captureKeyRhythm} />
        </label>
        <label>
          Full name
          <input value={props.displayName} onChange={(event) => props.setDisplayName(event.target.value)} onKeyDown={captureKeyRhythm} />
        </label>
        <div className="actions stackedActions">
          <button onClick={props.login} disabled={props.busy}>
            <ShieldCheck size={18} />
            Sign in with passkey
          </button>
          <button className="secondary" onClick={props.register} disabled={props.busy}>
            <Fingerprint size={18} />
            Create passkey
          </button>
        </div>
        <p className="message">{props.message}</p>
      </div>
    </section>
  );
}

function BankingDashboard(props: {
  session: TrustSnapshot;
  decisionTone: string;
  trustPercent: number;
  message: string;
  runProtectedAction: (label: string, score: number) => void;
  sendLiveSignals: () => void;
  completeChallenge: () => void;
  challengeAnswer: string;
  setChallengeAnswer: (value: string) => void;
  setView: (view: View) => void;
}) {
  return (
    <>
      <section className="accountHeader">
        <div>
          <p className="eyebrow">Welcome back</p>
          <h1>Good afternoon, Aarav</h1>
          <p className="summary">Your accounts are protected by invisible authentication during this session.</p>
        </div>
        <TrustPill decisionTone={props.decisionTone} session={props.session} trustPercent={props.trustPercent} />
      </section>

      <section className="bankGrid">
        <div className="panel balancePanel">
          <div className="panelTitle compactTitle">
            <WalletCards size={20} />
            <h2>Total balance</h2>
          </div>
          <strong className="balance">$24,681.40</strong>
          <span className="balanceSub">Across checking, savings, and card accounts</span>
          <div className="miniAccounts">
            <div><span>Everyday Checking</span><strong>$8,420.10</strong></div>
            <div><span>High Yield Savings</span><strong>$15,940.30</strong></div>
            <div><span>Credit Card Due</span><strong>$321.00</strong></div>
          </div>
        </div>

        <div className="panel actionPanel">
          <div className="panelTitle compactTitle">
            <ReceiptText size={20} />
            <h2>Banking actions</h2>
          </div>
          <div className="actionGrid">
            <button className="actionTile" onClick={() => props.runProtectedAction("Transfer prepared", 0.9)}>
              <ArrowUpRight size={20} />
              <strong>Transfer</strong>
              <span>Send money</span>
            </button>
            <button className="actionTile" onClick={() => props.runProtectedAction("Bill payment checked", 0.86)}>
              <ReceiptText size={20} />
              <strong>Pay bill</strong>
              <span>Utilities or rent</span>
            </button>
            <button className="actionTile" onClick={() => props.runProtectedAction("Card lock request checked", 0.78)}>
              <CreditCard size={20} />
              <strong>Manage card</strong>
              <span>Lock or limit</span>
            </button>
            <button className="actionTile" onClick={() => props.runProtectedAction("New device request checked", 0.56)}>
              <Smartphone size={20} />
              <strong>Add device</strong>
              <span>Needs extra trust</span>
            </button>
          </div>
        </div>
      </section>

      <section className="bankGrid lowerGrid">
        <div className="panel">
          <div className="panelTitle compactTitle">
            <Building2 size={20} />
            <h2>Recent activity</h2>
          </div>
          <div className="transactionList">
            {transactions.map((item) => (
              <div className="transaction" key={item.id}>
                <div className={item.type === "in" ? "txIcon in" : "txIcon out"}>
                  {item.type === "in" ? <ArrowDownLeft size={17} /> : <ArrowUpRight size={17} />}
                </div>
                <div>
                  <strong>{item.name}</strong>
                  <span>{item.date}</span>
                </div>
                <em>{item.amount}</em>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <div className="panelTitle compactTitle">
            <ShieldCheck size={20} />
            <h2>Security status</h2>
          </div>
          <div className={`responseBanner ${props.decisionTone}`}>
            {props.session.decision === "BLOCK" ? (
              <AlertTriangle size={20} />
            ) : props.session.decision === "SOFT_CHALLENGE" ? (
              <ShieldAlert size={20} />
            ) : (
              <CheckCircle2 size={20} />
            )}
            <p>{responseText(props.session.decision)}</p>
          </div>
          <div className="challengeBox">
            <input
              value={props.challengeAnswer}
              onChange={(event) => props.setChallengeAnswer(event.target.value)}
              placeholder="Local confirmation phrase"
              disabled={props.session.decision !== "SOFT_CHALLENGE"}
            />
            <button onClick={props.completeChallenge} disabled={props.session.decision !== "SOFT_CHALLENGE"}>
              Continue
            </button>
          </div>
          <div className="securityActions">
            <button className="secondary" onClick={props.sendLiveSignals}>
              <Activity size={18} />
              Refresh security context
            </button>
            <button className="secondary" onClick={() => props.setView("security")}>
              <ArrowRight size={18} />
              View security center
            </button>
          </div>
          <p className="message">{props.message}</p>
        </div>
      </section>
    </>
  );
}

function SecurityCenter(props: {
  session: TrustSnapshot;
  decisionTone: string;
  scenarios: Scenario[];
  audit: AuditLog[];
  runScenario: (scenario: Scenario) => void;
  sendLiveSignals: () => void;
}) {
  return (
    <>
      <section className="accountHeader">
        <div>
          <p className="eyebrow">Security center</p>
          <h1>Session protection and risk review</h1>
          <p className="summary">This view shows what the bank sees behind the scenes while the customer uses normal banking features.</p>
        </div>
        <TrustPill decisionTone={props.decisionTone} session={props.session} trustPercent={Math.round(props.session.score * 100)} />
      </section>

      <section className="grid dashboardGrid">
        <div className="panel">
          <div className="panelTitle compactTitle">
            <Gauge size={20} />
            <h2>Trust signals</h2>
          </div>
          <TrustDashboard session={props.session} />
          <div className="actions">
            <button className="secondary" onClick={props.sendLiveSignals}>
              <Activity size={18} />
              Send live signals
            </button>
          </div>
        </div>

        <div className="panel">
          <div className="panelTitle compactTitle">
            <TerminalSquare size={20} />
            <h2>Recent decisions</h2>
          </div>
          <div className="events">
            {props.session.events.slice(-8).reverse().map((event) => (
              <div className="event" key={event.id}>
                <span>{event.type}</span>
                <strong>{event.label}</strong>
                <small>{Math.round(event.resultingScore * 100)}% | {event.decision}</small>
              </div>
            ))}
          </div>
        </div>

        <div className="panel simulatorPanel">
          <div className="panelTitle compactTitle">
            <ShieldAlert size={20} />
            <h2>Risk simulation</h2>
          </div>
          <div className="scenarioList">
            {props.scenarios.map((scenario) => (
              <button key={scenario.id} className="scenario" onClick={() => props.runScenario(scenario)}>
                <strong>{scenario.name}</strong>
                <span>{scenario.description}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="panel audit">
        <div className="panelTitle compactTitle">
          <TerminalSquare size={20} />
          <h2>Audit trail</h2>
        </div>
        <div className="auditRows">
          {props.audit.map((row) => (
            <div className="auditRow" key={row.id}>
              <span>{new Date(row.createdAt).toLocaleTimeString()}</span>
              <strong>{row.action}</strong>
              <em>{row.decision ?? "INFO"}</em>
              <p>{row.detail}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

function TrustPill({ decisionTone, session, trustPercent }: { decisionTone: string; session: TrustSnapshot; trustPercent: number }) {
  return (
    <div className={`trustPill ${decisionTone}`}>
      <div>
        <span>{session.decision}</span>
        <strong>{trustPercent}% trust</strong>
      </div>
      <progress value={session.score} max={1} />
    </div>
  );
}

function TrustDashboard({ session }: { session: TrustSnapshot }) {
  return (
    <div className="meters">
      {Object.entries(session.breakdown).map(([name, value]) => (
        <div className="meter" key={name}>
          <div>
            <span>{name}</span>
            <strong>{Math.round(value * 100)}%</strong>
          </div>
          <progress value={value} max={1} />
        </div>
      ))}
    </div>
  );
}

function toneForDecision(decision?: Decision) {
  if (decision === "ALLOW") return "allow";
  if (decision === "SOFT_CHALLENGE") return "challenge";
  if (decision === "BLOCK") return "block";
  return "neutral";
}

function responseText(decision?: Decision) {
  if (decision === "ALLOW") return "Everything looks normal. You can continue banking without an OTP prompt.";
  if (decision === "SOFT_CHALLENGE") return "We need a quick local confirmation before this action continues.";
  if (decision === "BLOCK") return "This session is blocked because the risk level is too high.";
  return "Sign in to start protected banking.";
}

function readError(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong";
}
