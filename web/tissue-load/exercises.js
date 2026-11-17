/**
 * Exercise packs for amateur runners — education, not a physio plan.
 * Videos prefer Physiotutors / RunningPhysio / reputable PT demos.
 * Pain rule default: keep ≤3–4/10 during; should settle within ~24 h.
 */

/** @typedef {{ name: string, dose: string, cue: string, youtube: string, channel: string, evidence?: string }} ExerciseItem */
/** @typedef {{ mode: "load"|"stop", goal: string, stopRule: string, basis: string, items: ExerciseItem[] }} ExercisePack */

/** @type {Record<string, ExercisePack>} */
export const EXERCISE_PACKS = {
  pfps: {
    mode: "load",
    goal: "Siła uda + pośladków i kontrola kolana, 3×/tyg. (konsensus: exercise therapy first-line przy PFPS).",
    stopRule: "Ból >4/10 w ćwiczeniu albo wyraźnie gorszy następnego dnia — cofnij obciążenie / idź do fizjo.",
    basis: "Exercise therapy = first-line (konsensus PFPS); przykładowy program 6 tyg. z przysiadami, bridge, kontrolą biodra.",
    items: [
      {
        name: "Przysiad (szerzej / tułów do przodu jeśli boli)",
        dose: "3×10–15",
        cue: "Kolana nad stopami, bez zapadania do środka. Przy bólu: stopy szerzej, tułów bardziej do przodu.",
        youtube: "https://www.youtube.com/watch?v=seM8DvIjmDI",
        channel: "Physiotutors",
        evidence: "program oparty na exercise therapy przy PFPS",
      },
      {
        name: "Glute bridge (potem 1-nóżnie)",
        dose: "3×10–12",
        cue: "Wypchnij biodra, 1–2 s na górze, bez przeprostu lędźwi. Progresja: taśma nad kolanami → 1 noga.",
        youtube: "https://www.youtube.com/watch?v=-bckRS7XYO4",
        channel: "Physio / ITB bridge progression",
        evidence: "aktywacja pośladków + kontrola miednicy",
      },
      {
        name: "Side steps / spacer z taśmą (kontrola biodra)",
        dose: "2–3×8–12/stronę",
        cue: "Lekki ugięć kolan, napięcie taśmy, nie przechylaj tułowia. Cel: mniej „zapadania” biodra.",
        youtube: "https://www.youtube.com/watch?v=nwm2EYPupro",
        channel: "ITB strength routine",
        evidence: "kontrola addukcji biodra przy bólach kolana",
      },
    ],
  },

  patellar_t: {
    mode: "load",
    goal: "Stopniowe obciążanie ścięgna rzepki (izometria → ciężkie wolne / decline). 3×/tyg. siłowo.",
    stopRule: "Lekki dyskomfort OK; ostry szarp / obrzęk → stop i fizjo.",
    basis: "Spanish squat / izometria (Rio i nast.); heavy-slow / decline jako klasyczne ścieżki przy tendinopatii.",
    items: [
      {
        name: "Spanish squat (izometria z taśmą)",
        dose: "5×45 s (przerwa ~2 min)",
        cue: "Taśma poniżej kolan, goleń prawie pionowa, siad jak przy wall-sit. Start łagodnie.",
        youtube: "https://www.youtube.com/watch?v=9LfMJzN0Y4o",
        channel: "Physiotutors",
        evidence: "izometria jako opcja startu / kontroli bólu",
      },
      {
        name: "Przysiad / heavy-slow na udzie",
        dose: "3×6–8 wolno (3 s w dół / 3 s w górę), 3×/tyg.",
        cue: "Ciężko, ale kontrolowanie. Nie gonisz powtórzeń — budujesz tolerancję ścięgna.",
        youtube: "https://www.youtube.com/watch?v=9LfMJzN0Y4o",
        channel: "Physiotutors (kontekst HSR)",
        evidence: "heavy-slow resistance często skuteczniejsze długoterminowo",
      },
    ],
  },

  itbs: {
    mode: "load",
    goal: "Siła pośladka / boku biodra + kontrola jednonóż — nie „rozciąganie ITB na wałku” jako główna terapia.",
    stopRule: "Ból boku kolana >4/10 albo narasta na drugi dzień — odpuść plyometrie i wróć do bridge/side plank.",
    basis: "ITB działa jak sprężyna; rehabilitacja = siła i plyometria, nie tylko stretch (m.in. podejście Physiotutors / Friede).",
    items: [
      {
        name: "Glute bridge progression",
        dose: "3×10",
        cue: "Dwunożnie → taśma → 1 noga. Miednica równo, bez skrętu.",
        youtube: "https://www.youtube.com/watch?v=-bckRS7XYO4",
        channel: "ITB glute progression",
      },
      {
        name: "Prosta rutyna siłowa pod ITB",
        dose: "2–3×/tyg. cały zestaw",
        cue: "Bridge + side steps + split squat / RDL + Copenhagen/side plank — buduj stopniowo.",
        youtube: "https://www.youtube.com/watch?v=nwm2EYPupro",
        channel: "ITB strength routine",
      },
      {
        name: "ITB: mity + sensowne ćwiczenia",
        dose: "obejrzyj raz, potem rób siłę 2–3×/tyg.",
        cue: "Nie „wydłużaj ITB” agresywnie. Cel: kontrola biodra i kolana.",
        youtube: "https://www.youtube.com/watch?v=qJ1mrNXXjSo",
        channel: "PT education (ITB myth-busting)",
      },
    ],
  },

  gtps: {
    mode: "load",
    goal: "Siła odwodzicieli (glute med) bez kompresji bolesnego boku — unikaj leżenia na bolącym boku.",
    stopRule: "Ból nad krętarzem narasta w nocy / przy leżeniu — odpuść i skonsultuj (różnicuj z BSI).",
    basis: "Gluteal tendinopathy: wzmacnianie odwodzicieli, unikanie addukcji/kompresji (Grimaldi/Fearon).",
    items: [
      {
        name: "Side plank / side-bridge (glute med)",
        dose: "3×20–40 s/stronę",
        cue: "Biodra wypchnięte do przodu, nie zapadaj. Łatwiej: kolana na ziemi.",
        youtube: "https://www.youtube.com/watch?v=nwm2EYPupro",
        channel: "ITB/hip routine (Copenhagen / side plank)",
        evidence: "wysoka aktywacja glute med",
      },
      {
        name: "Glute bridge + taśma (kolana na zewnątrz)",
        dose: "3×10–12",
        cue: "Pchaj kolana delikatnie na zewnątrz przez cały ruch.",
        youtube: "https://www.youtube.com/watch?v=-bckRS7XYO4",
        channel: "Bridge progression",
      },
      {
        name: "Single-leg RDL (lekko)",
        dose: "3×6–8/stronę",
        cue: "Zawias w biodrze, miednica równo. Zacznij bez obciążenia.",
        youtube: "https://www.youtube.com/watch?v=nwm2EYPupro",
        channel: "strength routine (RDL)",
      },
    ],
  },

  achilles_t: {
    mode: "load",
    goal: "Ciężkie wolne wspięcia na palce (Alfredson / heavy-slow). Mid-portion vs insertional — przy bólu na samym pięcie unikaj głębokiego „w dziurę”.",
    stopRule: "Ból >4/10 albo narasta 24 h — zmniejsz obciążenie. Przy nagłym „strzale” — stop, diagnostyka.",
    basis: "Alfredson eccentric protocol (klasyczny RCT); dziś często heavy-slow calf raises 3×/tyg. jako wariant.",
    items: [
      {
        name: "Alfredson — ekscentryczne wspięcia (protokół)",
        dose: "2×/dzień, 3×15 (koncentrycznie 2 nogi, ekscentrycznie 1), ~12 tyg.",
        cue: "Lekki dyskomfort OK. Insertional: nie schodź poniżej poziomu stopnia.",
        youtube: "https://www.youtube.com/watch?v=fHHbn_Odk4E",
        channel: "Physiotutors",
        evidence: "Alfredson 1998 + kolejne RCT",
      },
    ],
  },

  plantar_f: {
    mode: "load",
    goal: "High-load heel raise z palcami uniesionymi (Rathleff) + stretch rozcięgna. Co drugi dzień siłowo.",
    stopRule: "Ból wyraźnie gorszy następnego dnia — wróć do stretchu / lżejszego obciążenia; przy obrzęku — fizjo.",
    basis: "Rathleff 2015: high-load > sam stretch; JOSPT CPG 2023: stretch + resistance foot/ankle.",
    items: [
      {
        name: "Rathleff heel raise (palce na ręczniku)",
        dose: "co 2. dzień: 3×12 → 4×10 z ciężarem → 5×8",
        cue: "3 s w górę, 2 s hold, 3 s w dół. Start dwunożnie; potem plecak z książkami.",
        youtube: "https://www.youtube.com/watch?v=p8k8xTui7q4",
        channel: "Rathleff heel raises",
        evidence: "Rathleff et al. 2015",
      },
      {
        name: "Stretch rozcięgna (palce do siebie)",
        dose: "10×10 s, 3×/dzień",
        cue: "Nogę na kolanie, ciągnij palce do goleni, czujesz łuk/piętę.",
        youtube: "https://www.youtube.com/watch?v=A6xAC0RGGaQ",
        channel: "Physiotutors",
        evidence: "DiGiovanni stretch vs sam Achilles",
      },
    ],
  },

  mtss: {
    mode: "load",
    goal: "Soleus + pośladki + kontrola stopy — równolegle z hamowaniem skoku km (RunningPhysio).",
    stopRule: "Punktowy ból kości / ból w nocy / przy chodzeniu — to może być BSI: stop biegania i diagnostyka.",
    basis: "MTSS ≠ stress fracture. Siła soleusa zmniejsza zginanie piszczeli; glute = absorbcja obciążenia.",
    items: [
      {
        name: "Wspięcia soleus (kolano ugięte)",
        dose: "3×10–15 wolno",
        cue: "Lekko ugięte kolano, pełny zakres w kostce. Progresja: 1 noga / obciążenie.",
        youtube: "https://www.youtube.com/watch?v=nwm2EYPupro",
        channel: "eccentric calf raises (w rutynie)",
        evidence: "soleus ↓ bending tibia (Warden i in.)",
      },
      {
        name: "Glute bridge / step-up kontrolowany",
        dose: "3×8–12",
        cue: "Najpierw jakość ruchu, potem wysokość stopnia / obciążenie.",
        youtube: "https://www.youtube.com/watch?v=-bckRS7XYO4",
        channel: "bridge progression",
      },
      {
        name: "Single-leg RDL",
        dose: "3×6–8/stronę",
        cue: "Stabilna miednica — cały kompleks pośladka + równowaga.",
        youtube: "https://www.youtube.com/watch?v=nwm2EYPupro",
        channel: "strength routine",
        evidence: "Collings et al. — SL RDL mocno ładuje glutes",
      },
    ],
  },

  hamstring_t: {
    mode: "load",
    goal: "Izometria → izotonika przyczepu kulszowego; unikaj agresywnego stretchu i długiego siedzenia na twardym.",
    stopRule: "Ból przy siedzeniu mocno ↑ albo ból nocny — fizjo; nie „rozciągaj na siłę”.",
    basis: "Proximal hamstring tendinopathy: staged loading (Goom / RunningPhysio).",
    items: [
      {
        name: "Wzmacnianie przy PHT (etapy)",
        dose: "wg etapu: izometria 5×45 s → potem wolne uginania",
        cue: "Start izometrią (~45° zgięcia). Stretch agresywny często pogarsza kompresję przyczepu.",
        youtube: "https://www.youtube.com/watch?v=BquK5pHIcrk",
        channel: "PHT strengthening",
        evidence: "staged PHT rehab",
      },
    ],
  },

  iliopsoas_t: {
    mode: "load",
    goal: "Izometria zginacza biodra z dala od wyprostu; ostrożnie z lunges w pełnym stretchu na start.",
    stopRule: "Klik + ostry ból pachwiny / podejrzenie labrum lub BSI szyjki — diagnostyka, nie sam zestaw.",
    basis: "Hip flexor overload: izometria → kontrolowane zgięcie; unikaj wczesnego loadu w hip extension (Tom Goom / PT demos).",
    items: [
      {
        name: "Izometria biodrowo-lędźwiowego (siedząc / leżąc)",
        dose: "4–5×30–45 s dziennie",
        cue: "Unieś udo, dłoń opiera — silny opór, ból ≤3–4/10. Bez wyprostu biodra.",
        youtube: "https://www.youtube.com/watch?v=Zmba5qx0d10",
        channel: "Dr Tom Walters PT",
      },
      {
        name: "Kontekst: ból zginaczy u biegaczy",
        dose: "obejrzyj, potem ćwicz izometrię",
        cue: "U amatorów „czysty” tendinopathy zginacza bywa rzadszy niż myślisz — różnicuj.",
        youtube: "https://www.youtube.com/watch?v=6O9uNG2acX4",
        channel: "Tom Goom / RunningPhysio",
      },
    ],
  },

  rectus_prox: {
    mode: "load",
    goal: "Jak przy przeciążeniu prostego uda: izometria / kontrolowane obciążenie, bez sprintów na start.",
    stopRule: "Ostre szarpnięcie / osłabienie zgięcia biodra — diagnostyka (nie tylko suwaki).",
    basis: "Proximal RF: mniej RCT niż PFPS; praktyka = relative rest od sprintów + stopniowe ładowanie zginacza/prostu uda.",
    items: [
      {
        name: "Izometria zginacza / uda (start)",
        dose: "4–5×30–45 s",
        cue: "Jak przy iliopsoas — kontrolowany opór, bez bólu >4/10.",
        youtube: "https://www.youtube.com/watch?v=Zmba5qx0d10",
        channel: "Dr Tom Walters PT",
      },
      {
        name: "Edukacja: hip flexor / RF u biegaczy",
        dose: "1× obejrzyj",
        cue: "Wytnij strides/sprinty 7–14 dni, wracaj krótkimi odcinkami.",
        youtube: "https://www.youtube.com/watch?v=6O9uNG2acX4",
        channel: "Tom Goom",
      },
    ],
  },

  tibial_bsi: {
    mode: "stop",
    goal: "To nie jest moment na „zestaw siłowy z YouTube”. Najpierw diagnostyka i plan powrotu od specjalisty.",
    stopRule: "Punktowy ból kości, ból w nocy lub przy chodzeniu = stop biegania do czasu oceny.",
    basis: "Bone stress injury — load management + clinical care (Warden/Davis). Ćwiczenia dopiero w planie specjalisty.",
    items: [
      {
        name: "Krok 1: odciążenie i wizyta",
        dose: "dziś",
        cue: "Nie przebiegaj punktowego bólu kości. TissueLoad tylko pokazuje, że bieg bywał cięższy niż easy — to nie leczy BSI.",
        youtube: "",
        channel: "",
      },
    ],
  },

  metatarsal_bsi: {
    mode: "stop",
    goal: "Odciążenie stopy + diagnostyka. Ćwiczenia load dopiero po zielonym świetle.",
    stopRule: "Narastający punktowy ból śródstopia — nie dokładaj km ani plyometrii.",
    basis: "Metatarsal SF u dystansowców (często II/III) — clinical pathway, nie DIY protocol.",
    items: [
      {
        name: "Krok 1: nie myl z rozcięgnem",
        dose: "dziś",
        cue: "Ból na grzbiecie stopy / kości przy obciążeniu ≠ klasyczne „rozcięgno”. Najpierw ocena, nie stretch z internetu.",
        youtube: "",
        channel: "",
      },
    ],
  },

  femoral_bsi: {
    mode: "stop",
    goal: "High-risk BSI (szyjka) — pilna ocena medyczna. Zero eksperymentów z obciążeniem z apki.",
    stopRule: "Ból pachwiny / biodra przy staniu na 1 nodze, zwłaszcza przy RED-S / zaburzeniach cyklu — nie czekaj.",
    basis: "Tenforde: high-risk vs low-risk BSI. Tu nie ma bezpiecznego DIY loading pack.",
    items: [
      {
        name: "Edukacja: ból biodra u biegacza ≠ zawsze „zginacz”",
        dose: "obejrzyj i skonsultuj",
        cue: "Tom Goom podkreśla różnicowanie z femoral neck stress fracture — to wideo edukacyjne, nie zestaw ćwiczeń.",
        youtube: "https://www.youtube.com/watch?v=6O9uNG2acX4",
        channel: "Tom Goom / RunningPhysio",
      },
    ],
  },
};

export function exercisePackFor(injuryId) {
  if (!injuryId) return null;
  return EXERCISE_PACKS[injuryId] || null;
}
