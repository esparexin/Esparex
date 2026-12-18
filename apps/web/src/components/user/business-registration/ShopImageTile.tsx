import Image from "next/image";
import { X } from "@esparex/ui";
import { Button } from "@esparex/ui";
import { getRemovePhotoAriaLabel } from "@/components/user/shared/uploadHelpers";
import { useFilePreviewUrl } from "./useFilePreviewUrl";

export function ShopImageTile({
    file,
    index,
    total,
    onRemove,
}: {
    file: File | string;
    index: number;
    total: number;
    onRemove: () => void;
}) {
    const previewUrl = useFilePreviewUrl(file);

    if (!previewUrl) {
        return null;
    }

    return (
        <div className="group relative h-24 sm:h-28 w-full overflow-hidden rounded-2xl border border-border bg-muted/40">
            <Image
                src={previewUrl}
                alt={`Shop ${index + 1}`}
                fill
                unoptimized
                sizes="(max-width: 768px) 50vw, 20vw"
                className="object-cover"
            />
            <div className="absolute inset-0 flex items-start justify-between bg-gradient-to-t from-black/65 via-transparent to-transparent p-2 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
                <span className="rounded-full bg-background/90 px-2 py-0.5 text-tiny font-semibold text-foreground-secondary shadow-sm">
                    Photo {index + 1}
                </span>
                <Button
                    type="button"
                    size="icon"
                    variant="secondary"
                    onClick={onRemove}
                    aria-label={getRemovePhotoAriaLabel(index, total)}
                    className="h-8 w-8 rounded-full bg-background/90 text-foreground-secondary shadow-sm hover:bg-background focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
                >
                    <X className="size-[theme(spacing[3.5])] text-destructive" />
                </Button>
            </div>
        </div>
    );
}
