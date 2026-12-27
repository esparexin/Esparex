import logger from "@/lib/logger";
import { getCategories } from "@/lib/api/user/categories";

const shouldLogHomeServerFallback = () => process.env.NODE_ENV === "development";

/**
 * Races a fetch promise against a timeout.
 * Prevents slow APIs from stalling SSR / Googlebot crawls indefinitely.
 */
export async function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
        return await Promise.race([
            promise,
            new Promise<T>((resolve) => {
                timer = setTimeout(() => resolve(fallback), ms);
            }),
        ]);
    } catch {
        return fallback;
    } finally {
        if (timer !== undefined) clearTimeout(timer);
    }
}

export async function getHomeCategories() {
    try {
        const categories = await getCategories({ fetchOptions: { next: { revalidate: 60 } } });
        return categories.slice(0, 10).map(({ id, name, slug }) => ({ id, name, slug }));
    } catch (error) {
        if (shouldLogHomeServerFallback()) {
            logger.warn("Home categories fetch failed", error);
        }
        return [];
    }
}
