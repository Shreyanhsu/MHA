import type { ObjectiveId, ResearchRelease, ResearchValidationStatus } from "@/types/research";
import {
  DefinitionList,
  DetailsPanel,
  InfoNote,
  InsightNote,
  KpiStrip,
  SectionCard,
  StatusBadge,
} from "./ResearchUi";
import { formatInteger, formatPValue } from "./researchFormat";
import {
  GenericChartCard,
  ModelComparison,
  QuestionnaireComposition,
} from "./ResearchCharts";
import { resolveChartKind } from "./chartShapes";

interface ResearchOverviewProps {
  release: ResearchRelease;
  onOpenObjective: (objectiveId: Exclude<ObjectiveId, "0">) => void;
}

/** Order used when summarising how many objectives carry each status. */
const STATUS_LABELS: { status: ResearchValidationStatus; label: string }[] = [
  { status: "validated", label: "validated" },
  { status: "conditional", label: "conditional" },
  { status: "pending", label: "pending" },
  { status: "conceptual", label: "conceptual" },
  { status: "excluded", label: "excluded" },
];

export function ResearchOverview({ release, onOpenObjective }: ResearchOverviewProps) {
  const { dataset, overview } = release;
  const objectiveOne = release.objectives["1"] ?? null;
  const correlation = objectiveOne?.correlations[0] ?? null;
  const modelRows = release.objectives["4"]?.metric_rows ?? [];

  // Headline figures are read from the release itself — never hardcoded — so the
  // overview can never drift from the published payload.
  const kpis = [
    {
      label: "Unique participants",
      value: formatInteger(dataset.unique_participants),
    },
    {
      label: "Assessment sessions",
      value: formatInteger(dataset.assessment_sessions),
      hint: "Session/assessment records — not unique students",
    },
    {
      label: "Questionnaire items",
      value: formatInteger(dataset.question_count),
      hint: `${formatInteger(dataset.likert_question_count)} Likert · ${formatInteger(
        dataset.open_text_question_count,
      )} open-text`,
    },
    ...(correlation
      ? [
          {
            label: "Mental health ↔ academic performance",
            value: correlation.r.toFixed(3),
            hint: `Pearson r · p = ${formatPValue(correlation.p_value)}`,
          },
        ]
      : []),
  ];

  const statusSummary = STATUS_LABELS.filter(({ status }) =>
    overview.summary_cards.some((card) => card.validation_status === status),
  )
    .map(({ status, label }) => {
      const count = overview.summary_cards.filter(
        (card) => card.validation_status === status,
      ).length;
      return `${formatInteger(count)} ${label}`;
    })
    .join(" · ");

  // The overview KPI chart (OV-01) duplicates the KPI strip above, so it is not
  // rendered twice; every other overview chart keeps its own card.
  const overviewCharts = overview.charts.filter((chart) => {
    if (!chart.data) return true;
    return resolveChartKind(chart.data) !== "kpi_group";
  });

  return (
    <div className="space-y-5">
      {/* Executive header */}
      <div className="rounded-xl bg-gray-900 border border-gray-800 px-4 py-3.5">
        <p className="text-[11px] font-medium uppercase tracking-wider text-teal-400">
          Executive summary
        </p>
        <h2 className="text-lg font-bold text-white mt-0.5">Research overview</h2>
        <p className="text-xs text-gray-400 mt-2 max-w-3xl">
          Aggregate results for the {formatInteger(overview.summary_cards.length)} study
          objectives. Participant-level data, identifiers and individual assessment
          records are never displayed.
        </p>
      </div>

      <KpiStrip items={kpis} />

      {overview.summary_cards.length > 0 && (
        <InsightNote>
          {formatInteger(overview.summary_cards.length)} objectives summarised:{" "}
          {statusSummary}. Each card below keeps the validation status recorded in
          this release.
        </InsightNote>
      )}

      {/* Primary charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {modelRows.length > 0 && (
          <div className="xl:col-span-2">
            <ModelComparison rows={modelRows} />
          </div>
        )}
        {overviewCharts.map((chart) => (
          <div key={chart.chart_id}>
            <GenericChartCard envelope={chart} />
          </div>
        ))}
        <QuestionnaireComposition dataset={dataset} />
      </div>

      {/* Objective summary cards */}
      {overview.summary_cards.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-gray-300 mb-3">
            Objective summaries
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {overview.summary_cards.map((card) => (
              <button
                key={card.objective_id}
                type="button"
                onClick={() => onOpenObjective(card.objective_id)}
                className="text-left rounded-xl bg-gray-900 border border-gray-800 p-4 hover:border-teal-500/40 hover:bg-gray-900/80 transition-colors"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-gray-500">
                    Objective {card.objective_id}
                  </span>
                  <StatusBadge status={card.validation_status} />
                </div>
                <p className="text-sm text-gray-200">{card.headline}</p>
                {card.statistics.length > 0 && (
                  <ul className="mt-2 space-y-0.5 text-[11px] text-gray-400">
                    {card.statistics.map((statistic) => (
                      <li key={statistic} className="tabular-nums">
                        {statistic}
                      </li>
                    ))}
                  </ul>
                )}
                <span className="inline-block mt-3 text-[11px] text-teal-400">
                  Open objective board →
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Methods and reproducibility — collapsed by default */}
      <SectionCard
        title="Study methods and result version"
        subtitle="Reproducibility metadata, metric definitions and approved caveats"
      >
        <p className="text-xs text-gray-400">
          Full reproducibility metadata, the {formatInteger(Object.keys(release.metric_definitions).length)}{" "}
          metric definitions and the {formatInteger(release.caveats.length)} approved
          study caveats for this release.
        </p>
        <DetailsPanel title="Full methods metadata, metric definitions and approved caveats">
          <DefinitionList
            items={[
              { term: "Display label", definition: release.release.display_label },
              { term: "Release ID", definition: release.release.release_id },
              { term: "Schema version", definition: release.schema_version },
              { term: "Published", definition: release.release.published_at },
              {
                term: "Source identifier",
                definition: release.release.source_identifier ?? "Not supplied",
              },
              {
                term: "Source analysis version",
                definition: release.release.source_analysis_version ?? "Not supplied",
              },
              {
                term: "Risk-class order",
                definition: release.risk_classes.join(" → "),
              },
              {
                term: "Assessment unit",
                definition: dataset.assessment_unit,
              },
            ]}
          />

          {release.release.notes.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-medium text-gray-400 mb-1">Release notes</p>
              <ul className="list-disc list-inside space-y-0.5 text-xs text-gray-500">
                {release.release.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </div>
          )}

          {Object.keys(release.metric_definitions).length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-medium text-gray-400 mb-2">
                Metric definitions
              </p>
              <DefinitionList
                items={Object.entries(release.metric_definitions).map(
                  ([term, definition]) => ({ term, definition }),
                )}
              />
            </div>
          )}

          {release.caveats.length > 0 && (
            <div className="mt-4">
              <InfoNote>
                <p className="font-medium mb-1">Approved caveats</p>
                <ul className="list-disc list-inside space-y-0.5">
                  {release.caveats.map((caveat) => (
                    <li key={caveat}>{caveat}</li>
                  ))}
                </ul>
              </InfoNote>
            </div>
          )}
        </DetailsPanel>
      </SectionCard>
    </div>
  );
}
