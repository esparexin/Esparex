import { describe, expect, expectTypeOf, it } from "vitest";
import type { ComponentProps } from "react";
import type { LocationSelectorDropdown, LocationSelectorDropdownProps } from "@/components/location/components/LocationSelectorDropdown";
import type { ListingTypeTabs, ListingTypeTabItem, ListingTypeTabsProps, LISTING_TYPE_TABS } from "@/components/user/ListingTypeTabs";
import type { NotificationDrawer, NotificationDrawerProps } from "@/components/user/NotificationDrawer";
import { resolveAdId, type useAdCardBase, type useAdCardNavigation, type UseAdCardBaseOptions, type UseAdCardNavigationOptions } from "@/components/user/ad-card/shared";
import type { ListingItem, MetaBadge, Tag } from "@/components/user/shared/ListingItem";
import type { MultiBrandSearchSelect, MultiBrandSearchSelectProps } from "@/components/user/shared/MultiBrandSearchSelect";
import type { MultiSelectCatalogDropdown, MultiSelectCatalogDropdownProps } from "@/components/user/shared/MultiSelectCatalogDropdown";
import type { useListingDetailActions, UseListingDetailActionsProps } from "@/hooks/listings/useListingDetailActions";
import type { ListingType, useUserListingManagement } from "@/hooks/useUserListingManagement";
import type { useOtpFlow, AuthError, OtpEntryStep, RateLimitScope } from "@/hooks/useOtpFlow";
import type { RateLimitState } from "@/hooks/useOtpFlowTypes";

describe("Public component and hook contracts", () => {
    it("prefers the domain ID and accepts Mongo records without an id", () => {
        expect(resolveAdId({ id: "domain", _id: "mongo" })).toBe("domain");
        expect(resolveAdId({ _id: "mongo" })).toBe("mongo");
        expect(resolveAdId({})).toBe("");
    });

    it("accepts the exported props at each public entry point", () => {
        expectTypeOf<ComponentProps<typeof ListingTypeTabs>>().toEqualTypeOf<ListingTypeTabsProps>();
        expectTypeOf<(typeof LISTING_TYPE_TABS)[number]>().toMatchTypeOf<ListingTypeTabItem>();
        expectTypeOf<ComponentProps<typeof LocationSelectorDropdown>>().toEqualTypeOf<LocationSelectorDropdownProps>();
        expectTypeOf<ComponentProps<typeof NotificationDrawer>>().toEqualTypeOf<NotificationDrawerProps>();
        expectTypeOf<ComponentProps<typeof MultiBrandSearchSelect>>().toEqualTypeOf<MultiBrandSearchSelectProps>();
        expectTypeOf<ComponentProps<typeof MultiSelectCatalogDropdown>>().toEqualTypeOf<MultiSelectCatalogDropdownProps>();
    });

    it("keeps listing metadata, navigation and mutation inputs compatible", () => {
        type Item = ComponentProps<typeof ListingItem>;
        expectTypeOf<Item["metaBadges"]>().toEqualTypeOf<MetaBadge[] | undefined>();
        expectTypeOf<Item["tags"]>().toEqualTypeOf<Tag[] | undefined>();
        expectTypeOf<Parameters<typeof useAdCardNavigation>[0]>().toEqualTypeOf<UseAdCardNavigationOptions>();
        expectTypeOf<Parameters<typeof useAdCardBase>[0]>().toEqualTypeOf<UseAdCardBaseOptions>();
        expectTypeOf<Parameters<typeof useListingDetailActions>[0]>().toEqualTypeOf<UseListingDetailActionsProps>();
        expectTypeOf<Parameters<typeof useUserListingManagement>[0]["type"]>().toEqualTypeOf<ListingType>();
    });

    it("keeps both OTP entry states and rate-limit scopes available", () => {
        type Flow = ReturnType<typeof useOtpFlow>;
        expectTypeOf<Flow["authError"]>().toEqualTypeOf<AuthError>();
        expectTypeOf<Exclude<Flow["step"], "enterMobile" | "locked">>().toEqualTypeOf<OtpEntryStep>();
        expectTypeOf<RateLimitState["scope"]>().toEqualTypeOf<RateLimitScope>();
    });
});
