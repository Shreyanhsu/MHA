interface ProfileInfoCardProps {
  label: string;
  value: string | number | null | undefined;
}

export function ProfileInfoCard({ label, value }: ProfileInfoCardProps) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-600 mb-1">
        {label}
      </label>
      <p className="text-gray-900">
        {value || "Not provided"}
      </p>
    </div>
  );
}
