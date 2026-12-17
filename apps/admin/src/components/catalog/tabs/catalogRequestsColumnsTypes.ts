import type { CatalogRequestItem } from "@/lib/api/catalogRequests";

export interface GenerateCatalogRequestsColumnsParams {
  headerCheckedState: boolean | "indeterminate";
  onToggleSelectAll: (checked: boolean) => void;
  selectedIds: string[];
  onToggleSelect: (id: string, checked: boolean) => void;
  handleApprove: (id: string) => Promise<void>;
  onOpenRejectModal: (req: CatalogRequestItem) => void;
  onOpenDeleteModal: (req: CatalogRequestItem) => void;
}
