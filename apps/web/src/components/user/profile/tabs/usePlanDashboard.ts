import type { useDynamicPlans } from '@/hooks/useDynamicPlans';
import { useState } from 'react';
import { usePlansWalletDashboard } from '@/hooks/usePlansWalletDashboard';
import { type PlanCard } from '../types';
import { trackPlansWalletEvent } from '@/lib/analytics/plansWalletTelemetry';
import type { LedgerFilterType } from '../cards/CreditLedgerFormatters';

export interface PlansTabProps {
  dynamicPlans: PlanCard[];
  catalog?: ReturnType<typeof useDynamicPlans>;
  currentPlan: string;
  initialTab?: DashboardHubTab;
}

type DashboardHubTab = 'OVERVIEW' | 'CREDIT_HISTORY' | 'INVOICES' | 'BUY_PLANS';

export function usePlanDashboard({
  dynamicPlans, catalog,
  currentPlan,
  initialTab = 'OVERVIEW',
}: PlansTabProps) {

  const [activeTab, setActiveTab] = useState<DashboardHubTab>(initialTab);
  const [historyFilter, setHistoryFilter] = useState<LedgerFilterType>('ALL');
  const [dialogSelectedPlan, setDialogSelectedPlan] = useState<string | null>(null);
  const [isPurchaseDialogOpen, setIsPurchaseDialogOpen] = useState<boolean>(false);
  const buying = activeTab === 'BUY_PLANS';
  const { dashboardData, ...wallet } = usePlansWalletDashboard(undefined, !buying);
  const isLoading = buying ? catalog?.loadingPlans : wallet.isLoading;
  const isError = buying ? catalog?.isError : wallet.isError;
  const refetch = buying && catalog ? catalog.fetchDynamicPlans : wallet.refetch;

  const handleTabSwitch = (tab: DashboardHubTab) => {
    // Wallet and invoices open the catalog without changing the account route.
    if (tab === 'BUY_PLANS') void catalog?.fetchDynamicPlans();
    setActiveTab(tab);
    trackPlansWalletEvent('plans_tab_switched', { tabName: tab });
  };

  const handleNavigateToHistory = (filterType?: string) => {
    let mapped: LedgerFilterType = 'ALL';
    if (filterType) {
      const lower = filterType.toLowerCase();
      if (lower.includes('more ads') || lower.includes('ad_posting')) mapped = 'MORE_ADS';
      else if (lower.includes('spotlight')) mapped = 'SPOTLIGHT';
      else if (lower.includes('top ad') || lower.includes('boost')) mapped = 'TOP_AD';
      else if (lower.includes('alert')) mapped = 'SMART_ALERT';
    }
    setHistoryFilter(mapped);
    setActiveTab('CREDIT_HISTORY');
    trackPlansWalletEvent('plans_tab_switched', { tabName: 'CREDIT_HISTORY', metadata: { filter: mapped } });
  };

    return {
        dynamicPlans, currentPlan, initialTab, activeTab, historyFilter, dialogSelectedPlan,
        setDialogSelectedPlan, isPurchaseDialogOpen, setIsPurchaseDialogOpen, dashboardData, isLoading,
        isError, refetch, handleTabSwitch, handleNavigateToHistory,
    };
}
