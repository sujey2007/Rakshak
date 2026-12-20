<p align="center">
  <img src="docs/img/home.png" alt="Rakshak home page: the three tools (bystander app, 108 control room, CPR coach) and how first-aid answers are sourced" width="100%">
</p>

# Rakshak

*Rakshak (रक्षक, "protector") gets a road-crash victim from the crash site to the right hospital inside the golden hour.*

**Road Safety Hackathon 2027 · Theme 3: Emergency Care that Saves Crash Victims**
Developed by Team **Code Titans**: Sujey, Gokul S V, Raghunath Balaji, Balaji

▶ **[Demo video (1 min 55 s)](https://drive.google.com/file/d/1DnE0mgjo_F8mnixXooyMX2lvLHrundAY/view?usp=sharing)** · 📊 **[Pitch deck (PDF)](docs/Rakshak-Pitch-Deck.pdf)** · 📄 **[Idea description (PDF)](docs/Rakshak-Idea-Description.pdf)** · 🧊 **[3D architecture](https://sujey2007.github.io/Rakshak/architecture-3d.html)**

## Theme and problem

**Theme 3: Emergency Care that Saves Crash Victims.** 1,68,491 people were killed on India's roads in 2022, about 19 every hour; two-wheeler riders (44.5 %) and pedestrians (19.5 %) were the largest groups (MoRTH, *Road Accidents in India 2022*). After a crash, help is often called late (or never, when the rider is alone), the patient is taken to the nearest hospital rather than one that can treat the injury, and the bystander doesn't know what to do or is afraid to help.

## Solution overview

Rakshak helps three people in the golden hour:

- **The bystander** reports the crash in three taps and gets first-aid steps quoted from the WHO manual, with page numbers.
- **The 108 control room** sees every case on one 60-minute clock.
- **The patient** goes to the nearest hospital that can actually treat the injury, not just the nearest building.

**Users:** bystanders (mobile app) and the district 108 control room (web dashboard). **Deployed by:** a State Health Department / 108 operator, next to its existing dispatch.

**Jump to:** [How it works](#how-it-works) · [3D architecture](#interactive-3d-architecture) · [Step by step](#step-by-step) · [Screens](#screens) · [Setup and run](#setup-and-run) · [Data and components](#data-and-components) · [Results](#results-measured) · [Limitations](#known-limitations) · [Demo and pitch links](#demo-and-pitch-links) · [Team](#team)

---

## How it works

```mermaid
flowchart LR
    crash(["💥 Road crash"]) --> phone["📱 Bystander app<br/>SOS or automatic<br/>crash detection"]
    phone -->|"GPS + 3 answers"| server["🖥️ Server<br/>opens the case"]
    server --> amb["🚑 Free ambulance<br/>assigned"]
    server --> route["🏥 Trauma routing<br/>picks a hospital<br/>that can treat it"]
    server --> room["📺 108 control room<br/>60-minute board"]
    phone <-->|"cited first aid<br/>CPR coach"| server
    amb --> hosp(["✅ Trauma care<br/>inside the hour"])
    route --> hosp
    room -. "MIST handover<br/>sent ahead" .-> hosp

    classDef red fill:#d7261e,stroke:#d7261e,color:#fff
    classDef yellow fill:#ffc21a,stroke:#16140f,color:#16140f
    classDef green fill:#0d7a4c,stroke:#0d7a4c,color:#fff
    classDef blue fill:#1a56c4,stroke:#1a56c4,color:#fff
    class crash,phone red
    class server,route blue
    class room,amb yellow
    class hosp green
```

| Feature | What actually happens |
|---|---|
| 🆘 **SOS report** | Three yes/no questions set the severity. GPS is sent, an ambulance is assigned and a hospital is chosen. |
| 📳 **Automatic crash detection** | An impact of **≥ 4 g** starts a **15 s** "Are you okay?" countdown. No answer means help is called automatically. |
| 🩹 **First aid, cited** | 9 cards, every step a **word-for-word sentence from the WHO-ICRC manual with its page**. Works **offline**. Typed questions are matched on the server; legal or off-topic ones are declined. |
| 🏥 **Trauma-aware routing** | Drive time plus a 40-min penalty if the hospital lacks what the injury needs, with the reason in plain words. |
| ❤️ **CPR coach** | Camera pose tracking in the browser: compression rate, straight arms, a 110/min beat. Saved into the handover. |
| 📋 **MIST handover** | Mechanism, Injuries, Signs, Treatment, plus a 160-character SMS version. |
| 📵 **Zero-network mode** | No server? One tap to call 108 and a pre-filled SMS with GPS. First-aid cards keep working. |
| ⚖️ **Good Samaritan shield** | Your rights under **Sec. 134A, Motor Vehicles Act** in plain words, plus a record of the help you gave. |
| 📺 **Control room** | Live map, **Golden Hour Board**, MIST panel, trauma beds and ambulance fleet. |

---

## Interactive 3D architecture

<p align="center">
  <a href="https://sujey2007.github.io/Rakshak/architecture-3d.html">
    <img src="docs/img/architecture-3d.png" alt="3D model of the system: five tiers for the bystander app, server, on-device knowledge, 108 control room and hospitals, joined by lines with moving data packets" width="100%">
  </a>
</p>

**[▶ Open the interactive 3D model](https://sujey2007.github.io/Rakshak/architecture-3d.html)** (or open [`docs/architecture-3d.html`](docs/architecture-3d.html) locally, no install).

🟥 bystander app · 🟦 server · ⬜ on-device knowledge · 🟨 108 control room · 🟩 ambulance & hospitals. Yellow dots are data moving between parts.
Move it with the **on-screen joysticks**, mouse, touch, keyboard (W A S D, Q / E) or a **game controller**. Click any block for details, or press **▶ Play** to follow one crash in 9 steps.

<details>
<summary><b>Code map</b></summary>

```
apps/mobile   Expo SDK 58 + expo-router (TypeScript): Android, iOS and web from one codebase
apps/web      Next.js 15 (TypeScript)
              ├─ /dashboard        control room (Leaflet + OpenStreetMap)
              ├─ /coach            CPR coach (MediaPipe, on-device in the browser)
              └─ /api/*            ask · hospitals · incidents · status
              src/lib/rag.ts       BM25 + MiniLM embeddings (Transformers.js, on-device)
              src/lib/cards.ts     vetted WHO cards + "is this first aid?" check
              src/lib/routing.ts   capability-aware hospital ranking
              src/lib/cpr.ts       compression counter, posture checks
              src/lib/handover.ts  MIST note + 160-char SMS
docs          architecture-3d.html and README screenshots
```
</details>

No data leaves the deployment for AI. Embeddings and pose tracking run locally. An LLM is **optional** (`GEMINI_API_KEY` or `OLLAMA_MODEL`); without one, answers are quoted word for word from the manual.

---

## Step by step

### 1. A crash is reported

```mermaid
flowchart LR
    tap(["👆 Report a crash"]) --> q{"Not breathing, not awake,<br/>heavy bleeding<br/>or 'not sure'?"}
    q -->|yes| crit["🟥 Critical"]
    q -->|"no, all fine"| ser["🟨 Serious"]
    crit --> api["🖥️ Case opens<br/>GH-TN-xxxx"]
    ser --> api
    api --> amb["🚑 Ambulance<br/>assigned"]
    api --> hosp["🏥 Hospital<br/>+ reason"]
    api --> room["📺 Appears live in<br/>the control room"]

    classDef red fill:#d7261e,stroke:#d7261e,color:#fff
    classDef yellow fill:#ffc21a,stroke:#16140f,color:#16140f
    classDef green fill:#0d7a4c,stroke:#0d7a4c,color:#fff
    classDef blue fill:#1a56c4,stroke:#1a56c4,color:#fff
    class tap,crit red
    class q,ser,room,amb yellow
    class api blue
    class hosp green
```

### 2. The phone notices the crash by itself

```mermaid
flowchart LR
    on(["Detection on"]) --> watch["📳 Watching<br/>the accelerometer"]
    watch -->|"impact ≥ 4 g"| ask{"⏱️ Are you okay?<br/>15 s"}
    ask -->|"I'm OK"| watch
    ask -->|"no answer"| send["🆘 Send help"]
    send -->|online| case["🖥️ Case opens"]
    send -->|offline| sms["✉️ Call 108 /<br/>SMS with GPS"]

    classDef red fill:#d7261e,stroke:#d7261e,color:#fff
    classDef yellow fill:#ffc21a,stroke:#16140f,color:#16140f
    classDef green fill:#0d7a4c,stroke:#0d7a4c,color:#fff
    classDef blue fill:#1a56c4,stroke:#1a56c4,color:#fff
    class on,watch blue
    class ask yellow
    class send red
    class case,sms green
```

At most one alert per 30 s, so a bouncing phone doesn't fire twice. In a browser the app uses the phone's motion sensor; on a laptop with no sensor it says so, and *Simulate a crash* is there for demos.

### 3. First aid that never makes things up

```mermaid
flowchart LR
    q(["💬 Typed question"]) --> off{"Off-topic<br/>or legal?"}
    off -->|yes| no1["🚫 Declined<br/>legal → your rights"]
    off -->|no| card{"Matches one<br/>of 9 cards?"}
    card -->|yes| show["🩹 WHO card<br/>+ page numbers"]
    card -->|no| search["🔎 Search 598<br/>WHO passages"]
    search --> sure{"Confident<br/>match?"}
    sure -->|yes| quote["📖 Quoted sentences<br/>+ page numbers"]
    sure -->|no| no2["🚫 'Not in the WHO<br/>guidelines. Call 108.'"]

    classDef red fill:#d7261e,stroke:#d7261e,color:#fff
    classDef yellow fill:#ffc21a,stroke:#16140f,color:#16140f
    classDef green fill:#0d7a4c,stroke:#0d7a4c,color:#fff
    classDef blue fill:#1a56c4,stroke:#1a56c4,color:#fff
    class q,search blue
    class off,card,sure yellow
    class show,quote green
    class no1,no2 red
```

Thresholds (0.30 off-topic, 0.50 card, 0.37 passage) are in [`rag.ts`](apps/web/src/lib/rag.ts) and [`cards.ts`](apps/web/src/lib/cards.ts), tuned on the dev set only.

### 4. Nearest is not the same as best

```mermaid
flowchart LR
    gps(["📍 Crash GPS<br/>+ severity"]) --> h["For each<br/>hospital"]
    h --> need{"Has everything<br/>this injury needs?"}
    need -->|yes| s1["score =<br/>drive minutes"]
    need -->|no| s2["score = drive minutes<br/>+ 40 (2nd transfer)<br/>+ 3 per missing item"]
    s1 --> pick(["🏥 Lowest score wins<br/>+ reason"])
    s2 --> pick

    classDef red fill:#d7261e,stroke:#d7261e,color:#fff
    classDef yellow fill:#ffc21a,stroke:#16140f,color:#16140f
    classDef green fill:#0d7a4c,stroke:#0d7a4c,color:#fff
    classDef blue fill:#1a56c4,stroke:#1a56c4,color:#fff
    class gps red
    class h,s1 blue
    class need yellow
    class s2 red
    class pick green
```

**Critical** needs CT, trauma surgeon, blood bank and an ICU bed · **Serious** needs CT, orthopaedics and blood bank · **Minor**: nearest wins ([`routing.ts`](apps/web/src/lib/routing.ts)).

### 5. Everyone watches the same clock

```mermaid
flowchart LR
    d["⏱️ Detected"] --> a["🩹 Bystander aid"] --> m["🚑 Ambulance<br/>assigned"] --> t["🛣️ Transport"] --> c(["🏥 In trauma care"])

    classDef red fill:#d7261e,stroke:#d7261e,color:#fff
    classDef yellow fill:#ffc21a,stroke:#16140f,color:#16140f
    classDef green fill:#0d7a4c,stroke:#0d7a4c,color:#fff
    classDef blue fill:#1a56c4,stroke:#1a56c4,color:#fff
    class d red
    class a,m yellow
    class t blue
    class c green
```

```mermaid
gantt
    title Demo case GH-TN-0419 (sample data): in trauma care at 24 min
    dateFormat  mm
    axisFormat  %M min
    section Stages
    Detected            :done, 00, 1m
    Bystander aid       :done, 01, 2m
    Ambulance on the way:active, 03, 9m
    Transport           :active, 12, 12m
    In trauma care      :24, 4m
```

### 6. CPR coach and no-network fallback

```mermaid
flowchart LR
    cam(["📷 Camera,<br/>side-on"]) --> pose["MediaPipe pose<br/>on the device"]
    pose --> fb{"100–120 / min,<br/>arms straight?"}
    fb -->|yes| good["🟩 Good rate.<br/>Keep going."]
    fb -->|no| fix["🟨 Push faster /<br/>lock your elbows"]
    good --> save["📋 Saved into<br/>MIST handover"]

    send(["🆘 Send for help"]) --> net{"Server reachable<br/>in 8 s?"}
    net -->|yes| ok["🖥️ Case opens"]
    net -->|no| zero["📞 Call 108 · ✉️ SMS with GPS<br/>🩹 cards still work"]

    classDef red fill:#d7261e,stroke:#d7261e,color:#fff
    classDef yellow fill:#ffc21a,stroke:#16140f,color:#16140f
    classDef green fill:#0d7a4c,stroke:#0d7a4c,color:#fff
    classDef blue fill:#1a56c4,stroke:#1a56c4,color:#fff
    class cam,pose,ok blue
    class fb,net,fix yellow
    class good,save green
    class send,zero red
```

No video leaves the phone. Depth can't be measured from one camera, so the coach reminds the rescuer to push at least 5 cm.

---

## Screens

| 108 control room | Bystander app |
|---|---|
| <img src="docs/img/dashboard.png" alt="Control-room dashboard: case counts, live map, golden-hour timer, MIST handover, timeline and the Golden Hour Board"> | <img src="docs/img/mobile-home.png" alt="Bystander app home: red Report a crash button, automatic crash detection switch and offline first-aid cards" width="260"> |

| Report a crash | Crash alarm | CPR coach |
|---|---|---|
| <img src="docs/img/mobile-report.png" alt="Report screen: who is hurt, three yes/no questions and a Send for help button" width="240"> | <img src="docs/img/mobile-alarm.png" alt="Crash alarm: Impact detected 6.2 g, Are you okay? with a 15-second countdown and buttons to cancel or send help now" width="240"> | <img src="docs/img/coach.png" alt="CPR coach: camera area with instructions, compression rate gauge, counters and posture checks"> |

Light and dark themes in both apps. Red is kept for emergencies only.

---

## Setup and run

Node.js 20+ (tested on 22.20).

```bash
# 1. server + dashboard + CPR coach
cd apps/web
npm install          # also copies the MediaPipe runtime into public/mediapipe
npm run ingest       # rebuilds the WHO index (optional: data/index.json is included)
npm run dev          # http://localhost:3000  ->  /dashboard , /coach

# 2. bystander app (second terminal)
cd apps/mobile
npm install
npx expo start --web # http://localhost:8081   (or `npx expo start` + Expo Go on a phone)
```

On a phone, set `EXPO_PUBLIC_API_URL=http://<your-computer-ip>:3000` first.

The embedding model (`apps/web/models/`, 23 MB) is included in the submission ZIP, so the server runs offline. In a fresh git clone it is not committed and downloads once on first run.

---

## Data and components

Software only: it runs on any smartphone and one small server. No extra hardware.

| Item | What it is | Where |
|---|---|---|
| WHO-ICRC *Basic Emergency Care* (2018) | Source of every first-aid step, split into **598 passages** with page numbers | `apps/web/data/guidelines/`, index in `apps/web/data/index.json` |
| First-aid cards | 9 cards; each step is a verbatim sentence from the manual (unit-tested) | `apps/web/data/cards.json` |
| Hospitals and fleet | **Sample data** for a demo district (Chengalpattu, Tamil Nadu): 6 hospitals with CT, trauma surgeon, blood bank and ICU flags; a demo ambulance fleet | `apps/web/data/hospitals.json`, fleet in `apps/web/src/lib/incidents.ts` |
| all-MiniLM-L6-v2 (quantised ONNX) | Sentence embeddings for matching typed questions, run on the CPU | `apps/web/models/` |
| MediaPipe Pose (Tasks Vision) | Body-pose tracking for the CPR coach, runs in the browser | copied to `apps/web/public/mediapipe/` on install |
| Evaluation sets | Dev and held-out question sets with expected cards | `apps/web/eval/` |

**Rough running cost (our estimate):** about ₹3,000–5,000 a month for a district server; SMS about ₹0.20, only when there is no data; ₹0 for AI. A 3-month district pilot is about ₹1.5–2.5 lakh including hospital data entry and dispatcher training.

Checks: `npm test` (12 unit tests) · `npm run eval` · `npx tsc --noEmit && npx eslint src scripts` in `apps/web`; `npx tsc --noEmit && npx expo lint` in `apps/mobile`.

---

## Results, measured

From `npm run eval` (results in `apps/web/eval/results-*.json`).

| Set | Questions | Correct first aid | Off-topic declined | Notes |
|---|---|---|---|---|
| Dev | 20 + 10 | 100 % | 100 % | Tuned on, so optimistic. |
| Held-out 1, first version | 10 + 5 | 50 % | 60 % | Keyword search only. |
| **Held-out 2, final** | **12 + 7** | **67 % (8/12)** | **100 % (7/7)** | **Written after tuning froze. Our honest estimate.** |

```mermaid
xychart-beta
    title "Correct first-aid answers (%)"
    x-axis ["Dev (tuned on)", "Held-out 1 · first version", "Held-out 2 · final"]
    y-axis "%" 0 --> 100
    bar [100, 50, 67]
```

Median answer time is about 11 ms on a laptop CPU.

**Failures we found:** *"knee is gushing blood"* matched the food/drink card (dangerous, so the app always shows which card it matched and the tap-to-pick cards come first). *"can we pick him up and put him in an auto"* didn't reach the "don't move" card. *"skin is red from the hot silencer"* and *"cannot feel his legs"* were declined: safe, but unhelpful.

## Known limitations

- **Crash detection:** 4 g (WreckWatch, 2011) can be set off by a dropped phone, hence the countdown, and can miss slow crashes. Not validated on real crash data.
- **CPR coach:** needs the arms in view; night and rain lower pose accuracy. Not yet measured in the dark.
- **Rural roads:** the SMS fallback needs a GSM signal. Drive times use a rough 48 km/h and 1.35 road factor.
- **First aid:** the WHO manual is written for clinicians; burns get one sentence and there is no helmet-removal step (our note says so, marked *Not from WHO*).
- **Ambulance:** the first free ambulance is assigned, not the closest. Production would use live GPS.
- **Sample data:** hospitals, capabilities and fleet are a demo district (Chengalpattu, Tamil Nadu). Two demo cases are always shown. Cases are kept in memory.
- **Not a medical device.** It does not replace calling 108.

## Demo and pitch links

- ▶ **Demo video (1 min 55 s):** [Google Drive](https://drive.google.com/file/d/1DnE0mgjo_F8mnixXooyMX2lvLHrundAY/view?usp=sharing)
- 📦 **Codebase ZIP:** [Google Drive](https://drive.google.com/file/d/1iCmBPMIquGfVBqAAzsoKAhZ5DceeAloc/view?usp=sharing)
- 📊 **Pitch deck:** [docs/Rakshak-Pitch-Deck.pdf](docs/Rakshak-Pitch-Deck.pdf)
- 📄 **Idea description:** [docs/Rakshak-Idea-Description.pdf](docs/Rakshak-Idea-Description.pdf)
- 🧊 **Interactive 3D architecture:** [sujey2007.github.io/Rakshak/architecture-3d.html](https://sujey2007.github.io/Rakshak/architecture-3d.html)

## Team

**Team Code Titans**

| Member | Built |
|---|---|
| **H Sujey** (team lead) | Architecture, server and the AI first-aid search |
| **Gokul S V** | Bystander mobile app and crash detection |
| **Raghunath Balaji** | Control-room dashboard and hospital routing |
| **Balaji** | CPR coach, testing, demo video and pitch |

## Credits, data and licences

- **WHO-ICRC Basic Emergency Care** (WHO, 2018), [who.int](https://www.who.int/publications/i/item/basic-emergency-care-approach-to-the-acutely-ill-and-injured), CC BY-NC-SA 3.0 IGO. Used unchanged, with page citations.
- **Motor Vehicles Act 1988, Sec. 134A** and the **Good Samaritan Rules, 2020**, Government of India.
- **all-MiniLM-L6-v2** (Apache-2.0) via **Transformers.js** (Apache-2.0) · **MediaPipe Tasks Vision** (Apache-2.0).
- **OpenStreetMap** © OpenStreetMap contributors (ODbL) · **Leaflet** (BSD-2).
- **Barlow** typefaces (SIL OFL) on the 3D page · **unpdf**, **Next.js**, **React**, **Expo**, **vitest**, **tsx** (MIT).
- J. White et al., *WreckWatch: Automatic Traffic Accident Detection and Notification with Smartphones*, Mobile Networks and Applications, 2011.

Developed by Team Code Titans (Sujey, Gokul S V, Raghunath Balaji, Balaji) · © 2026 Code Titans. All rights reserved.
