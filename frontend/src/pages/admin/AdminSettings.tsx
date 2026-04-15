import { useAuth } from "@/context/AuthContext";

export default function AdminSettings() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Settings</h1>
        <p className="text-sm text-gray-500 mt-1">Admin panel configuration</p>
      </div>

      {/* Admin Info */}
      <div className="rounded-xl bg-gray-900 border border-gray-800 p-6 space-y-4">
        <h3 className="text-sm font-semibold text-gray-300">Admin Account</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-gray-500 mb-1">Email</p>
            <p className="text-sm text-gray-200">{user?.email || "—"}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">Name</p>
            <p className="text-sm text-gray-200">{user?.full_name || "—"}</p>
          </div>
        </div>
      </div>

      {/* Platform Config */}
      <div className="rounded-xl bg-gray-900 border border-gray-800 p-6 space-y-4">
        <h3 className="text-sm font-semibold text-gray-300">Platform Configuration</h3>
        <div className="space-y-3">
          <SettingRow
            label="Admin Access"
            description="Admin emails are configured via the ADMIN_EMAILS environment variable on the backend."
          />
          <SettingRow
            label="Risk Threshold"
            description="Users with pressure_level = 'high' are automatically flagged. This is determined by assessment scoring logic."
          />
          <SettingRow
            label="Question Management"
            description="Questions can be added, edited, or deactivated from the Questions page. Deactivated questions are hidden from assessments."
          />
        </div>
      </div>

      {/* Danger Zone */}
      <div className="rounded-xl bg-gray-900 border border-red-500/20 p-6 space-y-4">
        <h3 className="text-sm font-semibold text-red-400">Danger Zone</h3>
        <p className="text-xs text-gray-500">
          Destructive actions require direct database access. Contact your system administrator for bulk data operations.
        </p>
      </div>
    </div>
  );
}

function SettingRow({
  label,
  description,
}: {
  label: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3 p-3 bg-gray-800/50 rounded-lg">
      <div className="w-5 h-5 rounded-full bg-teal-500/15 flex items-center justify-center shrink-0 mt-0.5">
        <span className="text-xs text-teal-400">i</span>
      </div>
      <div>
        <p className="text-sm text-gray-200 font-medium">{label}</p>
        <p className="text-xs text-gray-500 mt-0.5">{description}</p>
      </div>
    </div>
  );
}
