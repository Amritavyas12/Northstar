import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface SectionHeadingProps extends HTMLAttributes<HTMLDivElement> {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  className,
  ...props
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3",
        align === "center" && "items-center text-center",
        className,
      )}
      {...props}
    >
      {eyebrow ? (
        <span className="text-sm font-semibold uppercase tracking-wide text-blue-500">
          {eyebrow}
        </span>
      ) : null}
      <h2 className="text-3xl font-semibold text-navy-900 sm:text-4xl">{title}</h2>
      {description ? (
        <p className="max-w-2xl text-lg text-slate-700">{description}</p>
      ) : null}
    </div>
  );
}
