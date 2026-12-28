import { USER_ROUTES, collectSavedAds } from '@esparex/shared';
import { IListingRepository } from './IListingRepository';
import { Listing } from '../domain/Listing';
import { CreatedListing } from '../domain/CreatedListing';
import { ListingMapper } from '../infrastructure/mappers/ListingMapper';
import { CreatedListingMapper } from '../infrastructure/mappers/CreatedListingMapper';
import { apiClient } from '../../../infrastructure/api/apiClient';
import { savedAdMutationSchema, listingProjectionSchema, listingResourceSchema, listingRowsSchema, responseData, type ListingContactNumberResponse } from '@esparex/contracts';
import { ListingQueryParams, CreateListingRequest } from '@esparex/contracts';

export class ApiListingRepository implements IListingRepository {
  public async getListings(params?: ListingQueryParams): Promise<readonly Listing[]> {
    const queryParams: Record<string, unknown> = { ...params };
    if (queryParams.search && !queryParams.q) {
      queryParams.q = queryParams.search;
    }
    delete queryParams.search;

    if (queryParams.condition && !queryParams.deviceCondition) {
      if (queryParams.condition === 'power_on' || queryParams.condition === 'power_off') {
        queryParams.deviceCondition = queryParams.condition;
      }
    }

    const response = await apiClient.get<unknown>('/listings', { params: queryParams });
    return listingRowsSchema.parse(responseData(response.data)).map(ListingMapper.mapAdToListing);
  }

  public async getListingById(id: string): Promise<Listing> {
    const response = await apiClient.get<unknown>(`/listings/${id}`);
    const ad = listingResourceSchema.parse(responseData(response.data));
    return ListingMapper.mapAdToListing(ad);
  }

  public async getMyListings(params?: ListingQueryParams): Promise<readonly Listing[]> {
    const response = await apiClient.get<unknown>('/listings/mine', { params });
    return listingRowsSchema.parse(responseData(response.data)).map(ListingMapper.mapAdToListing);
  }

  public async getSavedListings(): Promise<readonly Listing[]> {
    const ads = await collectSavedAds(async params => {
      const response = await apiClient.get<unknown>(`/${USER_ROUTES.USERS_SAVED_ADS}`, { params });
      return response.data;
    });
    return ads.map(ListingMapper.mapAdToListing);
  }

  public async toggleSaveListing(adId: string, isSaved: boolean): Promise<void> {
    const response = isSaved
      ? await apiClient.delete(`/${USER_ROUTES.USERS_SAVED_AD_DETAIL(adId)}`)
      : await apiClient.post(`/${USER_ROUTES.USERS_SAVED_ADS}`, { adId });
    savedAdMutationSchema.parse(response.data);
  }

  public async create(request: CreateListingRequest, idempotencyKey: string): Promise<CreatedListing> {
    const response = await apiClient.post<unknown>('/listings', request, {
      headers: { 'Idempotency-Key': idempotencyKey },
    });
    const ad = listingProjectionSchema.parse(responseData(response.data));
    return CreatedListingMapper.fromDto(ad);
  }

  public async update(id: string, request: Partial<CreateListingRequest>): Promise<Listing> {
    const response = await apiClient.patch<unknown>(`/listings/${id}/edit`, request);
    const ad = listingProjectionSchema.parse(responseData(response.data));
    return ListingMapper.mapAdToListing(ad);
  }

  public async reportListing(adId: string, reason: string, description?: string): Promise<void> {
    await apiClient.post('/reports', {
      targetType: 'ad',
      targetId: adId,
      reason,
      description,
    });
  }

  public async getListingPhone(id: string): Promise<ListingContactNumberResponse> {
    const response = await apiClient.get<{ data: ListingContactNumberResponse }>(`/listings/${id}/phone`);
    return response.data?.data || response.data;
  }

  public async incrementListingView(id: string): Promise<void> {
    await apiClient.get(`/listings/${id}/view`);
  }
}
