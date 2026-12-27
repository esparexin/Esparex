import React, { useState, useMemo } from 'react';
import type { CreditLedgerDTO, CreditPackDTO } from '@esparex/contracts';
import {
  EmptyState,
  Pagination,
  Button,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@esparex/ui';
import { useCreditLedgerHistory } from '@/hooks/useCreditLedgerHistory';
import {
  matchesLedgerFilter,
  type LedgerFilterType,
} from './CreditLedgerFormatters';
import { CreditLedgerTable } from './CreditLedgerTable';
import { CreditLedgerDetailPopup } from './CreditLedgerDetailPopup';

export interface CreditLedgerHistoryCardProps {
  creditPacks?: CreditPackDTO[];
  initialFilter?: LedgerFilterType;
}

export const CreditLedgerHistoryCard: React.FC<CreditLedgerHistoryCardProps> = ({
  creditPacks: _creditPacks = [],
  initialFilter = 'ALL',
}) => {
  const [activeFilter, setActiveFilter] = useState<LedgerFilterType>(initialFilter);
  const [page, setPage] = useState(1);
  const [selectedTx, setSelectedTx] = useState<CreditLedgerDTO | null>(null);
  const limit = 4;
  const { data, isLoading, isError, isFetching, refetch } = useCreditLedgerHistory(page, limit);

  const handleFilterChange = (filter: LedgerFilterType) => {
    setActiveFilter(filter);
    setPage(1);
  };

  const pagination = data?.pagination;

  // Complete plan filters: All plans are always available in the filter dropdown
  // to prevent conditional omission or missing plan filters.
  const filterOptions: { value: LedgerFilterType; label: string }[] = useMemo(
    () => [
      { value: 'ALL', label: 'All Activities' },
      { value: 'MORE_ADS', label: 'Ad Posting' },
      { value: 'SPOTLIGHT', label: 'Spotlight' },
      { value: 'TOP_AD', label: 'Top Ads' },
      { value: 'SMART_ALERT', label: 'Smart Alerts' },
    ],
    [],
  );

  const filteredItems = useMemo(() => {
    const items = data?.items || [];
    return items.filter((tx) => matchesLedgerFilter(activeFilter, tx.entitlementType, tx.reason));
  }, [data?.items, activeFilter]);

  return (
    <div className="space-y-3">
      {/* Header: title + compact filter dropdown with balanced typography */}
      <div className="flex items-center justify-between gap-3">
        <h4 className="text-body-lg sm:text-h4 font-semibold text-foreground">My Usage</h4>
        <Select
          value={activeFilter}
          onValueChange={(v) => handleFilterChange(v as LedgerFilterType)}
        >
          <SelectTrigger
            size="sm"
            className="h-11 w-auto min-w-[130px] max-w-[180px] font-medium border-border/60 bg-muted/30 px-3 rounded-lg focus:ring-primary"
            aria-label="Filter activities"
          >
            <SelectValue placeholder="All Activities" />
          </SelectTrigger>
          <SelectContent className="text-body">
            {filterOptions.map((opt) => (
              <SelectItem key={opt.value} value={opt.value} className="text-body">
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading && (
        <div role="status" aria-label="Loading credit history" className="space-y-2.5 motion-safe:animate-pulse">
          <div className="h-14 bg-muted/60 rounded-xl" />
          <div className="h-14 bg-muted/60 rounded-xl" />
        </div>
      )}

      {(isError || data === null) && (
        <div role="alert" className="flex items-center justify-between gap-3 py-4 text-body">
          <span>Failed to load transaction history.</span>
          <Button type="button" variant="outline" disabled={isFetching} className="min-h-11"
            onClick={() => void refetch()}>Retry</Button>
        </div>
      )}

      {data && !isError && filteredItems.length === 0 && (
        <EmptyState variant="simple" title="No activity found"
          description={activeFilter === 'ALL' ? 'Your credit usage will appear here.' : 'Choose another activity filter.'} />
      )}

      {/* Transactions */}
      {!isLoading && filteredItems.length > 0 && (
        <>
          <CreditLedgerTable items={filteredItems} onRowClick={setSelectedTx} />

          {/* Pagination positioned at bottom */}
          {pagination && pagination.totalPages > 1 && (
            <div className="pt-2">
              <Pagination
                currentPage={page}
                totalPages={pagination.totalPages}
                totalItems={pagination.total}
                pageSize={limit}
                itemLabel="activities"
                onPageChange={setPage}
                className="border border-border/40 rounded-xl px-3 py-2 bg-muted/30"
              />
            </div>
          )}
        </>
      )}

      {/* Detail Popup */}
      <CreditLedgerDetailPopup
        tx={selectedTx}
        open={!!selectedTx}
        onClose={() => setSelectedTx(null)}
      />
    </div>
  );
};
