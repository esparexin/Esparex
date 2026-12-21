import * as native from 'expo-image-picker';
import { ExpoImagePicker } from '../ExpoImagePicker';

jest.mock('expo-image-picker', () => ({
  PermissionStatus: { GRANTED: 'granted', DENIED: 'denied' },
  requestMediaLibraryPermissionsAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
}));

const picker = new ExpoImagePicker();
describe.each([
  ['pick', native.requestMediaLibraryPermissionsAsync, native.launchImageLibraryAsync],
  ['captureFromCamera', native.requestCameraPermissionsAsync, native.launchCameraAsync],
] as const)('%s', (method, permission, launch) => {
  beforeEach(() => jest.resetAllMocks());

  it('never launches after denial', async () => {
    jest.mocked(permission).mockResolvedValue({ granted: false, canAskAgain: true, expires: 'never', status: native.PermissionStatus.DENIED });
    await expect(picker[method]()).resolves.toMatchObject({ success: false, reason: 'permission-denied' });
    expect(launch).not.toHaveBeenCalled();
  });

  it('distinguishes cancellation and failure and maps only usable assets', async () => {
    jest.mocked(permission).mockResolvedValue({ granted: true, canAskAgain: true, expires: 'never', status: native.PermissionStatus.GRANTED });
    jest.mocked(launch).mockResolvedValueOnce({ canceled: true, assets: null })
      .mockRejectedValueOnce(new Error('unavailable'))
      .mockResolvedValueOnce({ canceled: false, assets: [
        { uri: '', width: 1, height: 2 },
        { uri: 'file:///photo', width: 3, height: 4, fileName: null },
      ] });
    await expect(picker[method]()).resolves.toEqual({ success: false, reason: 'cancelled' });
    await expect(picker[method]()).resolves.toEqual({ success: false, reason: 'error', message: 'unavailable' });
    await expect(picker[method]()).resolves.toEqual({ success: true, images: [
      { uri: 'file:///photo', width: 3, height: 4, fileName: undefined, mimeType: 'image/jpeg' },
    ] });
    expect(launch).toHaveBeenCalledWith(method === 'pick'
      ? { mediaTypes: ['images'], quality: 0.8, allowsMultipleSelection: true }
      : { mediaTypes: ['images'], quality: 0.8 });
  });
});
