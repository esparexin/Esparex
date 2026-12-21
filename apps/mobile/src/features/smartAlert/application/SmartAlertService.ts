import type { SmartAlertRecord as SmartAlert, SmartAlertCreatePayload, SmartAlertUpdatePayload } from '@esparex/contracts';
import { ISmartAlertRepository } from './ISmartAlertRepository';

export class SmartAlertService {
  constructor(private readonly smartAlertRepository: ISmartAlertRepository) {}

  async getSmartAlerts(): Promise<SmartAlert[]> {
    return this.smartAlertRepository.getSmartAlerts();
  }

  async createSmartAlert(payload: SmartAlertCreatePayload): Promise<SmartAlert> {
    return this.smartAlertRepository.createSmartAlert(payload);
  }

  async updateSmartAlert(id: string, payload: SmartAlertUpdatePayload): Promise<SmartAlert> {
    return this.smartAlertRepository.updateSmartAlert(id, payload);
  }

  async deleteSmartAlert(id: string): Promise<void> {
    return this.smartAlertRepository.deleteSmartAlert(id);
  }
}
