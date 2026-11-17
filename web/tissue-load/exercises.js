/**
 * Exercise packs for amateur runners. education, not a physio plan.
 *
 * Curation rules (2026-11-17 audit):
 * - Prefer condition-specific PT education videos with demos (E3 Rehab, Physiotutors)
 * - Avoid random fitness “ITB routine” / synopsis-only links as the main demo
 * - Pain ≤3–4/10 during; should settle within ~24 h unless pack says otherwise
 * - Bone stress (BSI) = stop mode, no DIY loading playlist
 */

/** @typedef {{ name: string, dose: string, cue: string, youtube: string, channel: string, evidence?: string, kind?: "demo"|"program"|"edu" }} ExerciseItem */
/** @typedef {{ mode: "load"|"stop", goal: string, stopRule: string, basis: string, items: ExerciseItem[] }} ExercisePack */

/** @type {Record<string, ExercisePack>} */
export const EXERCISE_PACKS = {
  pfps: {
    mode: "load",
    goal: "Siła uda + biodra i tolerancja przysiadów / schodów. 2–3×/tyg. (exercise therapy jako first-line przy PFPS).",
    stopRule: "Ból >4/10 w ćwiczeniu albo wyraźnie gorszy następnego dnia: cofnij poziom lub idź do fizjo.",
    basis: "Konsensus PFPS: exercise therapy first-line. Główne wideo: E3 Rehab (edukacja + progresje z dawkami).",
    items: [
      {
        name: "Program: runner’s knee (przysiady, step-down, biodro)",
        dose: "obejrzyj → rób 2–3×/tyg. wg poziomów z filmu",
        cue: "Nie gonisz „VMO w izolacji”. Buduj quads + biodro; ból tolerowany, nie narastający.",
        youtube: "https://www.youtube.com/watch?v=K3HxB6rAeDo",
        channel: "E3 Rehab",
        evidence: "Crossley et al. consensus: exercise therapy; E3: progresje z sets/reps",
        kind: "program",
      },
      {
        name: "Kontrola biodra: hip hitch / side plank (glute med)",
        dose: "3×8–12 hitch L/P · side plank 3×20–40 s",
        cue: "Hip hitch na stopniu: stań prosto, opuszczaj i podciągaj wolne biodro mięśniem postawnej nogi.",
        youtube: "https://www.youtube.com/watch?v=3UMVcxxNWfE",
        channel: "Jenn Chew PT (meta-analiza glute med)",
        evidence: "Moore 2020: hip hitch wśród najwyższej aktywacji glute med",
        kind: "demo",
      },
    ],
  },

  patellar_t: {
    mode: "load",
    goal: "Stopniowe obciążanie ścięgna rzepki: izometria → heavy-slow. 3×/tyg. siłowo.",
    stopRule: "Lekki dyskomfort OK; ostry szarp / obrzęk / ból >5/10 utrzymujący się 24 h → stop i fizjo.",
    basis: "Tendinopathy framework (E3) + Spanish squat jako praktyczna izometria mid-range (Rio i nast.).",
    items: [
      {
        name: "Spanish squat: izometria startowa",
        dose: "5×45 s (przerwa ~2 min), 2–3×/dzień na start",
        cue: "Taśma poniżej kolan, goleń prawie pionowa. Siła ok. 70%, ból tolerowany.",
        youtube: "https://www.youtube.com/watch?v=9LfMJzN0Y4o",
        channel: "Michael Braccio",
        evidence: "izometria mid-range jako opcja early loading / kontroli bólu",
        kind: "demo",
      },
      {
        name: "Jak ładować ścięgna (zasady + progresja)",
        dose: "obejrzyj raz, potem heavy-slow 3×/tyg.",
        cue: "Po izometrii: wolne przysiady / leg press / split squat 3×6–8 (3 s w dół / 3 s w górę).",
        youtube: "https://www.youtube.com/watch?v=SNZMgnnLz1k",
        channel: "E3 Rehab",
        evidence: "progressive tendon loading / heavy-slow vs sam eccentric",
        kind: "edu",
      },
    ],
  },

  itbs: {
    mode: "load",
    goal: "Siła biodra + kontrola jednonóż; NIE stretch/wałek ITB jako główna terapia. Potem plyometria dopiero gdy schody bez bólu.",
    stopRule: "Ból boku kolana >4/10 albo narasta na drugi dzień: wróć do side plank lub bridge, odpuść hop’y.",
    basis: "Willy & Meira / Tom Goom stages; Friede 2020: fizjo ↑ sztywność ITB. E3 Rehab: mity + ćwiczenia.",
    items: [
      {
        name: "ITB: edukacja + ćwiczenia (bez stretchu jako cure)",
        dose: "obejrzyj → 3×/tyg. siła z filmu",
        cue: "Faza early: side-lying abduction / side plank / bridge. Stretch i foam rolling nie „wydłużą” ITB.",
        youtube: "https://www.youtube.com/watch?v=qJ1mrNXXjSo",
        channel: "E3 Rehab",
        evidence: "ITBS ≈ compression/load; glute + graded return > stretch",
        kind: "program",
      },
      {
        name: "Side plank (glute med + tułów)",
        dose: "3×20–40 s/stronę",
        cue: "Biodra wypchnięte, linia bark-biodro-kostka. Łatwiej: kolana na ziemi.",
        youtube: "https://www.youtube.com/watch?v=9kuthTttTUs",
        channel: "Physio REHAB · Tim Keeley",
        evidence: "side-bridge = wysoka aktywacja glute med (Reiman SR)",
        kind: "demo",
      },
      {
        name: "Hip hitch / pelvic drop",
        dose: "3×8–12/stronę",
        cue: "Na stopniu, kolano postawne proste (nie zablokowane). Ruch z biodra, nie z tułowia.",
        youtube: "https://www.youtube.com/watch?v=3UMVcxxNWfE",
        channel: "Jenn Chew PT",
        evidence: "hip hitch top-tier dla glute med (Moore 2020)",
        kind: "demo",
      },
    ],
  },

  gtps: {
    mode: "load",
    goal: "Siła odwodzicieli bez kompresji bolesnego boku. Unikaj leżenia na bolącym boku i „nogi na nogę”.",
    stopRule: "Ból nad krętarzem narasta w nocy lub przy leżeniu: odpuść i skonsultuj (różnicuj z BSI).",
    basis: "Gluteal tendinopathy (Grimaldi/Fearon). Główne wideo: E3 Rehab GTPS/gluteal tendinopathy.",
    items: [
      {
        name: "GTPS / gluteal tendinopathy: ćwiczenia",
        dose: "2–3×/tyg. wg progresji z filmu",
        cue: "Bridge → sit-to-stand → step-up → abductor holds. Unikaj pozycji ściskających krętarz.",
        youtube: "https://www.youtube.com/watch?v=e_Kk-XqPWZo",
        channel: "E3 Rehab",
        evidence: "edukacja + progresje pod gluteal tendinopathy / GTPS",
        kind: "program",
      },
      {
        name: "Side plank + hip hitch",
        dose: "side plank 3×20–40 s · hitch 3×8–12",
        cue: "Najpierw jakość miednicy, potem czas/obciążenie.",
        youtube: "https://www.youtube.com/watch?v=v7b1G483WrE",
        channel: "Physio REHAB · Tim Keeley (pelvic stability)",
        kind: "demo",
      },
    ],
  },

  achilles_t: {
    mode: "load",
    goal: "Ciężkie wolne wspięcia (flat → step). Mid-portion vs insertional: przy bólu na samym pięcie unikaj głębokiego „w dziurę”.",
    stopRule: "Ból >4/10 albo narasta przez 24 h: zmniejsz obciążenie. Nagły „strzał”: stop i diagnostyka.",
    basis: "E3 Rehab Achilles (progresje) + Alfredson jako klasyczny eccentric protocol (RCT lineage).",
    items: [
      {
        name: "Achilles: edukacja i progresje wspięć",
        dose: "codziennie lub co 2. dzień wg poziomu z filmu",
        cue: "Start: dwunożnie wolno → 1-nóżnie na płaskim → step. Insertional: nie schodź poniżej stopnia.",
        youtube: "https://www.youtube.com/watch?v=DnxahqgsAEw",
        channel: "E3 Rehab",
        evidence: "heavy-slow / progressive calf loading",
        kind: "program",
      },
      {
        name: "Protokół Alfredson (ekscentryki): jak wygląda",
        dose: "klasycznie 2×/dzień, 3×15 (~12 tyg.), tylko jeśli fizjo lub plan tak każe",
        cue: "Koncentrycznie 2 nogi, ekscentrycznie 1. Lekki dyskomfort OK; >4/10 lub 24 h gorzej = za ciężko.",
        youtube: "https://www.youtube.com/watch?v=fHHbn_Odk4E",
        channel: "Physiotutors",
        evidence: "Alfredson 1998 + późniejsze RCT",
        kind: "demo",
      },
    ],
  },

  plantar_f: {
    mode: "load",
    goal: "High-load heel raise (Rathleff) + stretch rozcięgna. Siłowo co drugi dzień.",
    stopRule: "Ból wyraźnie gorszy następnego dnia: lżejsze obciążenie. Obrzęk lub ból kości: fizjo (różnicuj BSI).",
    basis: "Rathleff 2015 high-load > sam stretch; JOSPT CPG 2023: stretch + resistance. E3 + Physiotutors demos.",
    items: [
      {
        name: "Plantar fasciitis: stretch i siła (Rathleff w praktyce)",
        dose: "obejrzyj → co 2. dzień high-load; stretch 3×/dzień",
        cue: "Palce na ręczniku/stopniu, 3 s w górę, 2 s hold, 3 s w dół. Potem plecak z książkami.",
        youtube: "https://www.youtube.com/watch?v=5D86b45yJzU",
        channel: "E3 Rehab",
        evidence: "Rathleff et al. 2015; E3: mity + wzmocnienie",
        kind: "program",
      },
      {
        name: "2 najlepsze: stretch vs high-load (krótko)",
        dose: "uzupełnienie techniki",
        cue: "Jeśli robisz tylko stretch, dodaj high-load. Samo „masowanie piłką” nie zastąpi obciążenia.",
        youtube: "https://www.youtube.com/watch?v=PVjSq5thUhE",
        channel: "E3 Rehab",
        kind: "demo",
      },
      {
        name: "Stretch rozcięgna (DiGiovanni)",
        dose: "10×10 s, 3×/dzień",
        cue: "Nogę na kolanie, ciągnij palce do goleni, aż poczujesz łuk lub piętę.",
        youtube: "https://www.youtube.com/watch?v=A6xAC0RGGaQ",
        channel: "Physiotutors",
        evidence: "DiGiovanni stretch vs sam Achilles",
        kind: "demo",
      },
    ],
  },

  mtss: {
    mode: "load",
    goal: "Siła łydki (soleus), biodra i kontrola stopy, równolegle z hamowaniem skoku kilometrów. Najpierw wyklucz BSI.",
    stopRule: "Punktowy ból kości, ból w nocy lub przy chodzeniu: STOP biegania i diagnostyka (to może być BSI).",
    basis: "E3 Rehab Shin Splints / MTSS: progresje + różnicowanie ze stress fracture.",
    items: [
      {
        name: "Shin splints / MTSS: ćwiczenia i rehab",
        dose: "2–3×/tyg. + redukcja skoku km",
        cue: "Heel raises, split squat, SL RDL, dorsiflexion work wg filmu. Km nie rosną, dopóki ból nie spada.",
        youtube: "https://www.youtube.com/watch?v=_OyNx5VMzzc",
        channel: "E3 Rehab",
        evidence: "MTSS management + exercise progressions; rule out BSI",
        kind: "program",
      },
      {
        name: "Stabilność miednicy dla biegacza",
        dose: "3×/tyg. jako uzupełnienie",
        cue: "Pelvic stability = mniej „zapadania” i lepsza absorbcja obciążenia na goleń.",
        youtube: "https://www.youtube.com/watch?v=v7b1G483WrE",
        channel: "Physio REHAB · Tim Keeley",
        kind: "demo",
      },
    ],
  },

  hamstring_t: {
    mode: "load",
    goal: "4 etapy PHT: izometria → izotonika → więcej zgięcia biodra → plyo. Unikaj agresywnego stretchu.",
    stopRule: "Ból przy siedzeniu mocno ↑ albo ból nocny: fizjo. Nie rozciągaj na siłę.",
    basis: "Proximal hamstring tendinopathy staged loading (E3 Rehab 4 stages).",
    items: [
      {
        name: "PHT: 4 etapy wzmacniania",
        dose: "wg etapu z filmu (start: 3–5×30–45 s izometrii)",
        cue: "Prone leg curl isometric / long-lever bridge. Stretch często pogarsza kompresję przyczepu.",
        youtube: "https://www.youtube.com/watch?v=uzbg4ZOWwoQ",
        channel: "E3 Rehab",
        evidence: "staged PHT rehab",
        kind: "program",
      },
    ],
  },

  iliopsoas_t: {
    mode: "load",
    goal: "Izometria zginacza z dala od wyprostu; ostrożnie z lunges w pełnym stretchu na start. Różnicuj z BSI szyjki.",
    stopRule: "Klik i ostry ból pachwiny albo podejrzenie labrum lub BSI szyjki: diagnostyka, nie sam zestaw.",
    basis: "Hip flexor overload u biegaczy (Tom Goom) + praktyczne izometrie (Rehab Science).",
    items: [
      {
        name: "3 ćwiczenia na psoas / hip flexor tendon pain",
        dose: "4–5×30–45 s izometrii dziennie na start",
        cue: "Siedząc lub leżąc: udo w górę przeciw dłoni, ból ≤3–4/10. Bez głębokiego wyprostu biodra.",
        youtube: "https://www.youtube.com/watch?v=Zmba5qx0d10",
        channel: "Rehab Science (Dr Tom Walters)",
        kind: "demo",
      },
      {
        name: "Ból zginaczy u biegaczy: mity i rehab",
        dose: "obejrzyj przed intensywnym stretchingiem",
        cue: "U amatorów „czysty” tendinopathy zginacza bywa rzadszy. Goom różnicuje m.in. z BSI szyjki.",
        youtube: "https://www.youtube.com/watch?v=6O9uNG2acX4",
        channel: "Clinical Edge · Tom Goom",
        kind: "edu",
      },
    ],
  },

  rectus_prox: {
    mode: "load",
    goal: "Relative rest od sprintów + kontrolowane ładowanie zginacza/prostu uda. Mniej RCT niż przy PFPS.",
    stopRule: "Ostre szarpnięcie lub osłabienie zgięcia biodra: diagnostyka.",
    basis: "Praktyka kliniczna proximal RF + te same zasady tendinopathy (E3) / hip flexor loading.",
    items: [
      {
        name: "Izometria biodra / uda (start)",
        dose: "4–5×30–45 s",
        cue: "Jak przy iliopsoas: kontrolowany opór, bez bólu >4/10. 7–14 dni bez strides/sprintów.",
        youtube: "https://www.youtube.com/watch?v=Zmba5qx0d10",
        channel: "Rehab Science",
        kind: "demo",
      },
      {
        name: "Zasady ładowania ścięgien",
        dose: "obejrzyj → wracaj do szybkości krótkimi odcinkami",
        cue: "Po wyciszeniu: heavy-slow i dopiero potem dynamika.",
        youtube: "https://www.youtube.com/watch?v=SNZMgnnLz1k",
        channel: "E3 Rehab",
        kind: "edu",
      },
    ],
  },

  tibial_bsi: {
    mode: "stop",
    goal: "To nie jest moment na playlistę z YouTube. Najpierw diagnostyka i plan powrotu od specjalisty.",
    stopRule: "Punktowy ból kości, ból w nocy lub przy chodzeniu = stop biegania do czasu oceny.",
    basis: "Bone stress injury (Warden/Davis). Ćwiczenia load dopiero w planie klinicznym. Film o MTSS pomaga zrozumieć różnicę. Nie zastępuje RTG, MRI ani wizyty.",
    items: [
      {
        name: "MTSS vs podejrzenie BSI: kontekst",
        dose: "obejrzyj i umów wizytę",
        cue: "Jeśli ból jest punktowy, nocny lub przy chodzeniu, nie ćwicz „pod goleń” z internetu.",
        youtube: "https://www.youtube.com/watch?v=_OyNx5VMzzc",
        channel: "E3 Rehab (shin / różnicowanie)",
        kind: "edu",
      },
    ],
  },

  metatarsal_bsi: {
    mode: "stop",
    goal: "Odciążenie stopy + diagnostyka. Żadnego high-load heel raise „na własną rękę”.",
    stopRule: "Narastający punktowy ból śródstopia: nie dokładaj kilometrów ani plyometrii.",
    basis: "Metatarsal SF u dystansowców: clinical pathway. Wideo PF jest tylko po to, by nie mylić z rozcięgnem.",
    items: [
      {
        name: "Kiedy to NIE jest zwykłe rozcięgno",
        dose: "edukacja → specjalista",
        cue: "Ból na grzbiecie stopy / kości przy obciążeniu ≠ klasyczna plantar fasciopathy. Nie kopiuj Rathleffa przy BSI.",
        youtube: "https://www.youtube.com/watch?v=5D86b45yJzU",
        channel: "E3 Rehab (plantar, do różnicowania)",
        kind: "edu",
      },
    ],
  },

  femoral_bsi: {
    mode: "stop",
    goal: "High-risk BSI (szyjka): pilna ocena medyczna. Zero eksperymentów z obciążeniem z apki.",
    stopRule: "Ból pachwiny lub biodra przy staniu na jednej nodze, zwłaszcza przy RED-S lub zaburzeniach cyklu: nie czekaj.",
    basis: "Tenforde high-risk vs low-risk BSI. Tom Goom: hip flexor pain ≠ zawsze zginacz.",
    items: [
      {
        name: "Ból biodra u biegacza: różnicowanie (w tym BSI szyjki)",
        dose: "obejrzyj i skonsultuj",
        cue: "To wideo edukacyjne, nie zestaw ćwiczeń do wykonania przy podejrzeniu femoral neck BSI.",
        youtube: "https://www.youtube.com/watch?v=6O9uNG2acX4",
        channel: "Clinical Edge · Tom Goom",
        kind: "edu",
      },
    ],
  },
};

export function exercisePackFor(injuryId) {
  if (!injuryId) return null;
  return EXERCISE_PACKS[injuryId] || null;
}
