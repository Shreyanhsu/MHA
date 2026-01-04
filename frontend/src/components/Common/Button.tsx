import React from "react";
import { classNames } from "@/utils/classNames";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary";
};

export function Button({
  children,
  variant = "primary",
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      className={classNames(
        "px-4 py-2 rounded font-medium transition",
        variant === "primary" &&
          "bg-teal-600 text-white hover:bg-teal-700 disabled:opacity-50",
        variant === "secondary" &&
          "bg-gray-200 text-gray-800 hover:bg-gray-300 disabled:opacity-50",
        className
      )}
    >
      {children}
    </button>
  );
}
