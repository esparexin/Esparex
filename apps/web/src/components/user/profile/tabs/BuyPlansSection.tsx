import React, { useState } from 'react';
import { DynamicPlanCard } from '../cards/DynamicPlanCard';
import { PROFILE_PLAN_TYPES, type PlanCard } from '../types';

export interface BuyPlansSectionProps {
  dynamicPlans: PlanCard[];
  currentPlan: string;
  onSelectPlan: (plan: PlanCard) => void;
}

export const BuyPlansSection: React.FC<BuyPlansSectionProps> = ({
  dynamicPlans,
  currentPlan,
  onSelectPlan,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>(PROFILE_PLAN_TYPES[0]);

  const availableCategories = Array.from(
    new Set([
      ...dynamicPlans.map((p) => p.type).filter(Boolean),
      ...PROFILE_PLAN_TYPES,
    ])
  );

  const currentCategory = availableCategories.includes(selectedCategory)
    ? selectedCategory
    : availableCategories[0] || PROFILE_PLAN_TYPES[0];

  const filteredPlans = dynamicPlans.filter((plan) => plan.type === currentCategory);

  return (
    <div id="panel-buy-plans" role="region" aria-label="Available plans" className="flex flex-col gap-3 sm:gap-4">
      {/* Free-Flowing Category Filter Pills Bar */}
      <div className="py-1">
        <div
          className="flex items-center gap-2 flex-wrap"
          role="group"
          aria-label="Plan Categories"
        >
          {availableCategories.map((catType) => {
            const count = dynamicPlans.filter((p) => p.type === catType).length;
            const isSelected = currentCategory === catType;

            return (
              <button
                key={catType}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedCategory(catType)}
                className={`min-h-11 px-3.5 py-1.5 rounded-full text-caption font-semibold transition-colors whitespace-nowrap flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shrink-0 ${
                  isSelected
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'bg-card text-foreground-secondary hover:text-foreground hover:bg-muted border border-border shadow-sm'
                }`}
              >
                {catType} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Standardized Compact Package Cards Grid */}
      {filteredPlans.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPlans.map((plan) => (
            <DynamicPlanCard
              key={plan.id}
              plan={plan}
              isCurrent={currentPlan === plan.id}
              onSelect={onSelectPlan}
            />
          ))}
        </div>
      ) : (
        <div className="bg-card rounded-2xl p-8 border border-border text-center space-y-2 shadow-sm">
          <h4 className="text-body-lg font-semibold text-foreground">No Packages Available</h4>
          <p className="text-caption text-foreground-subtle">
            There are currently no active packages in the {currentCategory} category.
          </p>
        </div>
      )}
    </div>
  );
};
