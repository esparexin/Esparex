import type { SmartAlertRecord as SmartAlert, SmartAlertCreatePayload, SmartAlertUpdatePayload } from '@esparex/contracts';

export interface ISmartAlertRepository {
  getSmartAlerts(): Promise<SmartAlert[]>;
  createSmartAlert(payload: SmartAlertCreatePayload): Promise<SmartAlert>;
  updateSmartAlert(id: string, payload: SmartAlertUpdatePayload): Promise<SmartAlert>;
  deleteSmartAlert(id: string): Promise<void>;
}
