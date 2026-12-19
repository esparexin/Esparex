import React from 'react';
import { Button } from '@esparex/ui';
import { ActiveSubscriptionCard } from '../cards/ActiveSubscriptionCard';
import { WalletOverviewCard } from '../cards/WalletOverviewCard';
import { CreditLedgerHistoryCard } from '../cards/CreditLedgerHistoryCard';
import { RecentPaymentsCard } from '../cards/RecentPaymentsCard';
import { PlanPurchaseDialog } from '../dialogs/PlanPurchaseDialog';
import { BuyPlansSection } from './BuyPlansSection';
import { formatPrice } from '@/lib/formatters';
import { type PlansTabProps, usePlanDashboard } from './usePlanDashboard';
import { renderPlanOverview } from './RenderPlanOverview';

export const PlansTab: React.FC<PlansTabProps> = (...args: Parameters<typeof usePlanDashboard>) => {
    const planDashboardState = usePlanDashboard(...args);
    const {
        dynamicPlans, currentPlan, initialTab, activeTab, historyFilter, dialogSelectedPlan,
        setDialogSelectedPlan, isPurchaseDialogOpen, setIsPurchaseDialogOpen, dashboardData, isLoading,
        isError, refetch, handleTabSwitch, handleNavigateToHistory,
    } = planDashboardState;

  return (
    <div className="w-full space-y-4 sm:space-y-6">
      {/* Clean Underline Sub-Tabs (Esparex Design System SSOT) */}
      {initialTab !== 'BUY_PLANS' && (
        renderPlanOverview(planDashboardState)
      )}

      {/* Loading Skeletons */}
      {isLoading && (activeTab !== 'BUY_PLANS' || !dynamicPlans.length) && (
        <div role="status" aria-label="Loading plans and wallet" className="space-y-4 animate-pulse">
          <div className="h-32 bg-muted rounded-xl" />
          <div className="h-40 bg-muted rounded-xl" />
        </div>
      )}

      {/* Error Boundary Banner */}
      {isError && (
        <div role="alert" className="bg-destructive/10 text-destructive p-4 rounded-xl text-body flex items-center justify-between border border-destructive/20">
          <span>Unable to load live plans and wallet data. Please refresh or try again later.</span>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => void refetch()}
            className="h-11 md:h-8 px-3 rounded-lg text-caption font-semibold cursor-pointer"
          >
            Retry
          </Button>
        </div>
      )}

      {/* TAB 1: CONSOLIDATED PLAN & ALLOWANCES OVERVIEW */}
      {activeTab === 'OVERVIEW' && !isLoading && !isError && (
        <div id="panel-overview" role="tabpanel" aria-labelledby="tab-overview" className="flex flex-col gap-3 sm:gap-4">
          <ActiveSubscriptionCard
            subscription={dashboardData?.subscription ?? null}
            nextMonthlyResetDate={dashboardData?.wallet?.nextMonthlyResetDate}
            onBrowsePlans={() => handleTabSwitch('BUY_PLANS')}
          />
          {dashboardData?.wallet && (
            <WalletOverviewCard
              wallet={dashboardData.wallet}
              creditPacks={dashboardData.creditPacks ?? []}
              onNavigateToHistory={handleNavigateToHistory}
            />
          )}
        </div>
      )}

      {/* TAB 2: DE-BOXED CREDIT HISTORY WITH DYNAMIC FILTERS */}
      {activeTab === 'CREDIT_HISTORY' && !isLoading && !isError && (
        <div id="panel-credit-history" role="tabpanel" aria-labelledby="tab-credit-history" className="flex flex-col gap-3 sm:gap-4">
          <CreditLedgerHistoryCard
            creditPacks={dashboardData?.creditPacks || []}
            initialFilter={historyFilter}
          />
        </div>
      )}

      {/* TAB 3: INVOICES & PAYMENT HISTORY */}
      {activeTab === 'INVOICES' && !isLoading && !isError && (
        <div id="panel-invoices" role="tabpanel" aria-labelledby="tab-invoices" className="flex flex-col gap-3 sm:gap-4">
          <RecentPaymentsCard
            payments={dashboardData?.recentPayments || []}
            onBrowsePlans={() => handleTabSwitch('BUY_PLANS')}
          />
        </div>
      )}

      {/* TAB 3: BUY PLANS & TOP-UPS (Mobile-First Category Pills Navigation) */}
      {activeTab === 'BUY_PLANS' && (dynamicPlans.length > 0 || (!isLoading && !isError)) && (
        <BuyPlansSection
          dynamicPlans={dynamicPlans}
          currentPlan={currentPlan}
          onSelectPlan={(plan) => {
            setDialogSelectedPlan(plan.id);
            setIsPurchaseDialogOpen(true);
          }}
        />
      )}

      {/* Plan Purchase Confirmation Dialog */}
      <PlanPurchaseDialog
        open={isPurchaseDialogOpen}
        onOpenChange={setIsPurchaseDialogOpen}
        selectedPlan={dialogSelectedPlan}
        plans={dynamicPlans.map((p) => ({
          id: p.id,
          name: p.name,
          type: p.type,
          features: p.features || [],
          price: p.price,
        }))}
        formatCurrency={formatPrice}
      />
    </div>
  );
}
