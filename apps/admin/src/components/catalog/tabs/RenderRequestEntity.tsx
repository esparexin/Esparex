import type { CatalogRequestItem } from "@/lib/api/catalogRequests";
import { ClipboardList, ExternalLink, type ColumnDef } from "@esparex/ui";
import { CatalogEntityCell } from "@/components/catalog/primitives";

export function renderRequestEntity(): ColumnDef<CatalogRequestItem> {

    return (
        {
          header: "Requested Entity",
          cell: (req) => {
            const parentBrandObj = typeof req.parentBrandId === "object" && req.parentBrandId ? req.parentBrandId : null;
            const parentBrandName = parentBrandObj?.name || (typeof req.parentBrandId === "string" ? req.parentBrandId : null);

            return (
              <div className="flex flex-col gap-1 min-w-[160px] max-w-[240px]">
                <CatalogEntityCell
                  icon={<ClipboardList size={18} />}
                  iconClassName="bg-warning/10 text-warning"
                  title={req.requestedName}
                  subtitle={parentBrandName ? `Brand: ${parentBrandName}` : (req.requestType === "brand" ? "New Brand & Model" : undefined)}
                />
                {req.listingId && (
                  <a
                    href={`/listing/${req.listingId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 ml-9 text-tiny font-semibold text-primary hover:underline"
                  >
                    <ExternalLink size={10} />
                    View Listing
                  </a>
                )}
              </div>
            );
          },
        }
    );
}
