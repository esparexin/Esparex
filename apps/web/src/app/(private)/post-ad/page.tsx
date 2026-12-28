import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Button, Card, TriangleAlert } from "@esparex/ui";
import PostAdPageClient from "@/components/user/post-ad/PostAdPageClient";
import { buildLoginUrl } from "@/lib/authHelpers";
import { fetchPostingBalance } from './postingBalance';

const loginRedirectUrl = buildLoginUrl("/post-ad");

export default async function PostAdPage() {
    const bypassQuotaCheck = process.env.BYPASS_POST_AD_QUOTA_CHECK === "true";
    if (bypassQuotaCheck) {
        return <PostAdPageClient />;
    }

    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();
    const { balance, status } = await fetchPostingBalance(cookieHeader);

    if (status === 401) {
        redirect(loginRedirectUrl);
    }

    if (!balance || balance.totalRemaining === 0) {
        return (
            <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4 py-12">
                <Card className="max-w-md w-full bg-card rounded-2xl border border-warning/30 shadow-sm p-6 sm:p-8 space-y-6 text-center">
                    <div className="w-16 h-16 rounded-full bg-warning/10 border border-warning/30 flex items-center justify-center mx-auto text-warning-dark dark:text-warning">
                        <TriangleAlert className="w-8 h-8" strokeWidth={2} />
                    </div>

                    <div className="space-y-2">
                        <h1 className="text-h3 font-bold text-foreground tracking-tight">
                            {balance ? "No Ad Posting Slots Remaining" : "Unable to check posting slots"}
                        </h1>
                        <p role={balance ? undefined : "alert"} className="text-body text-foreground-secondary leading-relaxed">
                            {balance
                                ? "There are no posting slots available right now. Your free allowance renews monthly."
                                : "Your balance could not be confirmed. Please try again."}
                        </p>
                    </div>

                    <div className="flex flex-col gap-3 pt-2">
                        {balance ? <Link
                            href="/account/plans"
                            className="w-full inline-flex items-center justify-center rounded-xl bg-warning-dark hover:brightness-95 active:brightness-90 text-white font-semibold text-body h-11 px-4 transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                        >
                            View Plans
                        </Link> : (
                            <form action="/post-ad" method="get">
                                <Button type="submit">Try again</Button>
                            </form>
                        )}
                        <Link
                            href="/"
                            className="w-full inline-flex items-center justify-center rounded-xl bg-card border border-border text-foreground-secondary hover:bg-muted active:bg-muted font-semibold text-body h-11 px-4 transition-colors focus:outline-none focus:ring-2 focus:ring-border focus:ring-offset-2"
                        >
                            Back to Home
                        </Link>
                    </div>
                </Card>
            </div>
        );
    }

    return <PostAdPageClient />;
}
