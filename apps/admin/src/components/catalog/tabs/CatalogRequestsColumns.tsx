import type { CatalogRequestItem } from "@/lib/api/catalogRequests";
import { Checkbox, type ColumnDef } from "@esparex/ui";
import { renderRequestEntity } from './RenderRequestEntity';
import { renderRequestStatus } from './RenderRequestStatus';
import { renderRequestActions } from './RenderRequestActions';
import { type GenerateCatalogRequestsColumnsParams } from './catalogRequestsColumnsTypes';

export function generateCatalogRequestsColumns(props: GenerateCatalogRequestsColumnsParams): ColumnDef<CatalogRequestItem>[] {
    const { headerCheckedState, onToggleSelectAll, selectedIds, onToggleSelect } = props;

  return [
    {
      header: (
        <Checkbox
          checked={headerCheckedState}
          onCheckedChange={(checked) => onToggleSelectAll(checked === true)}
          aria-label="Select all catalog requests"
        />
      ),
      id: "select",
      className: "w-12",
      cell: (req) => (
        <Checkbox
          checked={selectedIds.includes(req.id)}
          onCheckedChange={(checked) => onToggleSelect(req.id, checked === true)}
          aria-label={`Select request for ${req.requestedName}`}
        />
      ),
    },
    {
      header: "Requested By",
      cell: (req) => {
        const userObj = typeof req.requestedBy === "object" && req.requestedBy ? req.requestedBy : null;
        const name = userObj ? `${userObj.firstName || ''} ${userObj.lastName || ''}`.trim() || userObj.email || userObj.id || userObj._id : String(req.requestedBy || 'Unknown User');
        const contact = userObj?.email || userObj?.mobile || '';
        const userId = userObj?.id || userObj?._id || String(req.requestedBy);

        return (
          <div className="flex flex-col gap-0.5 max-w-[200px]">
            <span className="font-bold text-foreground text-body leading-tight truncate">{name}</span>
            {contact ? <span className="text-caption text-foreground-tertiary truncate">{contact}</span> : null}
            <span className="text-tiny font-mono text-foreground-subtle truncate">ID: {userId}</span>
          </div>
        );
      },
    },
    {
      header: "Request Type",
      cell: (req) => {
        const isBrandAndModel = req.requestType === "brand";
        return (
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-tiny font-bold uppercase tracking-wider ${
              isBrandAndModel
                ? "bg-success/10 text-success-dark border border-success/20"
                : "bg-primary/10 text-foreground border border-primary/20"
            }`}
          >
            {isBrandAndModel ? "Brand + Model" : "Model Only"}
          </span>
        );
      },
    },
    {
      header: "Category",
      cell: (req) => {
        const categoryObj = typeof req.categoryId === "object" && req.categoryId ? req.categoryId : null;
        const catName = categoryObj?.name || (typeof req.categoryId === "string" ? req.categoryId : "—");
        return (
          <div className="flex flex-col">
            <span className="font-semibold text-foreground text-body truncate">{catName}</span>
            {categoryObj?.slug ? <span className="text-tiny font-mono text-foreground-tertiary truncate">{categoryObj.slug}</span> : null}
          </div>
        );
      },
    },
    renderRequestEntity(),
    renderRequestStatus(),
    {
      header: "Demand",
      cell: (req) => {
        const count = req.requestCount ?? 1;
        const isHot = count >= 5;
        return (
          <span
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-tiny font-bold ${
              isHot
                ? "bg-destructive/10 text-destructive"
                : count >= 2
                ? "bg-warning/10 text-warning-dark"
                : "bg-muted text-foreground-tertiary"
            }`}
          >
            ×{count}
          </span>
        );
      },
    },
    renderRequestActions(props),
  ];
}
