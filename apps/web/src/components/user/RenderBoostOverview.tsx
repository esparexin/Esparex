"use client";
import { RadioGroup, RadioGroupItem } from "@esparex/ui";
import { useBoostDialogView } from './useBoostDialogView';

export function renderBoostOverview(boostDialogViewState: NonNullable<ReturnType<typeof useBoostDialogView>>) {
    const { activeCategory, setActiveCategory, spotlightCredits, topAdCredits } = boostDialogViewState;
    return (
        <RadioGroup
          aria-label="Promotion type"
          orientation="horizontal"
          value={activeCategory}
          onValueChange={value => {
            if (value === "SPOTLIGHT" || value === "BOOST_AD") setActiveCategory(value);
          }}
          className="grid-cols-2 gap-2 p-1 bg-muted rounded-xl my-2"
        >
          {([
            ["SPOTLIGHT", "Spotlight Ad", spotlightCredits],
            ["BOOST_AD", "Top Ad", topAdCredits],
          ] as const).map(([value, label, credits]) => (
            <label key={value} className={`flex min-h-11 cursor-pointer items-center justify-center gap-1 rounded-lg text-caption font-bold focus-within:ring-2 focus-within:ring-ring ${activeCategory === value ? "bg-card text-foreground shadow-sm" : "text-foreground-secondary"}`}>
              <RadioGroupItem value={value} className="shrink-0" />
              {label}
              {credits > 0 && (
                <span className="rounded-full bg-muted px-1 text-tiny text-foreground">
                  {credits}<span className="sr-only">{credits === 1 ? ' credit' : ' credits'}</span>
                </span>
              )}
            </label>
          ))}
        </RadioGroup>
    );
}
