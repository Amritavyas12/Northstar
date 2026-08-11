import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Construction } from "lucide-react";
import { Card } from "@/components/design/Card";
import { SectionHeader } from "@/components/design/SectionHeader";
import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: LucideIcon;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon: Icon = Construction,
  action,
  className,
}: EmptyStateProps) {
  return (
    <Card className={cn("flex flex-col items-center gap-4 py-16 text-center", className)}>
      <Icon className="h-8 w-8 text-slate-500" aria-hidden="true" />
      <SectionHeader title={title} description={description} className="items-center text-center [&>div]:items-center" />
      {action}
    </Card>
  );
}
