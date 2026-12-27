import type { usePlanDashboard } from './usePlanDashboard';

const tabs = [
  { value: 'OVERVIEW', id: 'overview', label: 'Wallet & Balances' },
  { value: 'CREDIT_HISTORY', id: 'credit-history', label: 'My Usage' },
  { value: 'INVOICES', id: 'invoices', label: 'Invoices' },
] as const;

export function renderPlanOverview({ activeTab, handleTabSwitch }: ReturnType<typeof usePlanDashboard>) {
  return (
    <div role="tablist" aria-label="Wallet Navigation"
      className="flex items-stretch gap-1 rounded-xl bg-muted p-1">
      {tabs.map(({ value, id, label }, index) => {
        const selected = activeTab === value;
        return (
          <button key={id} id={`tab-${id}`} type="button" role="tab"
            aria-selected={selected} aria-controls={`panel-${id}`}
            tabIndex={selected || (activeTab === 'BUY_PLANS' && index === 0) ? 0 : -1}
            onClick={() => handleTabSwitch(value)}
            onKeyDown={event => {
              const next = { Home: 0, End: tabs.length - 1, ArrowRight: (index + 1) % tabs.length,
                ArrowLeft: (index + tabs.length - 1) % tabs.length }[event.key];
              if (next === undefined) return;
              event.preventDefault();
              const target = tabs[next];
              if (!target) return;
              document.getElementById(`tab-${target.id}`)?.focus();
              handleTabSwitch(target.value);
            }}
            className="min-h-11 min-w-0 grow rounded-lg px-1 text-small font-medium text-foreground-secondary transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-selected:bg-card aria-selected:font-bold aria-selected:text-foreground aria-selected:shadow-sm sm:text-body">
            {label}
          </button>
        );
      })}
    </div>
  );
}
