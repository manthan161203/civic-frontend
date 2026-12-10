import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import MapView, {
  Marker,
  Polyline,
  Callout,
  PROVIDER_GOOGLE as GOOGLE_PROVIDER,
} from 'react-native-maps';

// Expo Go on iOS ships without the Google Maps SDK, so asking it for Google Maps draws an empty
// grey box. There the screens get no provider, which means Apple Maps. Our own iOS builds and
// every Android build keep Google Maps.
const isExpoGoOnIos =
  Platform.OS === 'ios' && Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

export const PROVIDER_GOOGLE = isExpoGoOnIos ? undefined : GOOGLE_PROVIDER;

export default MapView;
export { Marker, Polyline, Callout };
