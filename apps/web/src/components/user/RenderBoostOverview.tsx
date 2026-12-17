"use client";
import { Zap, Sparkles } from "@esparex/ui";
import { useBoostDialogView } from './useBoostDialogView';

export function renderBoostOverview(boostDialogViewState: NonNullable<ReturnType<typeof useBoostDialogView>>) {
    const { activeCategory, setActiveCategory, spotlightCredits, topAdCredits } = boostDialogViewState;
    return (
        <div
          className="grid grid-cols-2 gap-2 p-1 bg-muted rounded-xl my-2"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === "SPOTLIGHT"}
            onClick={() => setActiveCategory("SPOTLIGHT")}
            className={`py-2 px-3 text-caption font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeCategory === "SPOTLIGHT"
                ? "bg-card text-warning shadow-sm"
                : "text-foreground-secondary hover:text-foreground"
            }`}
          >
            <Sparkles className="size-[theme(spacing[3.5])]" />
            Spotlight Ad
            {spotlightCredits > 0 && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full text-tiny bg-warning text-primary-foreground font-bold">
                {spotlightCredits}
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === "BOOST_AD"}
            onClick={() => setActiveCategory("BOOST_AD")}
            className={`py-2 px-3 text-caption font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
              activeCategory === "BOOST_AD"
                ? "bg-card text-link shadow-sm"
                : "text-foreground-secondary hover:text-foreground"
            }`}
          >
            <Zap className="size-[theme(spacing[3.5])] fill-current" />
            Top Ad
            {topAdCredits > 0 && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full text-tiny bg-link text-primary-foreground font-bold">
                {topAdCredits}
              </span>
            )}
          </button>
        </div>
    );
}
