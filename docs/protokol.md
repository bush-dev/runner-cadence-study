# Protokół pilota — cue kadencji (4 tygodnie)

Wersja: 0.1 · 2026-11-01  
Cel: sprawdzić, czy u rekreacyjnych biegaczy z dolegliwością (szczególnie kolano / przeciążenie) **4 tygodnie cue’ów +7.5–10% kadencji** podnoszą step rate i obniżają ból przy biegu.

## Pytania badawcze

1. Czy kadencja (SPM z filmu) rośnie po 4 tyg.?  
2. Czy ból przy typowym easy biegu (0–10) spada?  
3. Jaka adherence do metronomu (≥3 sesje/tydzień)?

## Design

- **Typ:** single-arm pre/post pilot (bez RCT na start).  
- **N docelowe:** 15–30 osób, które dokończą pre+post.  
- **Czas:** 4 tygodnie interwencji (+ opcjonalnie follow-up 3 mies.).  
- **Interwencja:** easy biegi z metronomem na `target_spm = baseline × 1.10` (lub 1.075).  
- **Bez:** zmiany na forefoot „na siłę”; bez claimu diagnozy z AI.

## Kryteria

**Włączenie:** ≥18 lat; biega ≥1×/tydzień; dolegliwość związana z bieganiem w ostatnich 14 dniach **albo** ból 0–10 przy biegu ≥2; telefon do nagrań.  

**Wyłączenie:** ostry uraz / złamanie / lekarz zakazał biegania; ból w spoczynku narastający; podejrzenie stres fracture; ciąża (opcjonalnie); brak zgody.

## Procedura

### T0 — baseline (lab / park / bieżnia)

1. Zgoda + formularz T0 (`formularze.md`).  
2. Film 10–20 s z boku wg `nagrywanie.md`.  
3. `python scripts/measure_cadence.py film.mp4` → `baseline_spm`.  
4. `python scripts/cue_target.py --baseline-spm … --pct 0.10` → target BPM.  
5. Instrukcja: 3×/tydzień ≥20 min easy z metronomem; reszta treningu bez zmian agresywnych (bez skoku jakości).

### T1–T4 — interwencja

- Krótki check-in tygodniowy (adherence, ból, problemy).  
- Bez nowego filmu obowiązkowo (opcjonalnie w T2).

### T4 — post

1. Formularz T4.  
2. Film tym samym protokołem.  
3. Ponowny measurement SPM.  
4. Porównanie ΔSPM i Δból.

## Outcomes

| Primary | Secondary |
|---------|-----------|
| Δ kadencja (SPM post − pre) | Adherence (sesje z metronomem / tydzień) |
| Δ ból przy biegu (0–10) | Jakość nagrania / % udanych pomiarów |
| | Subiektywne „czy dało się utrzymać cue” |

## Analiza (pilot)

- Opisowa: średnia ± SD / mediana Δ.  
- Paired test jeśli N pozwala (Wilcoxon / t).  
- Bez overclaimu „zapobiega kontuzjom”.

## Etyka / dane

- Świadoma zgoda; filmy lokalnie / szyfrowane; ID kody (P01…).  
- Nie commitować `data/raw/`.  
- To pilot badawczy / decyzja produktowa — nie CE/MDR.

## Non-goals

Diagnoza ITB/PFPS z wideo; porównanie z RIC phenotype; ACWR jako primary endpoint.
