<p align="center">
  <img src="docs/img/home.png" alt="Golden Hour Copilot home page: a scooter crash at sunset, a bystander calling 108, an ambulance heading to a trauma hospital, with the setting sun drawn as the golden-hour clock" width="100%">
</p>

# Golden Hour Copilot

**Road Safety Hackathon 2027 · Theme 3: Emergency Care that Saves Crash Victims**
Developed by Team **Code Titans**: Sujey, Gokul S V, Raghunath Balaji, Balaji

Most road crash deaths in India happen in the first hour, before the victim reaches a hospital that can treat them.
Golden Hour Copilot covers that first hour in three ways:

1. **The bystander** gets first-aid steps quoted from the WHO manual, with page numbers.
2. **The 108 control room** sees every case on one 60-minute clock.
3. **The patient** is routed to the closest hospital that can actually treat the injury, not just the closest building.

**Jump to:** [How it works](#how-it-works-in-one-picture) · [3D architecture](#interactive-3d-architecture) · [Step by step](#step-by-step) · [Screens](#what-it-looks-like) · [Run it](#run-it) · [Results](#results-measured) · [Limitations](#known-limitations-honest)

| | |
|---|---|
| **Road users protected** | Everyone injured in a road crash. Two-wheeler riders and pedestrians matter most: they are the largest share of road deaths in India and are often found by passers-by, not by an ambulance. |
| **Who uses it** | Bystanders (mobile app) and the district 108 ambulance control room (web dashboard). |
| **Who deploys it** | A State Health Department / 108 Emergency Response Services operator, as an add-on to its existing dispatch centre. The district hospital capability list is maintained by the District Health Officer. |

---

## How it works, in one picture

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

## What it does

| Feature | Where | What actually happens |
|---|---|---|
| **SOS report** | Mobile | Three yes/no questions (awake? breathing? heavy bleeding?) set the severity. Location is sent, a free ambulance is assigned and the destination hospital is chosen. |
| **Automatic crash detection** | Mobile | Accelerometer impact of **≥ 4 g** starts a **15 s** "Are you okay?" countdown with voice. If nobody cancels, help is requested. A *Simulate crash* button exists for demos and for devices without a sensor. |
| **First aid, cited** | Mobile + server | 9 vetted cards (bleeding, spine, unresponsive, food/drink, fracture, burns, cold, choking, impaled object). **Every step is a verbatim sentence from the WHO-ICRC *Basic Emergency Care* manual with its PDF page.** The cards work **offline**. Typed questions are matched by sentence embeddings that run locally on the server. Legal or off-topic questions are declined. |
| **Trauma-aware routing** | Server | Ranks hospitals by drive time plus a 40-min penalty when a needed capability is missing (CT, trauma surgeon, orthopaedics, blood bank, ICU bed). It explains the choice, e.g. *"PHC is closer (4 min) but lacks CT scan, trauma surgeon… so the patient would need a second transfer."* |
| **CPR coach** | Web (embedded in mobile) | MediaPipe pose tracking runs in the browser. It counts compressions, measures rate (target 100–120/min), checks straight arms and hands together, and plays a 110 bpm metronome and voice prompts. Results are written into the handover note. |
| **MIST handover** | Mobile + dashboard | Mechanism / Injuries / Signs / Treatment note, built from what was reported and done, plus a 160-character SMS version. |
| **Zero-network mode** | Mobile | If the server can't be reached, the app offers *Call 108* and a pre-filled SMS with GPS coordinates and a map link. First-aid cards keep working. |
| **Good Samaritan shield** | Mobile | Plain-language rights under **Sec. 134A, Motor Vehicles Act** and the **Good Samaritan Rules 2020**, plus a timestamped record of the help given. |
| **Control-room dashboard** | Web | Live map, a **Golden Hour Board** (every case on one 60-minute axis, with projected arrival), MIST panel, trauma bed capacity, ambulance fleet. Day and night themes. |

---

## Interactive 3D architecture

<p align="center">
  <a href="https://sujey2007.github.io/golden-hour_road-safety/architecture-3d.html">
    <img src="docs/img/architecture-3d.png" alt="3D model of the system: five stacked tiers for the bystander app, server, on-device knowledge, 108 control room and hospitals, joined by lines with moving data packets" width="100%">
  </a>
</p>

**[▶ Open the interactive 3D model](https://sujey2007.github.io/golden-hour_road-safety/architecture-3d.html)**. Or open [`docs/architecture-3d.html`](docs/architecture-3d.html) straight from a downloaded copy of the repo; it is a single file and needs no install.

The system is drawn as five tiers. Yellow dots travel along the connections to show data moving between parts.

| Tier | Colour | What lives there |
|---|---|---|
| Field · bystander app | 🟥 red | SOS, crash detection, first-aid cards, CPR coach, zero-network mode, Good Samaritan shield |
| Server · Next.js API | 🟦 blue | Incident store, ambulance assignment, first-aid answers, trauma routing, MIST handover |
| Knowledge & on-device AI | ⬜ pale, underneath the server | WHO manual index, MiniLM embeddings, BM25, the 9 cards, hospital capabilities, optional LLM |
| 108 control room | 🟨 yellow | Live map, Golden Hour Board, MIST panel, fleet and trauma beds |
| Ambulance & hospitals | 🟩 green | The 108 ambulance, the trauma-ready hospital it is sent to, and the closer PHC it is *not* sent to |

**Ways to move it:**

| Input | Orbit | Pan | Zoom | Story |
|---|---|---|---|---|
| On-screen joysticks | left stick | right stick | ＋ / － buttons | ◀ ▶ and **Play** |
| Mouse | drag | right-drag or Shift + drag | wheel | click a block for details |
| Touch | one finger | joystick | pinch | tap a block |
| Keyboard | W A S D or arrows | | Q / E | N / P, Space = auto-spin, R = reset |
| Game controller | left stick | right stick | triggers | A = next step |

Press **▶ Play** to follow one crash through 9 steps, from impact to hospital:

<p align="center"><img src="docs/img/architecture-3d-story.png" alt="Story step 4 of 9: routing picks the trauma-ready hospital and rejects the closer PHC" width="100%"></p>

> **To make the link work on GitHub:** open the repo's **Settings → Pages**, set *Source* to **Deploy from a branch**, then choose branch **main** and folder **/docs**. After about a minute the page is live at the link above.

### The same system, flat

```mermaid
flowchart TB
    subgraph FIELD["📱 Field · bystander app (Expo / React Native)"]
        direction LR
        crash["Crash detection<br/>≥ 4 g + 15 s countdown"]
        sos["SOS report<br/>3 yes/no questions"]
        cards["First-aid cards<br/>offline"]
        cpr["CPR coach<br/>MediaPipe pose"]
        offline["Zero-network<br/>108 call + SMS"]
    end
    subgraph SERVER["🖥️ Server · Next.js 15 API"]
        direction LR
        inc["Incident store<br/>/api/incidents"]
        disp["Ambulance assign"]
        rag["First-aid answers<br/>/api/ask"]
        routing["Trauma routing<br/>/api/hospitals"]
        mist["MIST handover"]
    end
    subgraph DATA["🧠 Knowledge & on-device AI"]
        direction LR
        who["WHO-ICRC manual<br/>598 passages"]
        emb["MiniLM embeddings"]
        bm25["BM25 index"]
        vetted["9 vetted cards"]
        hosps["Hospital capabilities"]
        llm["Optional LLM<br/>(off by default)"]
    end
    subgraph ROOM["📺 108 control room · /dashboard"]
        direction LR
        board["Golden Hour Board"]
        map["Live map"]
        panel["MIST panel"]
        fleet["Fleet & beds"]
    end
    subgraph CARE["🏥 Ambulance & hospitals"]
        direction LR
        amb["108 ambulance"]
        good["Trauma-ready hospital ✓"]
        phc["Nearest PHC ✗"]
    end

    crash --> sos --> inc
    cards --> rag
    cpr --> inc
    inc --> disp --> amb --> good
    inc --> routing --> good
    routing -. "would need a 2nd transfer" .-x phc
    routing --> hosps
    rag --> vetted & emb & bm25 & who
    rag -.-> llm
    inc --> mist --> panel
    inc --> board & map
    disp --> fleet
    offline -. "GSM call / SMS" .-> map
```

### Code map

```
apps/mobile   Expo SDK 58 + expo-router (TypeScript). Runs on Android, iOS and web from one codebase.
              Day/night theme saved on the device. First-aid cards bundled for offline use.
apps/web      Next.js 15 (TypeScript, App Router)
              ├─ /dashboard        control room (Leaflet + OpenStreetMap)
              ├─ /coach            CPR coach (MediaPipe Tasks Vision, runs on-device in the browser)
              └─ /api/*            ask · hospitals · incidents · incidents/[id] · status
              src/lib/rag.ts       hybrid retrieval: BM25 + all-MiniLM-L6-v2 embeddings (Transformers.js, on-device)
              src/lib/cards.ts     vetted WHO cards + "is this first aid?" detector
              src/lib/routing.ts   trauma-capability-aware hospital ranking
              src/lib/cpr.ts       compression counter, posture checks
              src/lib/handover.ts  MIST note + 160-char SMS
docs          architecture-3d.html (interactive model) and the screenshots in this README
```

No data leaves the deployment for AI. Embeddings and pose tracking run locally, and an LLM is **optional** (`GEMINI_API_KEY` or `OLLAMA_MODEL`). Without one, answers are quoted verbatim from the manual, so nothing is generated or invented.

---

## Step by step

### 1. A crash is reported

```mermaid
sequenceDiagram
    autonumber
    actor B as Bystander
    participant App as Mobile app
    participant API as Server
    participant Room as 108 control room
    B->>App: Tap "Report a crash"
    App->>B: Who is hurt? Awake? Breathing? Heavy bleeding?
    B->>App: Answers (unknown counts as worse)
    App->>API: POST /api/incidents (GPS, severity, road user)
    API->>API: Open case GH-TN-xxxx, stage "detected"
    API->>API: Assign a free ambulance
    API->>API: Rank hospitals by drive time + capability
    API-->>App: Ambulance, hospital + reason, 160-char SMS
    API-->>Room: Case appears on map and Golden Hour Board
    App->>B: First-aid cards and CPR coach for this case
```

How the three answers set the severity ([`report.tsx`](apps/mobile/src/app/report.tsx)):

```mermaid
flowchart LR
    q{"Not breathing normally,<br/>not awake, or<br/>heavy bleeding?"} -->|yes| crit["🟥 Critical"]
    q -->|no| all{"All three answered<br/>and all fine?"}
    all -->|yes| ser["🟨 Serious"]
    all -->|"any 'not sure'"| crit
```

### 2. The phone notices the crash by itself

```mermaid
stateDiagram-v2
    [*] --> Off
    Off --> Watching: user turns on crash detection
    Watching --> Countdown: impact ≥ 4 g
    Countdown --> Watching: "I'm OK, cancel"
    Countdown --> Sending: 15 s with no answer, or "Send help now"
    Sending --> CaseOpen: server reachable
    Sending --> ZeroNetwork: no data connection
    ZeroNetwork --> [*]: call 108 / SMS with GPS
    CaseOpen --> [*]
    note right of Watching
        One alert per 30 s at most,
        so a bouncing phone
        does not fire twice
    end note
```

<p align="center"><img src="docs/img/mobile-alarm.png" alt="Full-screen red alarm: Are you okay? with a 15-second countdown and buttons to cancel or send help now" width="320"></p>

### 3. First aid that never makes things up

Every answer is either a vetted card or sentences copied from the WHO manual. If neither fits, the app says so.

```mermaid
flowchart TD
    q["Typed question<br/>e.g. 'he is bleeding a lot from the leg'"] --> emb["Embed with MiniLM<br/>(on the server, no cloud)"]
    emb --> off{"Closer to an<br/>off-topic or legal<br/>example? (≥ 0.30)"}
    off -->|yes| refuse["🚫 Declined politely<br/>legal → Good Samaritan screen"]
    off -->|no| card{"Matches one of<br/>the 9 cards?<br/>(cosine ≥ 0.50)"}
    card -->|yes| showcard["🟩 Show that card<br/>verbatim WHO steps + pages"]
    card -->|no| search["Hybrid search<br/>BM25 + embeddings<br/>over 598 passages"]
    search --> conf{"Best passage<br/>cosine ≥ 0.37?"}
    conf -->|no| refuse2["🚫 'I can't find this in the WHO<br/>guidelines, so I won't guess.<br/>Call 108.'"]
    conf -->|yes| llm{"LLM configured?"}
    llm -->|no, default| extract["Pick the most relevant<br/>sentences, quoted exactly"]
    llm -->|yes| ground["LLM rephrases, every step<br/>must cite a passage,<br/>otherwise fall back"]
    extract --> out["✅ Steps + WHO page numbers"]
    ground --> out
```

Thresholds come from [`rag.ts`](apps/web/src/lib/rag.ts) and [`cards.ts`](apps/web/src/lib/cards.ts) and were tuned on the dev set only.

### 4. Nearest is not the same as best

```mermaid
flowchart LR
    gps["Crash GPS +<br/>severity"] --> each["For each hospital"]
    each --> drive["Drive minutes ≈<br/>straight line × 1.35<br/>÷ 48 km/h"]
    each --> need{"Has everything<br/>this injury needs?"}
    need -->|yes| s1["score = drive minutes"]
    need -->|"no"| s2["score = drive minutes<br/>+ 40 (second transfer)<br/>+ 3 per missing item"]
    s1 --> pick["Lowest score wins<br/>+ plain-language reason"]
    s2 --> pick
```

| Severity | Needs ([`routing.ts`](apps/web/src/lib/routing.ts)) |
|---|---|
| Critical | CT scan, trauma surgeon, blood bank, free ICU bed |
| Serious | CT scan, orthopaedic surgeon, blood bank |
| Minor | nothing special: the closest hospital wins |

### 5. Everyone watches the same clock

Each case records when it reached each stage, so the control room can see which patient is running out of time.

```mermaid
flowchart LR
    d["⏱️ Detected<br/><sub>SOS or auto alert</sub>"] --> a["🩹 Bystander aid<br/><sub>first answer shown</sub>"]
    a --> m["🚑 Ambulance assigned<br/><sub>when the case opens</sub>"]
    m --> t["🛣️ Transport<br/><sub>dispatcher marks loaded</sub>"]
    t --> c["🏥 In trauma care<br/><sub>dispatcher marks arrived</sub>"]
    classDef s fill:#fff3cc,stroke:#ffc21a,color:#16140f
    classDef e fill:#0d7a4c,stroke:#0d7a4c,color:#fff
    class d,a,m,t s
    class c e
```

One of the built-in demo cases (sample data), drawn the way the Golden Hour Board shows it:

```mermaid
gantt
    title Demo case GH-TN-0419 · car and truck side impact
    dateFormat  mm
    axisFormat  %M min
    section Stages
    Detected            :done, 00, 1m
    Bystander aid       :done, 01, 2m
    Ambulance on the way:active, 03, 9m
    Transport           :active, 12, 12m
    In trauma care      :24, 4m
```

The patient reached trauma care at 24 minutes, well inside the hour.

### 6. CPR coach

```mermaid
flowchart LR
    cam["📷 Phone camera<br/>side-on, 1–2 m away"] --> pose["MediaPipe pose<br/>in the browser"]
    pose --> wrist["Wrists move<br/>down and up"] --> count["Count compressions<br/>rate per minute"]
    pose --> arms["Elbow angle > 150°?<br/>Hands together?"]
    count --> fb{"100–120 / min<br/>and good form?"}
    arms --> fb
    fb -->|yes| good["🟩 'Good rate. Keep going.'"]
    fb -->|no| fix["🟨 'Push faster. Follow the beat.'<br/>'Lock your elbows.'"]
    count --> save["Saved into the<br/>MIST handover"]
```

No video leaves the phone. Depth cannot be measured from one camera, so the coach reminds the rescuer to push at least 5 cm.

### 7. When there is no network at all

```mermaid
flowchart TD
    send["Send for help"] --> net{"Server<br/>reachable<br/>within 8 s?"}
    net -->|yes| ok["Case opens normally"]
    net -->|no| zero["Zero-network screen"]
    zero --> call["📞 One tap: call 108"]
    zero --> sms["✉️ Pre-filled SMS<br/>GPS + map link + what happened"]
    zero --> cards["🩹 First-aid cards<br/>still work offline"]
```

---

## What it looks like

| Control room (night) | Bystander app (day) |
|---|---|
| <img src="docs/img/dashboard.png" alt="Control-room dashboard at night: status strip, live map, a large golden-hour timer with a 60-tick ruler, MIST handover and timeline"> | <img src="docs/img/mobile-home.png" alt="Bystander app home: red Report a crash button with hazard stripes, crash detection switch, first-aid cards edged in red or yellow" width="300"> |

| Report a crash (night) | CPR coach (day) |
|---|---|
| <img src="docs/img/mobile-report.png" alt="Report screen: who is hurt, three yes/no questions and a Send for help button" width="300"> | <img src="docs/img/coach.png" alt="CPR coach: camera area with instructions, compression rate gauge, counters and posture checks"> |

The look comes from Indian road signage and 108 ambulance livery: signal red for emergencies, road-sign yellow for the golden-hour clock, highway green for "in care". The typeface is Barlow, which is drawn after road-sign lettering. The day theme is white concrete and the night theme is the same signs on asphalt.

---

## Run it

Requirements: Node.js 20+ (tested on 22.20).

```mermaid
flowchart LR
    a["cd apps/web<br/>npm install"] --> b["npm run ingest<br/><sub>builds the WHO index,<br/>first run downloads 23 MB model</sub>"] --> c["npm run dev<br/><sub>localhost:3000</sub>"]
    d["cd apps/mobile<br/>npm install"] --> e["npx expo start --web<br/><sub>localhost:8081</sub>"]
    c -. "the app talks to" .-> e
```

```bash
# 1. server + dashboard + CPR coach
cd apps/web
npm install          # also copies the MediaPipe runtime into public/mediapipe
npm run ingest       # builds data/index.json from the WHO PDF (first run downloads a 23 MB embedding model)
npm run dev          # http://localhost:3000  ->  /dashboard , /coach

# 2. bystander app (second terminal)
cd apps/mobile
npm install
npx expo start --web             # web view at http://localhost:8081
npx expo start                   # native: scan the QR code with Expo Go
```

On a phone, set `EXPO_PUBLIC_API_URL=http://<your-computer-ip>:3000` before `npx expo start`.

Checks:

```bash
cd apps/web
npm test                    # 12 unit tests (cards are verbatim on cited pages, routing, CPR counter, MIST/SMS, safe incident updates)
npm run eval                # first-aid answer evaluation (dev set)
npm run eval -- heldout2    # fresh held-out set
npx tsc --noEmit && npx eslint src scripts
cd ../mobile && npx tsc --noEmit && npx expo lint
```

---

## Results, measured

All numbers come from `npm run eval` and are reproducible. Results are written to `apps/web/eval/results-*.json`.

| Set | Questions | Correct first-aid answer | Off-topic correctly declined | Notes |
|---|---|---|---|---|
| Dev (`questions.json`) | 20 + 10 off-topic | 100 % | 100 % | Used for tuning, so this is optimistic. |
| Held-out 1 (`heldout.json`), keyword-only baseline | 10 + 5 | 50 % | 60 % | Our first version, before semantic search and cards. |
| **Held-out 2 (`heldout2.json`), final system** | **12 + 7** | **67 % (8/12)** | **100 % (7/7)** | **Written after tuning was frozen, never used to adjust anything. This is our honest estimate.** |

```mermaid
xychart-beta
    title "Correct first-aid answers (%)"
    x-axis ["Dev set (tuned on)", "Held-out 1 · first version", "Held-out 2 · final system"]
    y-axis "%" 0 --> 100
    bar [100, 50, 67]
```

Median answer latency is about 11 ms on a laptop CPU after the model loads.

**Failures we found (held-out 2):**
- *"knee is gushing blood"* matched the **food/drink** card instead of bleeding. This is a dangerous mismatch. Because of it, the app shows which card it matched and the tap-to-pick cards are the primary interface.
- *"can we pick him up and put him in an auto"* produced manual text about a car crash, not the "don't move" card.
- *"skin is red from the hot silencer"* and *"cannot feel his legs"* were refused, which is safe but unhelpful.

Held-out 1 was later re-run after changes (80 % / 60 %), but we had seen its questions, so we don't report that as a result.

## Known limitations (honest)

- **Night:** the CPR coach needs the rescuer's arms visible to the camera. In low light MediaPipe pose confidence drops and counting becomes unreliable. The app falls back to the metronome and voice prompts. Not yet measured in the dark.
- **Rain:** water on the lens degrades pose tracking. Wet roads don't affect crash detection, but riders in rain gear weren't tested.
- **Rural roads:** GPS works without data, but the SMS fallback depends on a GSM signal. Hospital capability data must be kept current by the district. The 48 km/h average speed and 1.35 road factor are rough assumptions; real drive times on rural roads may be longer.
- **Crash detection:** the 4 g threshold (WreckWatch, White et al., 2011) can be triggered by a dropped phone (hence the cancel countdown) and can miss low-speed crashes. It has **not** been validated on real crash data.
- **First aid:** the WHO BEC manual is written for clinicians. Bystander coverage for burns is one sentence, and it has no helmet-removal guidance (our note says so and is marked *Not from WHO*). Typed-question accuracy is 67 % on unseen questions.
- **Ambulance assignment:** the server takes the first free ambulance in the fleet list, not the closest one. Production would use the ambulances' live GPS.
- **Sample data:** the six hospitals, their capabilities and the ambulance fleet are **sample data** for a demo district (Chengalpattu, Tamil Nadu). The dashboard always includes two demo cases, labelled *Includes 2 demo cases*. Incidents are kept in memory and are lost on restart; production would use a database.
- **Not a medical device.** The app does not replace calling 108.

## Credits, data and licences

- **WHO-ICRC Basic Emergency Care: approach to the acutely ill and injured** (WHO, 2018), PDF from [who.int](https://www.who.int/publications/i/item/basic-emergency-care-approach-to-the-acutely-ill-and-injured), licence CC BY-NC-SA 3.0 IGO. Used unchanged, with page citations.
- **Motor Vehicles Act 1988, Sec. 134A** and the **Motor Vehicles (Rights of Good Samaritan) Rules, 2020**, Government of India. Summarised in plain language.
- **all-MiniLM-L6-v2** sentence embedding model (Apache-2.0), via **Transformers.js** (`@huggingface/transformers`, Apache-2.0).
- **MediaPipe Tasks Vision**, Pose Landmarker Lite (Apache-2.0), Google.
- **OpenStreetMap** map tiles and data © OpenStreetMap contributors (ODbL). Map library **Leaflet** (BSD-2).
- **Barlow** and **Barlow Condensed** typefaces by Jeremy Tribby (SIL Open Font License), via Google Fonts and `@expo-google-fonts`.
- **unpdf** (MIT), **Next.js** (MIT), **React** (MIT), **Expo / React Native** (MIT), **vitest** (MIT), **tsx** (MIT).
- Crash threshold: J. White, C. Thompson, H. Turner, B. Dougherty, D. C. Schmidt, *WreckWatch: Automatic Traffic Accident Detection and Notification with Smartphones*, Mobile Networks and Applications, 2011.

Developed by Team Code Titans (Sujey, Gokul S V, Raghunath Balaji, Balaji) · © 2026 Code Titans. All rights reserved.
