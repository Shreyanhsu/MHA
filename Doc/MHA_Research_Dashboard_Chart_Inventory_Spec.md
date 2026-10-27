# MHA Research Analytics Dashboard — Final Chart Inventory and Data Contract

**Status:** Requirements specification only; no website changes authorized yet.  
**Intended workspace:** `MHA` (React + TypeScript + FastAPI + Supabase/PostgreSQL).  
**Research source:** separate `phd-ml-research` notebook and approved analysis artifacts.  
**UI direction:** dark MHA admin theme; main overview plus one detailed board for each of Objectives 1–5.

## 1. Non-negotiable design rules

1. Include only charts/tables that directly support a stated research objective or provide minimum study context needed to interpret those findings.
2. The research dashboard is separate from operational `/admin/analytics`. Do not change or mix the existing operational analytics data source.
3. The notebook remains the research/ML workspace. The website displays published, versioned, approved results; it does not train models or calculate SHAP when a page opens.
4. Use aggregate/published result data only. Do not send participant IDs, session IDs, names, emails, free-text responses, individual questionnaire vectors, or per-student predictions to the browser.
5. A chart is not approved merely because an image exists. Every displayed number must trace to the same final model run, outcome, class order, and evaluation split.
6. Keep the source analysis and visual interpretation distinct: association is not causation; SHAP importance is not percentage of accuracy explained; support recommendations are proposed actions, not intervention effects proved by this study.
7. Use a stable canonical display order for risk classes throughout the UI: `Low Risk`, `Moderate Risk`, `High Risk`. Reorder source matrix/probability outputs correctly and check that totals/metrics remain unchanged.
8. Every chart must show a short title, objective tag, definition/method, sample size, result version, and a concise interpretation/limitation where relevant.

## 2. Source status labels

- **Validated for initial dashboard:** the reported output was checked in the current research workflow/conversation and can be used as an approved starting value, subject to packaging and automated checks.
- **Analysis known; chart/export still needs final check:** a result exists in research work, but the final data payload or visual has not been audited for the website.
- **Pending provenance:** do not publish until the exact model/run/split and feature mapping are confirmed.
- **Conditional / deferred:** relevant in principle, but currently unsupported by a consistently validated final result set.
- **Conceptual:** a proposed framework or interpretation aid, not an empirical result.

## 3. Main overview page

| ID | Visualization/component | Objective supported | Source and current status | Required fields/data contract | Interactive controls | Decision |
|---|---|---|---|---|---|---|
| OV-01 | KPI cards: unique participants, assessment/session records, question count, Likert items, open-text items | Study context for O1–O5 | Research dataframe and scored-answer question metadata. **Validated:** 611 unique participants; 626 session/assessment records; 39 unique questions; 36 Likert; 3 open-text. | `participant_count=611`; `assessment_session_count=626`; `question_count=39`; `likert_question_count=36`; `open_text_question_count=3`; data-release version | None; info tooltips can explain participant vs session counts | **Include.** Label 626 as sessions/assessment records, not unique students. |
| OV-02 | Questionnaire-composition donut/bar | Study context | Unique question IDs and `question_type` in research `scored_answers`. **Validated:** 36 Likert (92.3%), 3 open-text (7.7%). | Counts by question type; denominator 39 | Hover shows count and share | **Include.** |
| OV-03 | Five objective summary cards | Navigation/summary, O1–O5 | Cards must bind to the approved result manifest; some objective findings still need chart/source validation | `objective_id`; short finding; statistic(s); approved status; link to objective board | Click card → relevant objective page | **Include after metric values are bound to approved results.** Do not hardcode mockup text. |
| OV-04 | Study methods / result-version info panel | Context and reproducibility | Published manifest, not the notebook itself | release ID; analysis date; source commit/hash if available; `n`; risk-class definitions; metric definitions; approved caveats | Results-version dropdown; “About this study” popover | **Include.** No raw notebook links or secrets. |

The overview must not include PCA/K-Means, raw emotion-frequency charts, repeated-session trend charts, calibration charts, or any other exploratory result merely because a file exists.

## 4. Objective 1 — Mental health and academic performance

| ID | Visualization | Evidence purpose | Source/status | Required fields | Interactions | Decision |
|---|---|---|---|---|---|---|
| O1-01 | Mental-health risk vs academic-performance risk relationship plot; regression line and 95% CI | Shows direction/strength of association; supports O1 | `df.mental_health_mean`, `df.academic_performance_mean`; existing `Figure_5_2_Mental_Health_Academic_Performance.png`. **Statistics checked:** n=626 sessions, Pearson r=0.351940, p≈1.085278e-19, slope≈0.31921, intercept≈1.824, R²≈0.12386, slope 95% CI [0.25247, 0.38595]. | For static rendering: approved PNG plus metadata. For browser interactivity: **pre-binned/hexbin counts**, regression line/CI points and aggregate count; never ship 626 row-level records. | Hover on bin → count in bin; “show method” popover; download approved figure | **Core; values validated.** Preserve note that association does not imply causation. |
| O1-02 | Correlation heatmap of approved category-level constructs | Shows relationships among variables relevant to O1 | Existing correlation analysis; exact final variable list and matrix should be exported/checked before publish. | `row_variable`, `column_variable`, Pearson/Spearman method, correlation coefficient, optional p-value, pairwise n, version | Metric selector only if both methods were actually computed; hover shows r and n | **Core; payload pending final matrix export.** Do not fill cells with mock values. |
| O1-03 | Multiple-regression coefficient/forest plot and compact table for Q1–Q5, Q15–Q18 predicting mean Q6–Q9 outcome | Multivariable evidence for O1 | Previously checked OLS: n=626; R²=0.230353; adjusted R²=0.219108; F=20.485170; overall p≈2.6191e-30. Coefficients/CI/p-value table is available from analysis notes, but must be exported as one frozen table from notebook. | Per predictor: question ID/text; coefficient; robust/classical SE used; 95% CI low/high; p-value; coding direction; target definition; model R²/adjusted R²/n | Hover on coefficient → β/CI/p; toggle coefficient table/plot | **Core; freeze the precise final coefficient table in the artifact package before UI.** Higher scores are intended risk-oriented after reverse coding; explain conditional association, not causation. |
| O1-04 | Mental-health factor means/distribution | Descriptive support for O1 | Questionnaire-item/construct summary in notebook; standalone values/figure not yet audited in this validation pass | factor key/label; mean; dispersion (SD/IQR if calculated); denominator; question mapping | Hover; select summary statistic only when available | **Supporting. Include only after values are validated; not a substitute for O1 inference.** |

## 5. Objective 2 — Academic pressure and mental health

| ID | Visualization | Evidence purpose | Source/status | Required fields | Interactions | Decision |
|---|---|---|---|---|---|---|
| O2-01 | Mean scores for academic-pressure questions Q10–Q14 | Identifies measured pressure dimensions | Scored items Q10–Q14 / category summary. Figure/value set still needs a final export check. | question ID/text; score mean; SD or CI if available; denominator; reverse-scoring status | Hover question → mean and uncertainty; optional category label | **Core descriptive; export/check values before publishing.** |
| O2-02 | Academic pressure vs mental-health risk scatter/density relationship | Supports the pressure–mental-health association | `df.academic_pressure_mean`, `df.mental_health_mean`; research summary reports r≈0.591, n=626. Exact final p-value/regression info and visual export should be frozen from the notebook. | Aggregate hexbin/bin counts; fitted line/CI; correlation; p-value; n; exact score definitions | Hover bin → count; show/hide regression line/CI | **Core; result needs final value/export confirmation.** Use binned data or a verified static artifact, not raw session rows. |
| O2-03 | Academic-pressure/mental-health correlation heatmap (Q10–Q14 against selected mental-health items) | Shows which pressure items relate to selected mental-health items | Intended item-level heatmap covers Q10–Q14 and selected Q1, Q2, Q17, Q15, Q4; output file was not present in the later 17-file figure inventory. | row question ID/text; column question ID/text; r; p-value if computed; pairwise n; correlation method | Hover cell → correlation/p/n; filter to approved item subsets only | **Core; regenerate/export from the final correlation table; do not use invented cell values.** |
| O2-04 | Regression coefficients for academic-pressure factors predicting mental-health risk | Estimates adjusted/predictive associations for O2 | Existing analysis summary reports n=626, R²≈0.40656, adjusted R²≈0.40178. Exact model formula and coefficient table need to be exported from the final notebook cell. | predictor labels; coefficient; CI; p-value; model formula/target; n; R²; adjusted R² | Hover coefficient; table/plot toggle | **Core; values/source formula need final export check.** Do not infer coefficient labels from a mockup. |
| O2-05 | Mental-health score distribution by academic-pressure category (box plot) | Describes variation across predefined pressure groups | Reported group sizes: Low 92, Moderate 334, High 200 (n=626); confirm current thresholds/category mapping when exporting. | pressure group; count; median; Q1/Q3; whisker convention; mean if shown; mental-health score definition; thresholds | Hover box summary; group selector only across the three pre-defined categories | **Supporting. Include only after thresholds and group counts are confirmed against final scoring code.** |

## 6. Objective 3 — External factors and moderation

| ID | Visualization | Evidence purpose | Source/status | Required fields | Interactions | Decision |
|---|---|---|---|---|---|---|
| O3-01 | Moderation interaction-coefficient forest plot and table | Direct evidence whether external factors modify the mental-health–academic-performance relationship | **Corrected final model results checked:** mental-health composite `(5*mental_health_mean + 4*mental_health_reaction_mean)/9`; outcome `academic_performance_mean`; HC3 robust SE; mean-centred moderators; Q21 social-support scoring corrected temporarily to raw score for the final analysis. | Moderator; interaction β; robust SE; 95% CI low/high; raw p; Holm-adjusted p; significance-after-adjustment flag; n=626; model spec ID | Hover gives β/CI/raw p/Holm p; sort by Holm p or coefficient; no per-student filtering | **Core; validated result table.** All four interactions are not significant after Holm correction. Behavioral interaction: raw p≈0.014343, Holm p≈0.05737. Others have Holm p=1.000. |
| O3-02 | External-factor mean score chart (social support, lifestyle, protective factors, behavioral) | Describes moderators studied | Category-level means exist; final visual/source table not fully audited | factor; mean; SD/CI if available; n; precise score direction | Hover values; do not imply higher always means “better” unless coding confirms direction | **Supporting; validate final summary table before publishing.** |
| O3-03 | Selectable interaction plot for each moderator from the corrected final model | Visualizes modeled relationship by moderator level | Older Social Support/Sleep/Physical Activity plots may use a different ad-hoc specification. **Corrected-model plots have not yet been validated.** | model prediction grid; centered mental-health value; moderator values/quantiles; predicted academic outcome; confidence band; model ID; corrected moderator construction | Moderator dropdown; Low/Medium/High only at pre-defined percentiles; clear “interaction not significant after Holm correction” annotation | **Optional after regeneration from the corrected model. Do not use old interaction plots as final evidence.** |

## 7. Objective 4 — Hybrid predictive framework

The academic-performance model is the first fully checked ML task in this inventory. All shown values below refer to the same **94-observation held-out academic test set**. Do not call these 94 observations “94 unique students” until that is verified independently.

| ID | Visualization | Evidence purpose | Source/status | Required fields | Interactions | Decision |
|---|---|---|---|---|---|---|
| O4-01 | Model comparison grouped bar chart plus numeric metric table | Compares ANN, XGBoost, Hybrid on the same test set | **Validated:** ANN accuracy 0.8085, Macro F1 0.7781, macro-average ROC-curve area 0.947087; XGBoost 0.8298, 0.8085, 0.921667; Hybrid 0.8298, 0.7855, 0.923343. n=94. | model; outcome key=`academic_performance_risk`; split=`held_out_test`; accuracy; macro F1; ROC-curve AUC definition; n; source version | Select metric to emphasise; hover shows exact value; model selector is mirrored to related plots | **Core; validated.** Label AUC method specifically as area under plotted macro-average ROC curve. Do not mix with another multiclass AUC averaging convention. |
| O4-02 | Hybrid confusion matrix | Shows class-specific correct/incorrect predictions | **Validated:** 94 observations; 78 correct; accuracy=0.829787. Source class order in notebook: High, Low, Moderate. Source matrix in that order: `[[11,0,2],[0,11,6],[3,5,56]]`. | actual class; predicted class; count; canonical order; n; accuracy; test split; model/version | Hover each cell; optional row-normalized view in addition to raw counts | **Core; validated.** UI canonical order should be Low, Moderate, High; re-order rows/columns consistently and assert trace=78, total=94. |
| O4-03 | Multiclass macro-average ROC curves: ANN, XGBoost, Hybrid | Compares discrimination over thresholds | **Validated visual and saved test probabilities:** ANN macro-average curve AUC=0.947087; XGBoost=0.921667; Hybrid=0.923343. n=94. | model; FPR/TPR points from approved macro-average curve; curve AUC; class order and averaging algorithm; n; evaluation split | Toggle curves; hover curve points if supported; always show random baseline | **Core; validated.** Use the same AUC definition and probability-column mapping as O4-01. |
| O4-04 | SHAP global importance — group contribution + top original engineered features | Explains which model inputs contribute most in magnitude | `academic_shap_df` shape 103×2 and `academic_shap_values` shape 94×103×3. Group totals recalculated consistently from `academic_shap_df`: ANN embeddings 4.284556 (99.328819%); original engineered features 0.028951 (0.671181%). Top engineered features include `fear_freq` (0.004293), `behavioral_mean` (0.004079), `fear_confidence_weighted_freq` (0.002128). **Exact underlying model/run and evaluation split still need provenance confirmation.** | feature/group; mean absolute SHAP; group sum; percent of total; SHAP output class/aggregation; feature naming map; model ID; split ID; n; SHAP algorithm/summary definition | Toggle groups/features; select top 10/12/20 only after approval; tooltip defines mean absolute SHAP | **Conditional. Keep off the production dashboard until SHAP provenance and model identity are confirmed.** State that 99.33% is share of summed SHAP importance, not share of accuracy explained. |
| O4-05 | Separate mental-health-risk classifier performance | If the Chapter 5 summary retains the separate mental-health model, show it without conflating it with academic-risk prediction | Older figures report mental-health model metrics, but current evaluation outputs and older figures have inconsistencies; it has not passed the same final test-set reconciliation as academic-risk outputs. | Same fields as O4-01 to O4-03, separate `outcome_key=mental_health_risk`, own split/model IDs | Outcome selector only after approval; cannot share academic values | **Conditional/deferred until metrics, confusion matrix, ROC probabilities and split are reconciled.** |
| O4-06 | Calibration/ablation plots | Additional checks of reliability and hybrid contribution | Existing files are present, but their source, split and numerical consistency were not yet validated. | calibration bins or ablation methods/metrics; sample size; split; baseline and hybrid metrics | Calibration/ablation selector only after validation | **Exclude from v1 until validated and explicitly tied to the predictive objective.** |

### Frozen academic test-set comparison payload

| Model | Accuracy | Macro F1 | Area under plotted macro-average ROC curve | n |
|---|---:|---:|---:|---:|
| ANN | 0.8085 | 0.7781 | 0.947087 | 94 |
| XGBoost | 0.8298 | 0.8085 | 0.921667 | 94 |
| Hybrid ANN–XGBoost | 0.8298 | 0.7855 | 0.923343 | 94 |

The summary must not claim Hybrid is best on all metrics. XGBoost shares the highest accuracy and has the highest Macro F1; ANN has the highest area under the plotted macro-average ROC curve in this test evaluation.

## 8. Objective 5 — Institutional support recommendations

| ID | Visualization/component | Evidence purpose | Source/status | Required fields | Interactions | Decision |
|---|---|---|---|---|---|---|
| O5-01 | Evidence-to-support mapping table | Transparently maps observed research findings to *potential* institutional support options | Derived from final results and Chapter 5 discussion. The mapping is an interpretation/recommendation, not a tested treatment effect. | result/finding ID; evidence summary; source objective; uncertainty/limitation; possible support response; note “not evaluated as intervention” | Filter by research objective/support theme; no student-level records | **Core, clearly labelled as proposed implications.** Every evidence row must link to an approved result ID. |
| O5-02 | Proposed institutional support framework diagram | Shows pathway from questionnaire processing → feature engineering → statistical/ML analysis → explainability → institutional consideration of support | Conceptual research framework described in Chapter 5; not an empirical graph | stage ID; stage label; input/output descriptions; governance/privacy note; link to evidence source | Click/hover stage for explanation; no live individual-risk prediction | **Core conceptual visual. Mark “proposed framework” rather than a proven intervention pipeline.** |
| O5-03 | Support-related factor score summary | Context for support discussion using social support, lifestyle, protective and behavioral features | Final category score table needs validation; no coded Q37–Q39 thematic result dataset currently available | factor label; approved mean/uncertainty; definition; item mapping; n | Hover with definition | **Optional once validated. Do not label as prevalence of “need” unless a valid threshold supports that claim.** |
| O5-04 | Open-text theme frequency chart | Could represent coded Q37–Q39 themes if completed | A coded and validated theme-frequency dataset is not currently available in the Chapter 5 source | coded theme; frequency; denominator; coding protocol; inter-rater process if applicable | Theme filter | **Exclude from v1. Do not invent themes or counts.** |

## 9. Explicit exclusions from version 1

| Candidate output | Decision | Reason |
|---|---|---|
| PCA/K-Means student-profile scatter plot | Exclude | Not directly mapped to one of the five stated objectives in the approved dashboard scope. |
| Longitudinal/repeated-session changes chart | Exclude from core | Small repeated-session subgroup (15 participants with multiple valid sessions) and not a core stated objective. Can be reconsidered only if formally retained in final Chapter 5. |
| General webcam emotion-frequency visualisations | Exclude from core | They do not independently establish the five main objectives and risk distracting from hypothesis evidence. |
| Old duplicate confusion matrices / ROC comparisons | Exclude | May use another outcome, split, model run, or metric definition; use only the approved artifact for each chart ID. |
| Old sleep/physical-activity moderation plots | Exclude until regenerated | Do not match the corrected final moderation specification established for O3. |
| Uncoded Q37–Q39 themes | Exclude | No supported theme-frequency data. |
| Identifiable rows, student drill-downs, raw questionnaire text, per-session vectors | Prohibited | Not needed for this aggregate research dashboard and increase privacy risk. |
| Static images under `frontend/public/` as a store for private research payloads | Prohibited | Publicly served assets are not an authorization boundary. Store/serve approved results through private storage and authenticated backend APIs. |

## 10. Cross-cutting interactive controls

| Control | Scope | Requirements |
|---|---|---|
| Results version selector | Global | Every page shows the same approved release/version; new release changes data and metadata together. |
| Objective tabs/cards | Global | Open Overview or one of Objectives 1–5; detailed views remain separate from operational `/admin/analytics`. |
| Outcome/model selector | Objective 4 only | Academic-risk task available now; mental-health task remains disabled/hidden until separately validated. |
| Metric selector | Objective 4 comparison | Accuracy, Macro F1, macro-average ROC curve AUC; define each metric in a tooltip. |
| Correlation method selector | Objectives 1–2 | Expose only methods actually exported and validated; otherwise use one fixed Pearson matrix. |
| Moderator selector | Objective 3 | Social support, lifestyle, protective, behavioral; display both raw and Holm-adjusted p-values. |
| Chart tooltips | All interactive charts | Explain value, units, sample size, version, and whether uncertainty is shown. No raw IDs. |
| Figure export | Approved charts only | Download the approved figure or aggregate rendition and include result/version metadata; never export raw points or records. |
| Empty/loading/error states | All data pages | Explicit “No approved release available” message; never silently show sample/demo values. |

## 11. Data-package/API contract required for Cursor

Each dashboard release should be a versioned, aggregate-only package. Recommended envelope:

```json
{
  "schema_version": "1.0",
  "release_id": "approved-release-id",
  "display_label": "Final Chapter 5 analysis",
  "published_at": "ISO-8601 timestamp",
  "analysis_version": "source revision or hash",
  "dataset": {
    "unique_participants": 611,
    "assessment_sessions": 626,
    "question_count": 39,
    "likert_question_count": 36,
    "open_text_question_count": 3
  },
  "risk_classes": ["Low Risk", "Moderate Risk", "High Risk"],
  "metric_definitions": {},
  "charts": {},
  "caveats": []
}
```

The above is a schema illustration, not the complete or publishable result payload. Values must be reconciled with the approved source export before insertion.

Requirements for the API/UI contract:

- `GET /admin/research/latest` returns the latest approved aggregate release.
- `GET /admin/research/versions/{id}` returns one approved release.
- Both endpoints must independently enforce `require_admin` and validate output through strict Pydantic models.
- Store approved release JSON in private database tables or equivalent private storage. Do not serve private result packages from the Vite public directory or directly from browser Supabase queries.
- Add TypeScript types matching the Pydantic schema; chart components consume typed chart data, never database rows.
- Add schema/consistency checks before a result version can be marked active.
- A result update creates a new version; do not silently overwrite historical analysis.
- Each chart payload should include: chart ID, objective ID, chart type, source analysis ID, validation status, sample size, evaluation split if ML, axis/series labels, metric-definition ID, and interpretation/limitations.
- Use a threshold/small-group suppression policy before enabling any cohort or group filter. Until that policy is agreed, only show the fixed aggregate cohort and pre-approved results.

### Suggested chart payload field patterns

- **Metric row:** `model`, `outcome`, `split`, `accuracy`, `macro_f1`, `roc_curve_auc`, `n`, `metric_definition_id`.
- **Correlation cell:** `row_feature`, `column_feature`, `r`, `p_value` if computed, `n`, `method`.
- **Coefficient:** `term`, `coefficient`, `ci_low`, `ci_high`, `p_value`, `adjusted_p_value` if relevant, `model_id`, `n`.
- **Confusion matrix:** `actual_class`, `predicted_class`, `count`, `class_order`, `model_id`, `split`, `n`.
- **ROC curve:** `model`, `fpr`, `tpr`, `area_under_macro_curve`, `class_order`, `split`, `n`, `method_id`.
- **SHAP:** `feature_key`, `feature_label`, `feature_group`, `mean_abs_shap`, `group_share_percent`, `model_id`, `split`, `shap_method`, `n`, provenance status.
- **Factor score:** `factor_key`, `label`, `mean`, `sd`/`ci_low`/`ci_high` when computed, `n`, `score_direction`, `question_ids`.
- **Support mapping:** `finding_id`, `objective_id`, `evidence_summary`, `limitation`, `potential_support_action`, `is_intervention_effect_evaluated=false`.

## 12. Required consistency/security tests

Before any release is publishable:

1. KPI counts equal the validated manifest and source export.
2. Question-type counts sum to 39 (36 Likert + 3 open-text).
3. Scatter/correlation/regression summaries refer to the same dataset version and n.
4. O3 coefficient values, confidence intervals, raw p-values and Holm p-values come from the corrected final model.
5. O4 comparison metrics, confusion matrix and ROC curves all use the same held-out academic test set and class mapping.
6. For O4 confusion matrix: sum of cells = 94; trace = 78; accuracy = 78/94 = 0.829787.
7. For O4 test-set model comparison: ANN (0.8085 accuracy, 0.7781 Macro F1, 0.947087 macro-average ROC-curve AUC); XGBoost (0.8298, 0.8085, 0.921667); Hybrid (0.8298, 0.7855, 0.923343).
8. ROC curve AUC method is the same in chart and comparison table; do not mix it with another multiclass averaging convention.
9. SHAP package cannot be published until the exact model, run, split, class aggregation and feature map are confirmed.
10. Mental-health model remains unavailable until its metrics, probabilities, matrix and evaluation split reconcile.
11. No response contains `user_id`, `participant_id`, `session_id`, email, name, `answer_text`, raw row-level predictions, or individual feature vectors.
12. Unauthorized requests return 401/403; an admin request returns only an approved aggregate schema. No demo user is treated as API-authorized without a real valid token.
13. Empty/unpublished version shows an explicit empty state, never a fabricated sample graph.

## 13. Implementation sequence after the user approves

1. Freeze this chart inventory and confirm the few pending source decisions.
2. Export the approved, de-identified aggregate results from `phd-ml-research` and validate their schema/hashes outside the browser.
3. Confirm live Supabase schema/RLS, `ADMIN_EMAILS`, CORS and deployment configuration without exposing secrets.
4. Define Pydantic response schemas and TypeScript types; add tests before UI components.
5. Add the separate `/admin/research` route/sidebar link, keeping `/admin/analytics` operational.
6. Implement Overview and objective pages with loading/error/empty states.
7. Add charts only from approved payloads; no mock values in the production UI.
8. Validate privacy/access control, visual consistency, metric reproducibility and responsive layout.
9. Publish a version only after consistency tests pass.

## 14. Decisions still required before coding

- Confirm live Supabase tables and deployed RLS policies; repository files alone do not verify production RLS.
- Confirm `ADMIN_EMAILS` and `ALLOWED_ORIGINS` configuration by variable **names/status only**; never share values or keys.
- Confirm whether mental-health-risk ML remains in the final Chapter 5 results and, if so, reconcile it as a separate task.
- Confirm the final SHAP provenance for the academic hybrid model.
- Agree a minimum group-size suppression policy before adding cohort filters.
- Decide whether figure download should use backend-generated PNGs only or include aggregate CSV downloads.
- Decide manual publishing vs a later trusted CI publishing process.

**Scope guard:** This document is a planning/specification artifact only. It does not authorize Cursor to modify the MHA repository, install dependencies, alter Supabase, or deploy anything. Implementation should begin only after the user has reviewed and approved the final source decisions.
