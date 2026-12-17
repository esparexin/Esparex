import { cache } from "react";
import { getBusinessAds, getBusinessById, getBusinessServices, getBusinessSpareParts } from "@/lib/api/user/businesses";

export const loadBusinessPageData = cache(async (identifier: string, cookieHeader: string) => {
  const headers = cookieHeader ? { Cookie: cookieHeader } : undefined;
  const business = await loadBusinessOnly(identifier, cookieHeader);

  if (!business) {
    return null;
  }

  const businessId = String(business.id || "");
  const [ads, services, spareParts] = await Promise.all([
    getBusinessAds(businessId, { headers, fetchOptions: { next: { revalidate: 60 } } }),
    getBusinessServices(businessId, { headers, fetchOptions: { next: { revalidate: 60 } } }),
    getBusinessSpareParts(businessId, { headers, fetchOptions: { next: { revalidate: 60 } } }),
  ]);

  return { business, ads, services, spareParts };
});

export const loadBusinessOnly = cache(async (identifier: string, cookieHeader: string) => {
  const headers = cookieHeader ? { Cookie: cookieHeader } : undefined;
  return getBusinessById(identifier, {
    headers,
    fetchOptions: { next: { revalidate: 60 } },
  });
});
