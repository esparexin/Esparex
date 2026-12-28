import { API_ROUTES } from "@/lib/api/routes";
import { buildUserApiUrl } from "@/lib/api/user/server";
import { type PostingBalancePayload, postingBalanceSuccessSchema } from "@esparex/contracts";

export async function fetchPostingBalance(cookieHeader: string): Promise<{ balance: PostingBalancePayload | null; status: number }> {
    try {
        // Server-context SSR fetch with explicit Cookie forwarding — uses the
        // canonical server URL builder (not a local base-URL duplicate).
        const response = await fetch(buildUserApiUrl(API_ROUTES.USER.USERS_POSTING_BALANCE), {
            method: "GET",
            headers: {
                Cookie: cookieHeader,
                Accept: "application/json"
            },
            cache: "no-store"
        });

        if (response.status === 401) {
            return { balance: null, status: 401 };
        }

        if (!response.ok) {
            return { balance: null, status: response.status };
        }

        const payload = postingBalanceSuccessSchema.parse(await response.json());
        return { balance: payload.data, status: response.status };
    } catch {
        return { balance: null, status: 503 };
    }
}
