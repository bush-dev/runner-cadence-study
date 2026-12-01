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
};

/** Tip lever → citation ids (must all exist in CITATIONS). Prefer primaries over reviews. */
export const LEVER_CITE_IDS = {
  cadence: ["vanhooren2024", "heiderscheit2011", "lenhart2014"],
  downhill: ["vanhooren2024", "rice2024_steep"],
  uphill: ["vanhooren2024", "rice2024_steep"],
  pace: ["vanhooren2024", "starbuck2021", "rice2023_tibia"],
  duration: ["nielsen2017", "frandsen2025", "aspetar_bsi_rtr"],
  surface: ["mitchell2023", "tessutti2012", "hong2012"],
  volume: ["bertelsen2017", "nielsen2013", "esculier2018", "aspetar_bsi_rtr"],
  jump: ["frandsen2025"],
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
