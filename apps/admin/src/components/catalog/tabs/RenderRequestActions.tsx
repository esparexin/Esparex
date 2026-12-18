import type { CatalogRequestItem } from "@/lib/api/catalogRequests";
import { CheckCircle, XCircle, Trash2, type ColumnDef } from "@esparex/ui";
import { CatalogActionsRow, CatalogActionIconButton } from "@/components/catalog/primitives";
import { type GenerateCatalogRequestsColumnsParams } from './catalogRequestsColumnsTypes';

export function renderRequestActions(props: GenerateCatalogRequestsColumnsParams): ColumnDef<CatalogRequestItem> {
    const { handleApprove, onOpenRejectModal, onOpenDeleteModal } = props;
    return (
        {
          header: "Actions",
          className: "text-right",
          cell: (req) => (
            <CatalogActionsRow>
              {req.status === "pending" && (
                <>
                  <CatalogActionIconButton
                    onClick={() => void handleApprove(req.id)}
                    className="p-1.5 text-success hover:bg-success/10 rounded-lg transition-all"
                    title="Approve"
                    icon={<CheckCircle size={18} />}
                  />
                  <CatalogActionIconButton
                    onClick={() => onOpenRejectModal(req)}
                    className="p-1.5 text-warning hover:bg-warning/10 rounded-lg transition-all"
                    title="Reject"
                    icon={<XCircle size={18} />}
                  />
                </>
              )}
              <CatalogActionIconButton
                onClick={() => onOpenDeleteModal(req)}
                className="p-1.5 text-foreground-subtle hover:text-destructive hover:bg-destructive/10 rounded-lg transition-all"
                title="Delete Request"
                icon={<Trash2 size={18} />}
              />
            </CatalogActionsRow>
          ),
        }
    );
}
