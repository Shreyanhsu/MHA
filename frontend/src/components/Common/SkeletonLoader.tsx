import React from "react";
import { classNames } from "@/utils/classNames";

interface SkeletonLoaderProps {
  variant?: "text" | "card" | "chart" | "avatar" | "button";
  width?: string;
  height?: string;
  className?: string;
  count?: number;
}

export function SkeletonLoader({
  variant = "text",
  width,
  height,
  className,
  count = 1,
}: SkeletonLoaderProps) {
  const baseClasses = "animate-pulse bg-gradient-to-r from-gray-200 via-gray-300 to-gray-200 bg-[length:200%_100%] rounded";
  
  const variantClasses = {
    text: "h-4 w-full rounded",
    card: "h-32 w-full rounded-2xl",
    chart: "h-64 w-full rounded-2xl",
    avatar: "h-12 w-12 rounded-full",
    button: "h-10 w-24 rounded",
  };

  const skeletonClass = classNames(
    baseClasses,
    variantClasses[variant],
    className
  );

  const style: React.CSSProperties = {
    width: width || undefined,
    height: height || undefined,
    animation: "shimmer 2s infinite linear",
  };

  if (count === 1) {
    return <div className={skeletonClass} style={style} />;
  }

  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={skeletonClass} style={style} />
      ))}
    </div>
  );
}

// Preset skeleton patterns for common use cases
export function ProfileSkeleton() {
  return (
    <div className="rounded-2xl bg-white/30 backdrop-blur-md border border-white/40 p-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <SkeletonLoader variant="text" width="60px" height="14px" />
            <SkeletonLoader variant="text" width="140px" height="20px" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AssessmentCardSkeleton() {
  return (
    <div className="rounded-2xl bg-white/30 backdrop-blur-md border border-white/40 p-6">
      <div className="flex items-center justify-between mb-4">
        <SkeletonLoader variant="text" width="120px" height="20px" />
        <SkeletonLoader variant="button" width="80px" />
      </div>
      <div className="space-y-3">
        <SkeletonLoader variant="text" width="100%" />
        <SkeletonLoader variant="text" width="80%" />
        <SkeletonLoader variant="text" width="60%" />
      </div>
    </div>
  );
}

export function ChartSkeleton() {
  return (
    <div className="rounded-2xl bg-white/30 backdrop-blur-md border border-white/40 p-6">
      <SkeletonLoader variant="text" width="150px" height="18px" className="mb-4" />
      <SkeletonLoader variant="chart" />
    </div>
  );
}

export function ResultsPageSkeleton() {
  return (
    <div className="py-12 max-w-5xl mx-auto px-4">
      {/* Header */}
      <div className="mb-10">
        <SkeletonLoader variant="text" width="300px" height="36px" className="mb-2" />
        <SkeletonLoader variant="text" width="200px" height="16px" />
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="rounded-2xl bg-white/40 backdrop-blur-md border border-white/50 p-6">
            <SkeletonLoader variant="text" width="100px" height="12px" className="mb-3" />
            <SkeletonLoader variant="text" width="80px" height="48px" className="mb-3" />
            <SkeletonLoader variant="text" width="100%" height="14px" />
          </div>
        ))}
      </div>

      {/* Score Gauge */}
      <div className="mb-14">
        <SkeletonLoader variant="chart" height="300px" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartSkeleton />
        <ChartSkeleton />
      </div>
    </div>
  );
}
