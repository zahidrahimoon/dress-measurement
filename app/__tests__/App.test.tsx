/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';

jest.mock('react-native-safe-area-context', () => {
  const {View} = require('react-native');
  return {SafeAreaProvider: View, SafeAreaView: View};
});
jest.mock('react-native-vision-camera', () => ({
  Camera: () => null,
  useCameraDevice: () => ({id: 'back'}),
  useCameraFormat: () => undefined,
  useCameraPermission: () => ({hasPermission: true, requestPermission: jest.fn()}),
}));
jest.mock('react-native-sensors', () => ({
  accelerometer: {subscribe: () => ({unsubscribe: jest.fn()})},
  setUpdateIntervalForType: jest.fn(),
  SensorTypes: {accelerometer: 'accelerometer'},
}));
jest.mock('@react-native-async-storage/async-storage', () => {
  const m = new Map();
  return {getItem: async (k: string) => m.get(k) ?? null, setItem: async (k: string, v: string) => { m.set(k, v); }};
});
jest.mock('react-native-blob-util', () => ({fs: {dirs: {CacheDir: '/c', DocumentDir: '/d'}, readFile: jest.fn(), writeFile: jest.fn(), unlink: jest.fn(async () => undefined)}, MediaCollection: {copyToMediaStore: jest.fn()}}));
jest.mock('@react-native-documents/picker', () => ({pick: jest.fn(), keepLocalCopy: jest.fn(), types: {images: 'image/*', csv: 'text/csv', plainText: 'text/plain'}}));
jest.mock('react-native-fast-tflite', () => ({loadTensorflowModel: jest.fn()}));
jest.mock('@bam.tech/react-native-image-resizer', () => ({createResizedImage: jest.fn()}));

test('renders the orders screen', async () => {
  let tree: ReactTestRenderer.ReactTestRenderer | undefined;
  await ReactTestRenderer.act(async () => {
    tree = ReactTestRenderer.create(<App />);
  });
  const text = JSON.stringify(tree!.toJSON());
  expect(text).toContain('Orders');
  expect(text).toContain('Quick measure');
});
