import * as ImagePicker from 'expo-image-picker';
import { IImagePicker, PickImagesResult } from '../application/IImagePicker';
import { PickedImage } from '../domain/PickedImage';

/**
 * ExpoImagePicker — concrete native implementation of IImagePicker.
 *
 * Encapsulates native expo-image-picker calls, permission checks, asset parsing,
 * and cancellation handling. Maps native assets to PickedImage value objects.
 */
export class ExpoImagePicker implements IImagePicker {
  public async pick(): Promise<PickImagesResult> {
    return this.select('library');
  }

  public async captureFromCamera(): Promise<PickImagesResult> {
    return this.select('camera');
  }

  private async select(source: 'library' | 'camera'): Promise<PickImagesResult> {
    const camera = source === 'camera';
    try {
      const permission = camera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        return {
          success: false,
          reason: 'permission-denied',
          message: camera ? 'Permission to access camera was denied.' : 'Permission to access photo library was denied.',
        };
      }

      const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8 };
      const pickerResult = camera
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync({ ...options, allowsMultipleSelection: true });
      if (pickerResult.canceled) {
        return { success: false, reason: 'cancelled' };
      }

      const images: PickedImage[] = (pickerResult.assets || [])
        .filter((asset) => Boolean(asset.uri))
        .map((asset: ImagePicker.ImagePickerAsset) => ({
          uri: asset.uri,
          width: asset.width,
          height: asset.height,
          fileName: asset.fileName ?? undefined,
          mimeType: asset.mimeType ?? 'image/jpeg',
        }));

      return { success: true, images };
    } catch (error) {
      const fallback = camera ? 'Unknown camera error' : 'Unknown image picker error';
      const message = error instanceof Error ? error.message : fallback;
      return { success: false, reason: 'error', message };
    }
  }
}
