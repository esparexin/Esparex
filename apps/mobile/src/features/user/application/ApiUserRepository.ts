import { USER_ROUTES } from '@esparex/shared';
import { User } from '@esparex/contracts';
import { apiClient } from '../../../infrastructure/api/apiClient';
import { IUserRepository } from './IUserRepository';

export class ApiUserRepository implements IUserRepository {
  async getCurrentUserProfile(): Promise<User> {
    const response = await apiClient.get<User>(`/${USER_ROUTES.USERS_ME}`);
    return response.data;
  }

  async updateProfile(payload: Partial<User>): Promise<User> {
    const response = await apiClient.patch<User>(`/${USER_ROUTES.USERS_ME}`, payload);
    return response.data;
  }
}
