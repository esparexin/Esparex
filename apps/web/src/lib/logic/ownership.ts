
type OwnershipEntity = {
    sellerId?: string | number | null;
};

type OwnershipUser = {
    id?: string | number | null;
} | null;

export const canUserPerformAction = (
    entity: OwnershipEntity | null | undefined,
    user: OwnershipUser
): boolean => {
    if (!entity || !user) return false;
    if (!entity.sellerId || !user.id) return false;
    return String(entity.sellerId) === String(user.id);
};
