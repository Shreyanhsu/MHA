interface LoaderProps {
  fullScreen?: boolean;
  text?: string;
  size?: "sm" | "md" | "lg";
}

const SIZES = {
  sm: "h-5 w-5 border-2",
  md: "h-10 w-10 border-2",
  lg: "h-16 w-16 border-[3px]",
};

export function Loader({ fullScreen = false, text, size = "md" }: LoaderProps) {
  const spinner = (
    <div className="flex flex-col items-center gap-3">
      <div
        className={`animate-spin rounded-full border-gray-200 border-t-teal-500 ${SIZES[size]}`}
      />
      {text && (
        <p className="text-sm text-gray-500 animate-pulse tracking-wide">{text}</p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/70 backdrop-blur-sm">
        {spinner}
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-[300px]">
      {spinner}
    </div>
  );
}
