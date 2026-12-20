import Link from "next/link";
import { Footer, Icon, Logo, ThemeToggle } from "@/components/ui";
import { getRetriever } from "@/lib/rag";
import { llmAvailable } from "@/lib/llm";
import styles from "./home.module.css";

export const dynamic = "force-dynamic";

export default function Home() {
  const r = getRetriever();
  const docs = [...new Set(r.chunks.map((c) => c.doc))];
  return (
    <div className={styles.page}>
      <header className={styles.top}>
        <div className={styles.brand}><Logo /><b>Golden Hour Copilot</b></div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <Link className="btn" href="/dashboard">Open control room</Link>
          <ThemeToggle />
        </div>
      </header>
      <main className={styles.main}>
        <p className={styles.eyebrow}>Road Safety Hackathon 2027 · Theme 3: Emergency care that saves crash victims</p>
        <h1 className={styles.h1}>From crash to trauma care inside the golden hour.</h1>
        <p className={styles.lead}>
          A bystander app and a control-room dashboard that cut the time between a road crash and the right hospital:
          automatic crash alerts, first-aid steps cited from WHO guidelines, live camera CPR coaching, routing to a
          hospital that can actually treat the injury, and a MIST handover sent ahead of the ambulance.
        </p>
        <div className={styles.cards}>
          <Card href="/dashboard" icon="activity" title="Control room dashboard"
            text="Live incidents, golden-hour board, trauma capacity and fleet, for 108 dispatch and hospitals." />
          <Card href="/coach" icon="camera" title="Camera CPR coach"
            text="On-device pose tracking measures compression rate and arm position and corrects the rescuer aloud." />
          <Card href="http://localhost:8081" icon="heart" title="Bystander app (Expo)"
            text="SOS, crash detection, cited first aid, hospital routing and handover. Runs on web, Android and iOS." external />
        </div>
        <section className={`card ${styles.status}`}>
          <div className="card-h"><Icon name="file" /><h2>Knowledge base</h2></div>
          <div className={styles.statusBody}>
            <div><span className="muted">Indexed passages</span><b className="num">{r.chunks.length}</b></div>
            <div><span className="muted">Sources</span><b>{docs.join(", ") || "None. Run npm run ingest"}</b></div>
            <div><span className="muted">Answer mode</span><b>{llmAvailable() ? "LLM, grounded and cited" : "Extractive, verbatim and cited"}</b></div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

function Card({ href, icon, title, text, external }: { href: string; icon: string; title: string; text: string; external?: boolean }) {
  return (
    <a className={`card ${styles.card}`} href={href} target={external ? "_blank" : undefined} rel="noreferrer">
      <div className={styles.cardIcon}><Icon name={icon} size={18} /></div>
      <h3>{title}{external && <Icon name="external" size={13} />}</h3>
      <p>{text}</p>
    </a>
  );
}
