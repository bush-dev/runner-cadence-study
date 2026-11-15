# Clinical evidence pass (CSP free databases)

Triggered by the CSP free bibliographic list  
https://www.csp.org.uk/professional-clinical/clinical-evidence/elibrary-services/bibliographic-databases/free  

We used what is product-useful: **PubMed + PEDro-style RCT/SR evidence**.  
We did **not** ingest ACCESSSS / CEA / REHABDATA / etc. into the load engine.

## What entered the product

| Lever in TissueLoad | Evidence takeaway | Honesty in UI |
|---------------------|-------------------|---------------|
| **+steps / kadencja** | ↑ step rate → ↓ knee/hip loading variables (strong biomechanics). Classic: Heiderscheit 2011; Lenhart 2014 (~+10% → ~14% ↓ peak PFJ force). SR/MA: Anderson et al. 2022 (*Sports Med Open*). | Biomechanics yes; **injury prevention from cadence alone: insufficient** |
| **Gait retraining (szersze)** | JOSPT 2022 SR (RCTs): step-rate retraining ↑ cadence, ↓ vertical loading rate; some trials ↓ 1-year injury with feedback / multiparameter retraining. JSAMS 2024: gait retraining can ↓ pain / ↑ function in chronic overuse (mixed designs). | Not a claim that this web tool “prevents injury” |
| **Knee RRI management** | JSAMS 2022 SR of RCTs: technique cues (e.g. softer landing) may ↓ knee injury risk (limited certainty); footwear / generic programs often null. Cadence + other technique changes may help PFP short-term (low certainty). | Suwaki ≠ pełne gait retraining z feedbackiem |

## What we did **not** claim

- Cadence alone = proven injury prevention for all runners  
- TissueLoad = clinical gait-retraining protocol  
- Replacement for Van Hooren OpenSim / Lövdal load models  

## Product touchpoints

- `web/tissue-load/injuries.js` — tip/source wording for knee/shin/Achilles/plantar/ITB  
- `web/tissue-load/index.html` — FAQ „Co mówi fizjo-evidence?”  
- This doc — citation anchor for future updates  

## Primary citations

1. Anderson LM et al. (2022). Changing running step rate — SR/MA. *Sports Med Open*. PMID [36057913](https://pubmed.ncbi.nlm.nih.gov/36057913/)  
2. Heiderscheit BC et al. (2011). Effects of step rate manipulation… PMID [20581720](https://pubmed.ncbi.nlm.nih.gov/20581720/)  
3. Lenhart RL et al. (2014). Increasing step rate reduces PFJ forces. PMID [23917470](https://pubmed.ncbi.nlm.nih.gov/23917470/)  
4. Doyle E et al. / JOSPT (2022). Gait retraining in distance runners — SR/MA. https://www.jospt.org/doi/10.2519/jospt.2022.10585  
5. JSAMS (2022). Strategies to prevent/manage running-related knee injuries — RCT SR.  
6. JSAMS (2024). Running gait retraining for lower-limb overuse — SR/MA.  
