import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { Container } from "@/components/design/Container";

export interface PageSectionProps extends HTMLAttributes<HTMLElement> {
  containerClassName?: string;
  tone?: "default" | "muted" | "navy";
}

const toneClasses: Record<NonNullable<PageSectionProps["tone"]>, string> = {
  default: "bg-white",
  muted: "bg-slate-50",
  navy: "bg-navy-900 text-white",
};

export function PageSection({
  className,
  containerClassName,
  tone = "default",
  children,
  ...props
}: PageSectionProps) {
  return (
    <section className={cn("py-20", toneClasses[tone], className)} {...props}>
      <Container className={containerClassName}>{children}</Container>
    </section>
  );
}
