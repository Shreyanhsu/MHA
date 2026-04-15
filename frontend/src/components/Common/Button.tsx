import React from "react";
import { classNames } from "@/utils/classNames";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md" | "lg";
};

export function Button({
  children,
  variant = "primary",
  size = "md",
  className,
  ...props
}: ButtonProps) {
  const sizeClasses = {
    sm: "px-3 py-1.5 text-sm",
    md: "px-4 py-2",
    lg: "px-6 py-3 text-lg",
  };

  return (
    <button
      {...props}
      className={classNames(
        "rounded font-medium transition",
        sizeClasses[size],
        variant === "primary" &&
          "bg-teal-600 text-white hover:bg-teal-700 disabled:opacity-50",
        variant === "secondary" &&
          "bg-gray-200 text-gray-800 hover:bg-gray-300 disabled:opacity-50",
        variant === "ghost" &&
          "bg-transparent border-2 hover:bg-opacity-10 disabled:opacity-50",
        className
      )}
    >
      {children}
    </button>
  );
}
