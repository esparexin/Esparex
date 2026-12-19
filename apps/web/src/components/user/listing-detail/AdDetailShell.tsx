import { Button } from "@esparex/ui";
import { AlertCircle, ArrowLeft, SearchX, RefreshCcw } from "@esparex/ui";
import { AdDetailSkeleton } from "./AdDetailSkeleton";
import { ROUTES } from "@/lib/routeUtils";
import { useRouter } from "next/navigation";

interface ListingDetailShellProps {
    isLoading: boolean;
    error?: string | null;
    notFound?: boolean;
    notFoundTitle?: string;
    notFoundMessage?: string;
    onRetry?: () => void;
    children: React.ReactNode;
}

export function ListingDetailShell({
    isLoading,
    error,
    notFound,
    notFoundTitle,
    notFoundMessage,
    onRetry,
    children,
}: ListingDetailShellProps) {
    const router = useRouter();

    if (isLoading) {
        return <AdDetailSkeleton />;
    }

    // Not Found State
    if (notFound) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center p-4 text-center">
                <div className="bg-muted p-4 rounded-full mb-4">
                    <SearchX className="h-8 w-8 text-muted-foreground" />
                </div>
                <h2 className="text-h2 font-bold text-foreground mb-2">{notFoundTitle || "Listing Not Found"}</h2>
                <p className="text-body text-muted-foreground max-w-md mb-6">
                    {notFoundMessage || "The listing you are looking for might have been removed, expired, or the link is incorrect."}
                </p>
                <Button onClick={() => void router.push(ROUTES.BROWSE)} variant="default" className="h-11 gap-2">
                    <ArrowLeft className="h-4 w-4" />
                    Browse All Listings
                </Button>
            </div>
        );
    }

    // Error State
    if (error) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center p-4 text-center">
                <div className="bg-destructive/10 p-4 rounded-full mb-4">
                    <AlertCircle className="h-8 w-8 text-destructive" />
                </div>
                <h2 className="text-h3 font-bold text-foreground mb-2">Unable to Load Listing</h2>
                <p className="text-body text-muted-foreground max-w-md mb-6">
                    {error || "We encountered an unexpected error while loading this listing. Please try again."}
                </p>
                <div className="flex gap-3">
                    <Button onClick={() => void router.push(ROUTES.HOME)} variant="outline" className="h-11">
                        Go Home
                    </Button>
                    {onRetry && (
                        <Button onClick={onRetry} className="h-11 gap-2">
                            <RefreshCcw className="h-4 w-4" />
                            Retry
                        </Button>
                    )}
                </div>
            </div>
        );
    }

    // Owner controls replace the taller visitor sidebar after session resolution.
    return <div className="min-h-[calc(100lvh-var(--page-header-offset))]">{children}</div>;
}
