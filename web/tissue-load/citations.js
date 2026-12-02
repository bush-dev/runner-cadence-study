/**
 * Canonical citation registry for TissueLoad UI.
 * Every on-screen source badge / tip cite must resolve here — never "literatura".
 *
 * Link policy: prefer PubMed or PMC (stable, free abstract / OA full text).
 * Avoid bare publisher homepages. DOI in `doi` when known.
 */

export const CITATIONS = {
  vanhooren2024: {
    short: "Van Hooren 2024",
    full: "Van Hooren B et al. Per-step and cumulative load at three common running injury locations: The effect of speed, surface gradient, and cadence. Scand J Med Sci Sports. 2024;34:e14570.",
    url: "https://pubmed.ncbi.nlm.nih.gov/38389144/",
    doi: "10.1111/sms.14570",
  },
  starbuck2021: {
    short: "Starbuck 2021",
    full: "Starbuck C, Bramah C, Herrington L, Jones R. The effect of speed on Achilles tendon forces and patellofemoral joint stresses in high-performing endurance runners. Scand J Med Sci Sports. 2021;31(8):1657–1665.",
    url: "https://pubmed.ncbi.nlm.nih.gov/33864288/",
    doi: "10.1111/sms.13972",
  },
  rice2024_steep: {
    short: "Rice 2024",
    full: "Rice H, Kurz M, Mai P, Robertz L, Bill K, Derrick TR, Willwacher S. Speed and surface steepness affect internal tibial loading during running. J Sport Health Sci. 2024;13(1):118–124. (OA: uphill ≥+10% ↑ tibial load; downhill ≤−10% ↓).",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC10818105/",
    doi: "10.1016/j.jshs.2023.03.004",
  },
  rice2023_tibia: {
    short: "Rice 2023",
    full: "Rice H, Seynnes O, Werkhausen A. Effect of increased running speed and weight carriage on peak and cumulative tibial loading. Scand J Med Sci Sports. 2023;33(12):2516–2523.",
    url: "https://pubmed.ncbi.nlm.nih.gov/37642291/",
    doi: "10.1111/sms.14476",
  },
  barton2016: {
    short: "Barton 2016",
    full: "Barton CJ et al. Running retraining to treat lower limb injuries: a mixed-methods study of current evidence synthesised with expert opinion. Br J Sports Med. 2016;50(9):513–526.",
    url: "https://pubmed.ncbi.nlm.nih.gov/26884223/",
    doi: "10.1136/bjsports-2015-095278",
  },
  heiderscheit2011: {
    short: "Heiderscheit 2011",
    full: "Heiderscheit BC et al. Effects of step rate manipulation on joint mechanics during running. Med Sci Sports Exerc. 2011;43(2):296–302.",
    url: "https://pubmed.ncbi.nlm.nih.gov/20581720/",
    doi: "10.1249/MSS.0b013e3181ebedf4",
  },
  lenhart2014: {
    short: "Lenhart 2014",
    full: "Lenhart RL et al. Increasing running step rate reduces patellofemoral joint forces. Med Sci Sports Exerc. 2014;46(3):557–564.",
    url: "https://pubmed.ncbi.nlm.nih.gov/23917470/",
    doi: "10.1249/MSS.0b013e3182a78c3a",
  },
  anderson2022: {
    short: "Anderson 2022",
    full: "Anderson LM et al. What is the effect of changing running step rate on injury, performance and biomechanics? A systematic review and meta-analysis. Sports Med Open. 2022;8:112.",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9441414/",
    doi: "10.1186/s40798-022-00504-0",
  },
  esculier2018: {
    short: "Esculier 2018",
    full: "Esculier JF et al. Is combining gait retraining or an exercise programme with education better than education alone in treating runners with patellofemoral pain? A randomised clinical trial. Br J Sports Med. 2018;52(10):659–666. (Education/load management matched added gait/exercise for symptoms.)",
    url: "https://pubmed.ncbi.nlm.nih.gov/28476901/",
    doi: "10.1136/bjsports-2016-096988",
  },
  bertelsen2017: {
    short: "Bertelsen 2017",
    full: "Bertelsen ML et al. A framework for the etiology of running-related injuries. Scand J Med Sci Sports. 2017;27(11):1170–1180.",
    url: "https://pubmed.ncbi.nlm.nih.gov/28329440/",
    doi: "10.1111/sms.12883",
  },
  nielsen2017: {
    short: "Nielsen 2017",
    full: "Nielsen RO et al. Training load and structure-specific load: applications for sport injury causality and data analyses. Br J Sports Med. 2017.",
    url: "https://pubmed.ncbi.nlm.nih.gov/29118053/",
    doi: "10.1136/bjsports-2017-097838",
  },
  nielsen2013: {
    short: "Nielsen 2013",
    full: "Nielsen RO et al. Can GPS be used to detect deleterious progression in training volume among runners? J Strength Cond Res. 2013;27(6):1471–1478. (Weekly spikes ≳30% linked with injury in novices; classic 10% rule not established as safe ceiling.)",
    url: "https://pubmed.ncbi.nlm.nih.gov/23797525/",
    doi: "10.1519/JSC.0b013e3182711e3c",
  },
  kliethermes2021: {
    short: "Kliethermes 2021",
    full: "Kliethermes SA et al. Lower step rate is associated with a higher risk of bone stress injury: a prospective study of collegiate cross country runners. Br J Sports Med. 2021;55(15):851–856.",
    url: "https://pubmed.ncbi.nlm.nih.gov/33990294/",
    doi: "10.1136/bjsports-2020-103727",
  },
  warden2014: {
    short: "Warden 2014",
    full: "Warden SJ, Davis IS, Fredericson M. Management and prevention of bone stress injuries in long-distance runners. J Orthop Sports Phys Ther. 2014;44(10):749–765.",
    url: "https://pubmed.ncbi.nlm.nih.gov/25103133/",
    doi: "10.2519/jospt.2014.5334",
  },
  tenforde2024: {
    short: "Tenforde 2024",
    full: "Tenforde AS et al. Factors associated with high-risk and low-risk bone stress injury in female runners: implications for risk factor stratification and management. Orthop J Sports Med. 2024;12(5).",
    url: "https://pubmed.ncbi.nlm.nih.gov/38779133/",
    doi: "10.1177/23259671241246200",
  },
  milner2006: {
    short: "Milner 2006",
    full: "Milner CE et al. Biomechanical factors associated with tibial stress fracture in female runners. Med Sci Sports Exerc. 2006;38(2):323–328.",
    url: "https://pubmed.ncbi.nlm.nih.gov/16531902/",
    doi: "10.1249/01.mss.0000183477.75808.92",
  },
  willwacher2022: {
    short: "Willwacher 2022",
    full: "Willwacher S et al. Running-related biomechanical risk factors for overuse injuries in distance runners: a systematic review considering injury specificity. Sports Med. 2022;52(8):1863–1877.",
    url: "https://pubmed.ncbi.nlm.nih.gov/35247202/",
    doi: "10.1007/s40279-022-01666-3",
  },
  mitchell2023: {
    short: "Mitchell 2023",
    full: "Mitchell C, McDonnell S, Oganezova K, Mockler D, Fleming N. The effect of surface compliance on overground running biomechanics: a systematic review and meta-analysis. Sports Biomechanics. 2023.",
    url: "https://pubmed.ncbi.nlm.nih.gov/37545032/",
    doi: "10.1080/14763141.2023.2236058",
  },
  tessutti2012: {
    short: "Tessutti 2012",
    full: "Tessutti V et al. Attenuation of foot pressure during running on four different surfaces: asphalt, concrete, rubber, and natural grass. J Sports Sci. 2012.",
    url: "https://pubmed.ncbi.nlm.nih.gov/22897427/",
    doi: "10.1080/02640414.2012.713975",
  },
  hong2012: {
    short: "Hong 2012",
    full: "Hong Y et al. Comparison of plantar loads during running on different overground surfaces. Res Sports Med. 2012.",
    url: "https://pubmed.ncbi.nlm.nih.gov/22458825/",
    doi: "10.1080/15438627.2012.660825",
  },
  takahashi2016: {
    short: "Takahashi 2016",
    full: "Takahashi K et al. Association between plantar heel pain and running surfaces in competitive long-distance male runners (tartan >25%). J Sports Med Phys Fitness. 2016;56(9):1021–1025.",
    url: "https://pubmed.ncbi.nlm.nih.gov/26364634/",
    doi: "10.23736/S0022-4707.16.05912-0",
  },
  wang2024_mt: {
    short: "Wang 2024",
    full: "Wang et al. Risk factors of metatarsal stress fracture associated with repetitive sports activities: a systematic review. Front Bioeng Biotechnol. 2024. (II/III MT in distance running / recruits).",
    url: "https://www.frontiersin.org/journals/bioengineering-and-biotechnology/articles/10.3389/fbioe.2024.1435807/full",
    doi: "10.3389/fbioe.2024.1435807",
  },
  warden2021_bsi: {
    short: "Warden 2021",
    full: "Warden SJ et al. Optimal load for managing low-risk tibial and metatarsal bone stress injuries in runners. J Orthop Sports Phys Ther. 2021;51(12).",
    url: "https://pubmed.ncbi.nlm.nih.gov/34779229/",
    doi: "10.2519/jospt.2021.9982",
  },
  aspetar_bsi_rtr: {
    short: "Aspetar BSI RTR",
    full: "Aspetar Sports Medicine Journal. Return to running and performance in lower limb bone stress injuries (symptom-guided walk–run; volume before speed; ~30–50% prior load).",
    url: "https://journal.aspetar.com/en/journals/volume-15-targeted-topic-bone-stress-injury/return-to-running-and-performance-in-lower-limb-bone-stress-injuries",
  },
  frandsen2025: {
    short: "Frandsen 2025",
    full: "Frandsen JSB, Hulme A, Parner ET et al. How much running is too much? Identifying high-risk running sessions in a 5200-person cohort study. Br J Sports Med. 2025;59(17):1203–1210. (Single session >10% longer than longest run in prior 30 days: HRR 1.64 / 1.52 / 2.28 by spike size.)",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC12421110/",
    doi: "10.1136/bjsports-2024-109380",
  },
  grimaldi2015: {
    short: "Grimaldi 2015",
    full: "Grimaldi A, Fearon A. Gluteal tendinopathy: integrating pathomechanics and clinical features in its management. J Orthop Sports Phys Ther. 2015;45(11):910–922.",
    url: "https://pubmed.ncbi.nlm.nih.gov/26381486/",
    doi: "10.2519/jospt.2015.5829",
  },
  lorimer2014: {
    short: "Lorimer 2014",
    full: "Lorimer AV, Hume PA. Achilles tendon injury risk factors associated with running. Sports Med. 2014;44(10):1459–1472. (Review: training errors and load dominate over isolated technique cues.)",
    url: "https://pubmed.ncbi.nlm.nih.gov/24898814/",
    doi: "10.1007/s40279-014-0209-3",
  },
  lorimer2016: {
    short: "Lorimer 2016",
    full: "Lorimer AV, Hume PA. Stiffness as a risk factor for Achilles tendon injury in running athletes. Sports Med. 2016;46(12):1921–1938.",
    url: "https://pubmed.ncbi.nlm.nih.gov/27194434/",
    doi: "10.1007/s40279-016-0526-9",
  },

  aderiem2015_itbs: {
    short: "Aderem 2015",
    full: "Aderem J, Louw QA. Biomechanical risk factors associated with iliotibial band syndrome in runners: a systematic review. BMC Musculoskelet Disord. 2015;16:356.",
    url: "https://pubmed.ncbi.nlm.nih.gov/26573859/",
    doi: "10.1186/s12891-015-0808-7",
  },
  orchard1996_itbs: {
    short: "Orchard 1996",
    full: "Orchard JW et al. Biomechanics of iliotibial band friction syndrome in runners. Am J Sports Med. 1996;24(3):375–379. (Downhill predisposes via reduced knee flexion at footstrike.)",
    url: "https://pubmed.ncbi.nlm.nih.gov/8734891/",
    doi: "10.1177/036354659602400321",
  },
  wellenkotter2014: {
    short: "Wellenkotter 2014",
    full: "Wellenkotter J et al. The effects of running cadence manipulation on plantar loading in healthy runners. Int J Sports Med. 2014;35(11):929–933. (+5% cadence ↓ heel/metatarsal plantar load.)",
    url: "https://pubmed.ncbi.nlm.nih.gov/24595812/",
    doi: "10.1055/s-0033-1363236",
  },
  newman2013_mtss: {
    short: "Newman 2013",
    full: "Newman P et al. Risk factors associated with medial tibial stress syndrome in runners: a systematic review and meta-analysis. Open Access J Sports Med. 2013;4:229–241.",
    url: "https://pubmed.ncbi.nlm.nih.gov/24379729/",
    doi: "10.2147/OAJSM.S39331",
  },
  winters2016_mtss: {
    short: "Winters 2016",
    full: "Winters M et al. Medial tibial stress syndrome in active individuals: a systematic review and meta-analysis of risk factors. Sports Med. 2016;46(7):1049–1074.",
    url: "https://pubmed.ncbi.nlm.nih.gov/27729482/",
    doi: "10.1007/s40279-016-0474-4",
  },
  nielsen2013_pacevol: {
    short: "Nielsen 2013b",
    full: "Nielsen RO et al. Classifying running-related injuries based upon etiology, with emphasis on volume and pace. Int J Sports Phys Ther. 2013;8(2):172–179. (PFPS/ITBS/patellar tendinopathy ~ volume; Achilles/plantar ~ pace.)",
    url: "https://pubmed.ncbi.nlm.nih.gov/23593555/",
  },
  goom2016_pht: {
    short: "Goom 2016",
    full: "Goom TS, Malliaras P, Reiman MP, Purdam CR. Proximal hamstring tendinopathy: clinical aspects of assessment and management. J Orthop Sports Phys Ther. 2016;46(6):483–493.",
    url: "https://pubmed.ncbi.nlm.nih.gov/27084841/",
    doi: "10.2519/jospt.2016.5986",
  },
  goom2019_pht: {
    short: "Beatty 2017",
    full: "Beatty K et al. Rehabilitation and prevention of proximal hamstring tendinopathy. Curr Sports Med Rep. 2017;16(3):162–171. (Load management + progressive tendon loading; PMID 28498225.)",
    url: "https://pubmed.ncbi.nlm.nih.gov/28498225/",
    doi: "10.1249/JSR.0000000000000354",
  },
  mellor2016_gt: {
    short: "Grimaldi 2015b",
    full: "Grimaldi A et al. Gluteal tendinopathy: a review of mechanisms, assessment and management. Sports Med. 2015;45(8):1107–1119.",
    url: "https://pubmed.ncbi.nlm.nih.gov/25969366/",
    doi: "10.1007/s40279-015-0336-5",
  },
  warden2021_workload: {
    short: "Warden 2021b",
    full: "Warden SJ, Edwards WB, Willy RW. Preventing bone stress injuries in runners with optimal workload. Curr Osteoporos Rep. 2021;19(3):298–307.",
    url: "https://pubmed.ncbi.nlm.nih.gov/33635519/",
    doi: "10.1007/s11914-021-00666-y",
  },
  sprague2018_pt: {
    short: "Sprague 2018",
    full: "Sprague AL et al. Modifiable risk factors for patellar tendinopathy in athletes: a systematic review and meta-analysis. Br J Sports Med. 2018;52(24):1575–1585.",
    url: "https://pubmed.ncbi.nlm.nih.gov/30054341/",
    doi: "10.1136/bjsports-2017-099000",
  },
  anderson2016_iliopsoas: {
    short: "Anderson 2016",
    full: "Anderson CN. Iliopsoas: pathology, diagnosis, and treatment. Clin Sports Med. 2016;35(3):419–433.",
    url: "https://pubmed.ncbi.nlm.nih.gov/27343394/",
    doi: "10.1016/j.csm.2016.02.009",
  },
  rauseo2017_iliopsoas: {
    short: "Rauseo 2017",
    full: "Rauseo C. The rehabilitation of a runner with iliopsoas tendinopathy using an eccentric-biased exercise — a case report. Int J Sports Phys Ther. 2017;12(7):1150–1162.",
    url: "https://pubmed.ncbi.nlm.nih.gov/29234566/",
  },

  // Deep PubMed pass 2026-12-02
  kakouris2021_epi: {
    short: "Kakouris 2021",
    full: "Kakouris N, Yener N, Fong DTP. A systematic review of running-related musculoskeletal injuries in runners. J Sport Health Sci. 2021;10(5):513–522. (Non-ultra prevalence: PFPS ~16.7%, MTSS ~9%, plantar/ITBS ~8%, Achilles ~7%; gluteal tendinopathy ~1.2%.)",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8500811/",
    doi: "10.1016/j.jshs.2021.04.001",
  },
  correia2024_umbrella: {
    short: "Correia 2024",
    full: "Correia CK et al. Risk factors for running-related injuries: an umbrella systematic review. J Sport Health Sci. 2024;13(6):793–804. (Training + lifestyle + biomechanics; included SRs low quality — multifactorial ceiling.)",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11336318/",
    doi: "10.1016/j.jshs.2024.04.011",
  },
  nasser2021_pht: {
    short: "Nasser 2021",
    full: "Nasser AM et al. Proximal hamstring tendinopathy: a systematic review of interventions. Int J Sports Phys Ther. 2021;16(2):288–305. (Insufficient evidence to prefer one intervention; pragmatic tendinopathy loading.)",
    url: "https://pubmed.ncbi.nlm.nih.gov/33842025/",
    doi: "10.26603/001c.21250",
  },
  nasser2025_pht: {
    short: "Nasser 2025",
    full: "Nasser AM et al. Treatment of proximal hamstring tendinopathy with individualized physiotherapy: a clinical commentary. J Orthop Sports Phys Ther. 2025. (Cut speed/uphill first; progressive tendon loading.)",
    url: "https://pubmed.ncbi.nlm.nih.gov/40469642/",
  },
  bernstein2022_fnfs: {
    short: "Bernstein 2022",
    full: "Bernstein EM et al. Femoral neck stress fractures: an updated review. J Am Acad Orthop Surg. 2022;30(7):302–311. (Relatively rare; high-risk if missed; MRI classification drives care.)",
    url: "https://pubmed.ncbi.nlm.nih.gov/35077440/",
    doi: "10.5435/JAAOS-D-21-00398",
  },
  grimaldi2024_hip: {
    short: "Grimaldi 2024",
    full: "Grimaldi A et al. Current and future advances in practice: tendinopathies of the hip. Rheumatol Adv Pract. 2024. (Gluteal tendinopathy primary pathology in GTPS; PHT common concurrent; education + load.)",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11003818/",
    doi: "10.1093/rap/rkae022",
  },
  sanchez2024_itbs: {
    short: "Sanchez 2024",
    full: "Sanchez-Alvarado A et al. Effects of conservative treatment strategies for iliotibial band syndrome on pain and function in runners: a systematic review. Front Sports Act Living. 2024;6:1386456.",
    url: "https://pubmed.ncbi.nlm.nih.gov/39247485/",
    doi: "10.3389/fspor.2024.1386456",
  },
  nielsen2014_progression: {
    short: "Nielsen 2014",
    full: "Nielsen RO et al. Excessive progression in weekly running distance and risk of running-related injuries: an association which varies according to type of injury. J Orthop Sports Phys Ther. 2014;44(10):739–747. (>30% weekly distance progression ↑ distance-class injuries: PFPS, ITBS, MTSS, GTPS, patellar tendinopathy.)",
    url: "https://pubmed.ncbi.nlm.nih.gov/25155475/",
    doi: "10.2519/jospt.2014.5752",
  },
  willwacher2022_brf: {
    short: "Willwacher 2022b",
    full: "Willwacher S et al. Running-related biomechanical risk factors for overuse injuries in distance runners: a systematic review considering injury specificity. Sports Med Open. 2022;8:33. (ROI-specific BRFs; ITBS hip-adduction evidence conflicting.)",
    url: "https://pubmed.ncbi.nlm.nih.gov/35247202/",
    doi: "10.1186/s40798-022-00438-7",
  },
  proxrf2023_sr: {
    short: "Prox RF SR 2023",
    full: "Management of proximal rectus femoris injuries — do we know what we’re doing?: a systematic review. Biol Sport. 2023;40(2):497–512. (Mostly kicking/sprinting mechanisms; limited runner-mileage RCTs; PMID 37077795.)",
    url: "https://pubmed.ncbi.nlm.nih.gov/37077795/",
    doi: "10.5114/biolsport.2023.119291",
  },
  johnston2020_sleep: {
    short: "Johnston 2020",
    full: "Johnston R et al. General health complaints and sleep associated with new injury within an endurance sporting population: a prospective study. J Sci Med Sport. 2020;23(3):252–257. (14-day lag: <7 h/day sleep → HR ≈1.51 new injury; >7 h → HR ≈0.63.)",
    url: "https://pubmed.ncbi.nlm.nih.gov/31862338/",
    doi: "10.1016/j.jsams.2019.10.013",
  },
  huang2021_sleep: {
    short: "Huang 2021",
    full: "Huang K, Ihm J. Sleep and injury risk. Curr Sports Med Rep. 2021;20(6):286–290. (Narrative: chronic ≤7 h sleep often linked with ~1.7× musculoskeletal injury risk; sleep is one factor among many.)",
    url: "https://pubmed.ncbi.nlm.nih.gov/34099605/",
    doi: "10.1249/JSR.0000000000000851",
  },
  goldberg2025_sleep: {
    short: "Goldberg 2025",
    full: "Goldberg M et al. Poor sleep quality is associated with an increased risk of running-related injuries: a prospective study of 339 runners over six months. Scand J Med Sci Sports. 2025;35(11):e70164. (Adult runners: poorer sleep quality → HRR ≈1.36; sleep quantity not significant in that cohort.)",
    url: "https://pubmed.ncbi.nlm.nih.gov/41239840/",
    doi: "10.1111/sms.70164",
  },
  ristolainen2014_rest: {
    short: "Ristolainen 2014",
    full: "Ristolainen L et al. Training-related risk factors in the etiology of overuse injuries in endurance sports. J Sports Med Phys Fitness. 2014;54(1):78–87. (Elite endurance: <2 rest days/week → ~5.2× overuse injury vs ≥2.)",
    url: "https://pubmed.ncbi.nlm.nih.gov/24445548/",
  },
  lauerssen2018_strength: {
    short: "Lauersen 2018",
    full: "Lauersen JB et al. Strength training as superior, dose-dependent and safe prevention of acute and overuse sports injuries: a systematic review and meta-analysis. Br J Sports Med. 2018;52(24):1557–1563. (Across sports RR ≈0.34; trials mostly team/youth — not distance-runner specific.)",
    url: "https://pubmed.ncbi.nlm.nih.gov/30131332/",
    doi: "10.1136/bjsports-2018-099078",
  },
  wu2024_exercise_prev: {
    short: "Wu 2024",
    full: "Wu H et al. Do exercise-based prevention programs reduce injury in endurance runners? A systematic review and meta-analysis. Sports Med. 2024;54(5):1249–1267. (Overall NS; supervised programs associated with lower injury risk — compliance likely matters.)",
    url: "https://pubmed.ncbi.nlm.nih.gov/38261240/",
    doi: "10.1007/s40279-024-01993-7",
  },
};

/** Tip lever → citation ids (must all exist in CITATIONS). Prefer primaries over reviews. */
export const LEVER_CITE_IDS = {
  cadence: ["vanhooren2024", "heiderscheit2011", "lenhart2014", "wellenkotter2014", "anderson2022"],
  downhill: ["vanhooren2024", "rice2024_steep", "orchard1996_itbs"],
  uphill: ["vanhooren2024", "rice2024_steep"],
  pace: ["vanhooren2024", "starbuck2021", "rice2023_tibia"],
  duration: ["nielsen2017", "frandsen2025", "aspetar_bsi_rtr"],
  surface: ["mitchell2023", "tessutti2012", "hong2012", "wellenkotter2014"],
  volume: [
    "bertelsen2017",
    "nielsen2013",
    "nielsen2013_pacevol",
    "nielsen2014_progression",
    "esculier2018",
    "correia2024_umbrella",
    "aspetar_bsi_rtr",
  ],
  jump: ["frandsen2025"],
  sleep: ["johnston2020_sleep", "huang2021_sleep", "goldberg2025_sleep"],
  rest: ["ristolainen2014_rest", "bertelsen2017"],
  strength: ["wu2024_exercise_prev", "lauerssen2018_strength", "esculier2018"],
};

export function citation(id) {
  const c = CITATIONS[id];
  if (!c) {
    throw new Error(`TissueLoad: unknown citation id "${id}"`);
  }
  return c;
}

export function citeShort(ids) {
  if (!ids?.length) {
    throw new Error("TissueLoad: citeShort called with empty ids");
  }
  return ids.map((id) => citation(id).short).join(" · ");
}

export function citePrimary(ids) {
  if (!ids?.length) {
    throw new Error("TissueLoad: citePrimary called with empty ids");
  }
  return citation(ids[0]).short;
}

export function renderCiteLinks(ids, { className = "cite-list" } = {}) {
  if (!ids?.length) {
    throw new Error("TissueLoad: renderCiteLinks called with empty ids");
  }
  const items = ids
    .map((id) => {
      const c = citation(id);
      const label = escapeHtml(c.short);
      const title = escapeHtml(c.full);
      if (c.url) {
        return `<a class="cite-link" href="${escapeAttr(c.url)}" target="_blank" rel="noopener noreferrer" title="${title}">${label}</a>`;
      }
      return `<span class="cite-link" title="${title}">${label}</span>`;
    })
    .join('<span class="cite-sep"> · </span>');
  return `<span class="${className}">${items}</span>`;
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeAttr(s) {
  return escapeHtml(s).replace(/'/g, "&#39;");
}

/** Fail fast if any lever or listed id is missing from the registry. */
export function assertCitationRegistry() {
  for (const [lever, ids] of Object.entries(LEVER_CITE_IDS)) {
    if (!ids.length) throw new Error(`LEVER_CITE_IDS.${lever} is empty`);
    for (const id of ids) citation(id);
  }
  for (const [id, c] of Object.entries(CITATIONS)) {
    citation(id);
    if (!c.url || !/^https?:\/\//.test(c.url)) {
      throw new Error(`CITATIONS.${id} missing http(s) url`);
    }
    // Block publisher homepages that look like links but aren't article pages.
    const bare = c.url.replace(/\/$/, "");
    if (
      bare === "https://www.jospt.org" ||
      bare === "https://bjsm.bmj.com" ||
      bare === "https://pubmed.ncbi.nlm.nih.gov"
    ) {
      throw new Error(`CITATIONS.${id} url is a bare homepage, not an article`);
    }
  }
}
