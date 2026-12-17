"use client";
import { Button } from "@esparex/ui";
import { SavedSearchesListSection } from "./SavedSearchesListSection";
import { type SmartAlertRulesSectionProps, prepareAlertRules } from './prepareAlertRules';
import { renderAlertRules } from './RenderAlertRules';

export { type SmartAlertRulesSectionProps } from './prepareAlertRules';
export function SmartAlertRulesSection(props: SmartAlertRulesSectionProps) {
    const prepareAlertRulesState = prepareAlertRules(props);
    const { smartAlerts, savedSearches, handleDeleteSavedSearch, setActiveTab, isAtSlotLimit } = prepareAlertRulesState;

    return (
        <div className="space-y-5">
            {smartAlerts.length === 0 ? (
                <div className="flex flex-col items-center justify-center p-8 sm:p-12 rounded-2xl border border-dashed border-border bg-card text-center space-y-1.5">
                    <h4 className="font-semibold text-body-lg text-foreground">No alerts yet</h4>
                    <p className="text-caption text-foreground-secondary max-w-sm mx-auto">
                        Get notified immediately when matching items are posted.
                    </p>
                </div>
            ) : (
                renderAlertRules(prepareAlertRulesState)
            )}

            {/* Upgrade Banner (Visible only when all available alert slots are consumed) */}
            {isAtSlotLimit && (
                <div className="bg-primary/5 border border-primary/20 rounded-2xl p-3.5 sm:p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                        <h4 className="font-semibold text-body text-foreground">Need more alerts?</h4>
                        <p className="text-caption text-foreground-secondary truncate">Upgrade your plan for additional slots.</p>
                    </div>
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="border-primary/30 text-primary hover:bg-primary/10 font-semibold text-caption h-8 px-3 rounded-lg shrink-0 whitespace-nowrap cursor-pointer"
                        onClick={() => setActiveTab("buyplans")}
                    >
                        Upgrade
                    </Button>
                </div>
            )}

            {/* Saved Searches Section */}
            <div className="pt-2">
                <SavedSearchesListSection
                    savedSearches={savedSearches}
                    handleDeleteSavedSearch={handleDeleteSavedSearch}
                />
            </div>
        </div>
    );
}
