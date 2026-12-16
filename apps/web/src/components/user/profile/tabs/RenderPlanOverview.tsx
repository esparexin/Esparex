import { usePlanDashboard } from './usePlanDashboard';

export function renderPlanOverview(planDashboardState: NonNullable<ReturnType<typeof usePlanDashboard>>) {
    const { activeTab, handleTabSwitch } = planDashboardState;
    return (
        <div className="flex gap-4 sm:gap-6 border-b border-border overflow-x-auto scrollbar-hide pb-px mb-1" role="tablist" aria-label="Wallet Navigation">
          <button
            id="tab-overview"
            role="tab"
            aria-selected={activeTab === 'OVERVIEW'}
            aria-controls="panel-overview"
            onClick={() => handleTabSwitch('OVERVIEW')}
            className={`pb-2.5 sm:pb-3 text-small sm:text-body font-semibold border-b-2 transition-colors -mb-px whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              activeTab === 'OVERVIEW'
                ? 'border-primary text-primary'
                : 'border-transparent text-foreground-secondary hover:text-primary'
            }`}
          >
            <span>Wallet & Balances</span>
          </button>

          <button
            id="tab-credit-history"
            role="tab"
            aria-selected={activeTab === 'CREDIT_HISTORY'}
            aria-controls="panel-credit-history"
            onClick={() => handleTabSwitch('CREDIT_HISTORY')}
            className={`pb-2.5 sm:pb-3 text-small sm:text-body font-semibold border-b-2 transition-colors -mb-px whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              activeTab === 'CREDIT_HISTORY'
                ? 'border-primary text-primary'
                : 'border-transparent text-foreground-secondary hover:text-primary'
            }`}
          >
            <span>My Usage</span>
          </button>

          <button
            id="tab-invoices"
            role="tab"
            aria-selected={activeTab === 'INVOICES'}
            aria-controls="panel-invoices"
            onClick={() => handleTabSwitch('INVOICES')}
            className={`pb-2.5 sm:pb-3 text-small sm:text-body font-semibold border-b-2 transition-colors -mb-px whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              activeTab === 'INVOICES'
                ? 'border-primary text-primary'
                : 'border-transparent text-foreground-secondary hover:text-primary'
            }`}
          >
            <span>Invoices</span>
          </button>
        </div>
    );
}
