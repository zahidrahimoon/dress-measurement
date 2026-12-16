/**
 * Device glue: load the two TFLite models (react-native-fast-tflite) and decode photos to RGB.
 * Everything runs on the phone; nothing is sent anywhere.
 */
import {loadTensorflowModel, TensorflowModel} from 'react-native-fast-tflite';
import ReactNativeBlobUtil from 'react-native-blob-util';
import ImageResizer from '@bam.tech/react-native-image-resizer';
import {RGB} from './image';
import {base64ToBytes, decodeJpeg, MAX_SIDE} from './photo';
import {Models} from './perception';

let cached: Models | null = null;

/** fast-tflite opens models by URL, and a release build's bundled require() is not one. So the models ship as
 * Android assets (android/app/src/main/assets/models) and are copied once to the app's own folder. */
async function modelFile(name: string): Promise<string> {
  const path = `${ReactNativeBlobUtil.fs.dirs.DocumentDir}/models/${name}`;
  if (!(await ReactNativeBlobUtil.fs.exists(path))) {
    await ReactNativeBlobUtil.fs.mkdir(`${ReactNativeBlobUtil.fs.dirs.DocumentDir}/models`).catch(() => undefined);
    await ReactNativeBlobUtil.fs.cp(ReactNativeBlobUtil.fs.asset(`models/${name}`), path);
  }
  return 'file://' + path;
}

export async function loadModels(): Promise<Models> {
  if (cached) return cached;
  const [mv, dl]: TensorflowModel[] = await Promise.all([
    loadTensorflowModel({url: await modelFile('movenet_thunder_f16.tflite')}, []),
    loadTensorflowModel({url: await modelFile('deeplabv3_257_mv_gpu.tflite')}, []),
  ]);
  const buf = (a: Uint8Array | Float32Array) => a.buffer.slice(a.byteOffset, a.byteOffset + a.byteLength) as ArrayBuffer;
  cached = {
    movenet: (input: Uint8Array) => new Float32Array(mv.runSync([buf(input)])[0]),
    deeplab: (input: Float32Array) => new Float32Array(dl.runSync([buf(input)])[0]),
  };
  return cached;
}

export {decodeJpeg};

/** Photo file -> upright RGB (longest side <= maxSide). The phone's native code shrinks and rotates the
 * photo first, so the JavaScript JPEG decoder only handles about one megapixel. The temp copy is deleted. */
export async function readPhoto(pathOrUri: string, maxSide = MAX_SIDE): Promise<RGB> {
  const uri = pathOrUri.startsWith('file://') || pathOrUri.startsWith('content://') ? pathOrUri : 'file://' + pathOrUri;
  const small = await ImageResizer.createResizedImage(uri, maxSide, maxSide, 'JPEG', 95, 0, undefined, false,
    {mode: 'contain', onlyScaleDown: true});
  try {
    const b64 = await ReactNativeBlobUtil.fs.readFile(small.path, 'base64');
    return decodeJpeg(base64ToBytes(b64));
  } finally {
    ReactNativeBlobUtil.fs.unlink(small.path).catch(() => undefined);
  }
}
