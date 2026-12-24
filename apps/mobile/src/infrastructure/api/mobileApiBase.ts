import { API_V1_BASE_PATH } from '@esparex/shared';
import { Platform } from 'react-native';

export function mobileApiBase(configured = process.env.EXPO_PUBLIC_API_URL, development = __DEV__): string {
  if (!configured && development) {
    const host = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
    return `http://${host}:5001${API_V1_BASE_PATH}/`;
  }
  if (!configured) throw new Error('Missing EXPO_PUBLIC_API_URL');
  const url = new URL(configured);
  const local = /^(?:localhost\.?|127\..*|0\.0\.0\.0|10\.0\.2\.2|\[::1\])$/i.test(url.hostname);
  if ((!development && (local || url.protocol !== 'https:')) ||
      !/^https?:$/.test(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new Error('Invalid mobile API endpoint');
  }
  return configured.endsWith('/') ? configured : configured + '/';
}
