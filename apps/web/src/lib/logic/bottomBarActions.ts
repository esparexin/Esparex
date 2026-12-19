
/**
 * Decision logic for Bottom Action Bar actions.
 * 
 * Determines which actions are available to the user based on their context (owner vs visitor, sold status).
 * Returns strict variation strings to be consumed by the UI.
 * 
 * @returns 'owner' | 'visitor' | 'sold-owner'
 */

export type ActionBarVariant = 'owner' | 'visitor' | 'sold-owner' | 'pending-owner' | 'expired-owner' | 'hidden';

export const getActionBarVariant = (isOwner: boolean, isSold: boolean, status?: string): ActionBarVariant => {
    if (isOwner) {
        if (status === "pending") {
            return 'pending-owner';
        }
        if (isSold) {
            // Owner viewing their own sold ad -> Show "Marked as Sold" status bar
            return 'sold-owner'; // Logic maps to existing UI variant which handles sold state
        }
        if (status === "expired" || status === "rejected") {
            return 'expired-owner';
        }
        if (status === "live" || status === "active" || status === "approved" || status === "published") {
            return 'owner';
        }
        return 'hidden';
    }

    // Visitor logic
    return 'visitor';
};
