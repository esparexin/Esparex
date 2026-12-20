import { describe, expect, expectTypeOf, it } from "vitest";
import path from "node:path";
import ts from "typescript";
import { WEB_SRC } from "./typographySources";
import type { AuthResponse, FetchSmartAlertMatchesResponse, SellerProfileResponse } from "@esparex/contracts";
import type { authApi } from "@/lib/api/auth";
import type { UserListing } from "@/lib/api/user/listings";
import type { getUserProfile } from "@/lib/api/user/users";
import type { fetchSmartAlertMatches } from "@/lib/api/user/smartAlerts";
import type { ComponentProps } from "react";
import type { LocationSelectorDropdown, LocationSelectorDropdownProps } from "@/components/location/components/LocationSelectorDropdown";
import type { ListingTypeTabs, ListingTypeTabItem, ListingTypeTabsProps, LISTING_TYPE_TABS } from "@/components/user/ListingTypeTabs";
import type { NotificationDrawer, NotificationDrawerProps } from "@/components/user/NotificationDrawer";
import { resolveAdId, getAdCardBase, type AdCardData } from "@/components/user/ad-card/shared";
import type { ListingItem, MetaBadge, Tag } from "@/components/user/shared/ListingItem";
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
        expectTypeOf<ComponentProps<typeof MultiSelectCatalogDropdown>>().toEqualTypeOf<MultiSelectCatalogDropdownProps>();
    });

    it("keeps listing metadata, navigation and mutation inputs compatible", () => {
        type Item = ComponentProps<typeof ListingItem>;
        expectTypeOf<Item["metaBadges"]>().toEqualTypeOf<MetaBadge[] | undefined>();
        expectTypeOf<Item["tags"]>().toEqualTypeOf<Tag[] | undefined>();
        expectTypeOf<Parameters<typeof getAdCardBase>>().toEqualTypeOf<[AdCardData, string?]>();
        expectTypeOf<ReturnType<typeof getAdCardBase>["href"]>().toEqualTypeOf<string | undefined>();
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

describe("Web API contract ownership", () => {
    it("preserves the authentication, seller and alert response types", () => {
        expectTypeOf<Awaited<ReturnType<typeof authApi.login>>>().toEqualTypeOf<AuthResponse>();
        expectTypeOf<Awaited<ReturnType<typeof authApi.verify>>>().toEqualTypeOf<AuthResponse>();
        expectTypeOf<Awaited<ReturnType<typeof fetchSmartAlertMatches>>>().toEqualTypeOf<FetchSmartAlertMatchesResponse>();
        type Profile = NonNullable<Awaited<ReturnType<typeof getUserProfile>>>;
        expectTypeOf<Profile["ads"]>().toEqualTypeOf<UserListing[]>();
        expectTypeOf<Omit<Profile, "ads">>().toEqualTypeOf<Omit<SellerProfileResponse, "ads">>();
    });

    it("keeps retired DTO exports out of web API clients", () => {
        // Runtime module keys omit type exports. Inspect only the three client modules.
        const files = ["auth", "user/users", "user/smartAlerts"].map(name => path.join(WEB_SRC, "lib/api", name + ".ts"));
        const program = ts.createProgram(files, { noResolve: true, noLib: true, types: [] });
        const checker = program.getTypeChecker();
        const retired = new Set(["AuthPayloadFields", "SellerPublicUser", "SellerListingSummary", "SmartAlertMatchRecord"]);
        const leaked = files.flatMap(file => {
            const source = program.getSourceFile(file);
            const symbol = source && checker.getSymbolAtLocation(source);
            if (!symbol) throw new Error(`Missing API module ${file}`);
            return checker.getExportsOfModule(symbol).map(item => item.name).filter(name => retired.has(name));
        });
        expect(leaked).toEqual([]);
    });
});
