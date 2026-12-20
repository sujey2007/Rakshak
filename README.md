# Golden Hour Copilot

**Road Safety Hackathon 2027 · Theme 3: Emergency Care that Saves Crash Victims**
Developed by Team **Code Titans**: Sujey, Gokul S V, Raghunath Balaji, Balaji

Most road crash deaths in India happen in the first hour, before the victim reaches a hospital that can treat them.
Golden Hour Copilot covers that first hour in three ways:
1. A bystander gets cited first-aid steps.
2. The ambulance control room sees every case on one golden-hour clock.
3. The patient is routed to the nearest hospital that can actually treat the injury, not just the nearest building.

| | |
|---|---|
| **Road users protected** | Everyone injured in a road crash. Two-wheeler riders and pedestrians matter most: they are the largest share of road deaths in India and are often found by passers-by, not by an ambulance. |
| **Who uses it** | Bystanders (mobile app) and the district 108 ambulance control room (web dashboard). |
| **Who deploys it** | A State Health Department / 108 Emergency Response Services operator, as an add-on to its existing dispatch centre. The district hospital capability list is maintained by the District Health Officer. |

## What it does

| Feature | Where | What actually happens |
|---|---|---|
| **SOS report** | Mobile | Three yes/no questions (awake? breathing? heavy bleeding?) set the severity. Location is sent, the nearest free ambulance is assigned and the destination hospital is chosen. |
| **Automatic crash detection** | Mobile | Accelerometer impact of **≥ 4 g** starts a **15 s** "Are you okay?" countdown with voice. If nobody cancels, help is requested. A *Simulate crash* button exists for demos and for devices without a sensor. |
| **First aid, cited** | Mobile + server | 9 vetted cards (bleeding, spine, unresponsive, food/drink, fracture, burns, cold, choking, impaled object). **Every step is a verbatim sentence from the WHO-ICRC *Basic Emergency Care* manual with its PDF page.** The cards work **offline**. Typed questions are matched on-device by sentence embeddings. Legal or off-topic questions are declined. |
| **Trauma-aware routing** | Server | Ranks hospitals by drive time plus a 40-min penalty when a needed capability is missing (CT, trauma surgeon, orthopaedics, blood bank, ICU bed). It explains the choice, e.g. *"PHC is closer (4 min) but lacks CT scan, trauma surgeon… so the patient would need a second transfer."* |
| **CPR coach** | Web (embedded in mobile) | MediaPipe pose tracking runs in the browser. It counts compressions, measures rate (target 100–120/min), checks straight arms and hands together, and plays a 110 bpm metronome and voice prompts. Results are written into the handover note. |
| **MIST handover** | Mobile + dashboard | Mechanism / Injuries / Signs / Treatment note, built from what was reported and done, plus a 160-character SMS version. |
| **Zero-network mode** | Mobile | If the server can't be reached, the app offers *Call 108* and a pre-filled SMS with GPS coordinates and a map link. First-aid cards keep working. |
| **Good Samaritan shield** | Mobile | Plain-language rights under **Sec. 134A, Motor Vehicles Act** and the **Good Samaritan Rules 2020**, plus a timestamped record of the help given. |
| **Control-room dashboard** | Web | Live map, a **Golden Hour Board** (every case on one 60-minute axis, with projected arrival), MIST panel, trauma bed capacity, ambulance fleet. Light/dark theme. |

## Architecture

```
apps/mobile   Expo SDK 58 + expo-router (TypeScript). Runs on Android, iOS and web from one codebase.
              Light/dark theme toggle saved on the device. First-aid cards bundled for offline use.
apps/web      Next.js 15 (TypeScript, App Router)
              ├─ /dashboard        control room (Leaflet + OpenStreetMap)
              ├─ /coach            CPR coach (MediaPipe Tasks Vision, runs on-device in the browser)
              └─ /api/*            ask · hospitals · incidents · incidents/[id] · status
              src/lib/rag.ts       hybrid retrieval: BM25 + all-MiniLM-L6-v2 embeddings (Transformers.js, on-device)
              src/lib/cards.ts     vetted WHO cards + "is this first aid?" detector
              src/lib/routing.ts   trauma-capability-aware hospital ranking
              src/lib/cpr.ts       compression counter, posture checks
              src/lib/handover.ts  MIST note + 160-char SMS
```

No data leaves the deployment for AI. Embeddings and pose tracking run locally, and an LLM is **optional** (`GEMINI_API_KEY` or `OLLAMA_MODEL`). Without one, answers are quoted verbatim from the manual, so nothing is generated or invented.

## Run it

Requirements: Node.js 20+ (tested on 22.20).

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

## Results, measured

All numbers come from `npm run eval` and are reproducible. Results are written to `apps/web/eval/results-*.json`.

| Set | Questions | Correct first-aid answer | Off-topic correctly declined | Notes |
|---|---|---|---|---|
| Dev (`questions.json`) | 20 + 10 off-topic | 100 % | 100 % | Used for tuning, so this is optimistic. |
| Held-out 1 (`heldout.json`), keyword-only baseline | 10 + 5 | 50 % | 60 % | Our first version, before semantic search and cards. |
| **Held-out 2 (`heldout2.json`), final system** | **12 + 7** | **67 % (8/12)** | **100 % (7/7)** | **Written after tuning was frozen, never used to adjust anything. This is our honest estimate.** |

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
- **Sample data:** the six hospitals, their capabilities and the ambulance fleet are **sample data** for a demo district (Chengalpattu, Tamil Nadu). The dashboard always includes two demo cases, labelled *Demo cases included*. Incidents are kept in memory and are lost on restart; production would use a database.
- **Not a medical device.** The app does not replace calling 108.

## Credits, data and licences

- **WHO-ICRC Basic Emergency Care: approach to the acutely ill and injured** (WHO, 2018), PDF from [who.int](https://www.who.int/publications/i/item/basic-emergency-care-approach-to-the-acutely-ill-and-injured), licence CC BY-NC-SA 3.0 IGO. Used unchanged, with page citations.
- **Motor Vehicles Act 1988, Sec. 134A** and the **Motor Vehicles (Rights of Good Samaritan) Rules, 2020**, Government of India. Summarised in plain language.
- **all-MiniLM-L6-v2** sentence embedding model (Apache-2.0), via **Transformers.js** (`@huggingface/transformers`, Apache-2.0).
- **MediaPipe Tasks Vision**, Pose Landmarker Lite (Apache-2.0), Google.
- **OpenStreetMap** map tiles and data © OpenStreetMap contributors (ODbL). Map library **Leaflet** (BSD-2).
- **unpdf** (MIT), **Next.js** (MIT), **React** (MIT), **Expo / React Native** (MIT), **vitest** (MIT), **tsx** (MIT).
- Crash threshold: J. White, C. Thompson, H. Turner, B. Dougherty, D. C. Schmidt, *WreckWatch: Automatic Traffic Accident Detection and Notification with Smartphones*, Mobile Networks and Applications, 2011.

Developed by Team Code Titans (Sujey, Gokul S V, Raghunath Balaji, Balaji) · © 2026 Code Titans. All rights reserved.
