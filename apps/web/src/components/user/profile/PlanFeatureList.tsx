import { CheckCircle2 } from "@esparex/ui";

import { cn } from "@/lib/utils";

interface PlanFeatureListProps {
  features: string[];
  className?: string;
  itemClassName?: string;
  iconClassName?: string;
  textClassName?: string;
}

export function PlanFeatureList({
  features,
  className,
  itemClassName,
  iconClassName,
  textClassName,
}: PlanFeatureListProps) {
  return (
    <ul className={cn("space-y-1.5", className)}>
      {features.map((feature, index) => (
        <li key={index} className={cn("flex items-start gap-2 text-caption", itemClassName)}>
          <CheckCircle2
            className={cn("mt-0.5 size-[theme(spacing[3.5])] flex-shrink-0 text-link", iconClassName)}
          />
          <span className={cn("text-foreground-tertiary", textClassName)}>{feature}</span>
        </li>
      ))}
    </ul>
  );
}
