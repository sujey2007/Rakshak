import Link from "next/link";
import { Footer, Icon, Logo, ThemeToggle } from "@/components/ui";
import HeroScene from "@/components/HeroScene";
import { getRetriever } from "@/lib/rag";
import { llmAvailable } from "@/lib/llm";
import styles from "./home.module.css";

export const dynamic = "force-dynamic";

const TOOLS = [
  { href: "/dashboard", icon: "activity", title: "Control room", who: "For the 108 dispatcher",
    text: "Every active case on one 60-minute board, a live map, trauma beds and the ambulance fleet." },
  { href: "/coach", icon: "camera", title: "CPR coach", who: "For the person doing CPR",
    text: "The camera counts compressions, checks the rate and arm position, and corrects the rescuer out loud." },
  { href: "http://localhost:8081", icon: "heart", title: "Bystander app", who: "For whoever reaches the crash first", external: true,
    text: "SOS in three questions, automatic crash detection, first aid quoted from WHO, and a 108 fallback with no network." },
];

export default function Home() {
  const r = getRetriever();
  const docs = [...new Set(r.chunks.map((c) => c.doc))];
  return (
    <div className={styles.page}>
      <header className={styles.top}>
        <Link href="/" className={styles.brand}><Logo /><b>Golden Hour Copilot</b></Link>
        <nav className={styles.nav}>
          <Link href="/dashboard">Control room</Link>
          <Link href="/coach">CPR coach</Link>
          <ThemeToggle />
        </nav>
      </header>
      <div className="lane" />

      <section className={styles.hero}>
        <div className={styles.copy}>
          <h1>Get a crash victim to the right hospital inside the golden hour.</h1>
          <p className={styles.lead}>
            Most road deaths in India happen in the first hour, before the patient reaches a hospital that can treat them.
            This app covers that hour: the bystander gets cited first-aid steps, the 108 control room watches the clock,
            and the patient is sent to a hospital with CT, a trauma surgeon and blood, not just the nearest building.
          </p>
          <div className={styles.actions}>
            <Link className="btn danger" href="/dashboard"><Icon name="activity" />Open the control room</Link>
            <Link className="btn" href="/coach"><Icon name="camera" />Try the CPR coach</Link>
          </div>
          <p className={styles.event}>Road Safety Hackathon 2027 · Theme 3: emergency care that saves crash victims</p>
        </div>
        <div className={styles.art}><HeroScene /></div>
      </section>

      <section className={styles.tools}>
        {TOOLS.map((t) => (
          <a key={t.title} className={styles.tool} href={t.href} target={t.external ? "_blank" : undefined} rel="noreferrer">
            <span className={styles.toolIcon}><Icon name={t.icon} size={22} /></span>
            <span className={styles.who}>{t.who}</span>
            <h2>{t.title} <span aria-hidden>→</span></h2>
            <p>{t.text}</p>
          </a>
        ))}
      </section>

      <section className={styles.facts}>
        <div>
          <b className="display">{r.chunks.length || "0"}</b>
          <span>passages indexed from {docs.join(", ") || "no source yet. Run npm run ingest"}</span>
        </div>
        <div>
          <b className="display">9</b>
          <span>first-aid cards, every step a word-for-word sentence from the manual with its page number</span>
        </div>
        <div>
          <b className="display">{llmAvailable() ? "LLM" : "0"}</b>
          <span>{llmAvailable() ? "model rephrases retrieved passages, and every step must cite one" : "words written by an AI. Answers are quoted from the manual, not generated"}</span>
        </div>
      </section>

      <Footer />
    </div>
  );
}
