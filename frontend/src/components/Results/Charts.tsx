import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Legend,
  Cell,
} from "recharts";

interface CategoryDataItem {
  category: string;
  label: string;
  average: number;
  pct: number;
}

interface EmotionLevelItem {
  emotion: string;
  label: string;
  intensity: "high" | "moderate" | "low";
  score: number;
  categoryLabel: string;
}

interface ChartsProps {
  categoryData: CategoryDataItem[];
  emotionLevels: EmotionLevelItem[];
  LIKERT_MAX: number;
}

const INTENSITY_COLORS: Record<string, string> = {
  high: "#dc2626",
  moderate: "#d97706",
  low: "#16a34a",
};

export default function Charts({ categoryData, emotionLevels, LIKERT_MAX }: ChartsProps) {
  return (
    <>
      {/* ── CATEGORY CHARTS ────────────────────────────────────────────────── */}
      {categoryData.length > 0 && (
        <div className="mt-14">
          <h2 className="text-2xl font-semibold text-gray-800 mb-1">Category Breakdown</h2>
          <p className="text-sm text-gray-500 mb-6">
            Average score per category on a {LIKERT_MAX}-point scale (higher = more stress)
          </p>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            {/* Bar Chart */}
            <div className="rounded-2xl bg-white/40 backdrop-blur-md border border-white/50 p-6">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-4">
                Bar Chart
              </p>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart
                  data={categoryData}
                  margin={{ top: 4, right: 8, left: -20, bottom: 60 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: "#6b7280" }}
                    angle={-35}
                    textAnchor="end"
                    interval={0}
                  />
                  <YAxis domain={[0, LIKERT_MAX]} tick={{ fontSize: 11, fill: "#6b7280" }} />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "12px",
                      border: "none",
                      background: "rgba(255,255,255,0.95)",
                    }}
                    formatter={(v) => [`${v}`, "Avg Score"]}
                  />
                  <Bar dataKey="average" fill="#0d9488" radius={[6, 6, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Radar Chart */}
            <div className="rounded-2xl bg-white/40 backdrop-blur-md border border-white/50 p-6">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-4">
                Radar Overview
              </p>
              <ResponsiveContainer width="100%" height={260}>
                <RadarChart
                  data={categoryData}
                  margin={{ top: 10, right: 20, bottom: 10, left: 20 }}
                >
                  <PolarGrid stroke="#e5e7eb" />
                  <PolarAngleAxis
                    dataKey="label"
                    tick={{ fontSize: 10, fill: "#6b7280" }}
                  />
                  <PolarRadiusAxis
                    angle={90}
                    domain={[0, LIKERT_MAX]}
                    tick={{ fontSize: 9, fill: "#9ca3af" }}
                    tickCount={3}
                  />
                  <Radar
                    name="Avg Score"
                    dataKey="average"
                    stroke="#0d9488"
                    fill="#0d9488"
                    fillOpacity={0.25}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, color: "#6b7280" }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* ── EMOTION LEVELS CHART (derived from answers) ────────────────────── */}
      {emotionLevels.length > 0 && (
        <div className="mt-14">
          <h2 className="text-2xl font-semibold text-gray-800 mb-1">Emotion Intensity</h2>
          <p className="text-sm text-gray-500 mb-6">
            Derived from your questionnaire responses (higher = more concern)
          </p>
          <div className="rounded-2xl bg-white/40 backdrop-blur-md border border-white/50 p-6">
            <ResponsiveContainer width="100%" height={Math.max(200, emotionLevels.length * 56)}>
              <BarChart
                data={emotionLevels}
                layout="vertical"
                margin={{ top: 4, right: 30, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, LIKERT_MAX]}
                  tick={{ fontSize: 11, fill: "#6b7280" }}
                  tickCount={6}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  tick={{ fontSize: 12, fill: "#374151" }}
                  width={110}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "none",
                    background: "rgba(255,255,255,0.95)",
                  }}
                  formatter={(v: any, _name: any, entry: any) => [
                    `${v} / ${LIKERT_MAX} (${entry?.payload?.intensity})`,
                    "Score",
                  ]}
                />
                <Bar dataKey="score" radius={[0, 6, 6, 0]} maxBarSize={32}>
                  {emotionLevels.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={INTENSITY_COLORS[entry.intensity] || "#6b7280"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>

            {/* Legend */}
            <div className="flex justify-center gap-6 mt-4">
              {Object.entries(INTENSITY_COLORS).map(([level, color]) => (
                <div key={level} className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} />
                  <span className="text-xs text-gray-600 capitalize">{level}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
