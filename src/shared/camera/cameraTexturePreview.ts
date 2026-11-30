import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

/** The patched Android expo-camera can draw into a TextureView, which honours rounded clipping and scroll clips. */
export const cameraTexturePreviewSupported = Platform.OS === 'android' &&
  requireOptionalNativeModule<{ supportsAccordTexturePreview?: boolean }>('ExpoCamera')?.supportsAccordTexturePreview === true;
