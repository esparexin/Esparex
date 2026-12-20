function normalizeName(name?: string): string {
    return (name || "").trim();
}

function buildSlug(name: string): string {
    return normalizeName(name)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

export { normalizeName, buildSlug };
