import {
  BasePlanPayloadSchema, PlanPayloadSchema,
  BaseSparePartPayloadSchema, SparePartPayloadSchema,
  smartAlertBodyBaseSchema, smartAlertBodySchema,
  PAYMENT_STATUS, TRANSACTION_STATUS,
} from '@esparex/contracts';
import { colors, COLOR_PALETTE } from '@esparex/mobile-ui';

jest.mock('lucide-react-native', () => ({}));

it('preserves shared package aliases as the same runtime objects for mobile consumers', () => {
  for (const binding of [BasePlanPayloadSchema, BaseSparePartPayloadSchema, smartAlertBodyBaseSchema, PAYMENT_STATUS, colors]) {
    expect(binding).toBeDefined();
  }
  expect(PlanPayloadSchema).toBe(BasePlanPayloadSchema);
  expect(SparePartPayloadSchema).toBe(BaseSparePartPayloadSchema);
  expect(smartAlertBodySchema).toBe(smartAlertBodyBaseSchema);
  expect(TRANSACTION_STATUS).toBe(PAYMENT_STATUS);
  expect(COLOR_PALETTE).toBe(colors);
});
