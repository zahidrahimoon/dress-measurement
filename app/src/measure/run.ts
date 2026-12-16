/** One person, two photos, everything on the phone: decode -> detect -> measure -> retake check -> size per garment item. */
import {RGB} from './image';
import {detect, Models} from './perception';
import {View} from './geometry';
import {allocate, Calibration, checkViews, garment, measureViews, retakeReasons, Sex, SizeChart} from './pipeline';

export type Input = {height: number; sex: Sex; weight: number | null; heightMeasured: boolean;
  fit?: string; hem?: string; paincha?: string; charts?: SizeChart[]; calibration?: Calibration};

export async function measurePhotos(front: RGB, side: RGB, input: Input, models: Models) {
  const t0 = Date.now();
  const f = await detect(front, models);
  const s = await detect(side, models);
  const res = measureViews(new View(f.mask, f.kp), new View(s.mask, s.kp), input.height, input.sex, input.weight,
    input.heightMeasured, input.calibration || {});
  const notes = [...checkViews(f, s), ...res.notes];
  return {
    ...res,
    notes,
    retake: retakeReasons(f, s),
    garment: garment(res.body_cm, input.sex, input.fit, input.hem, input.paincha),
    sizes: (input.charts || []).map(c => allocate(res.body_cm, c)),
    front: {kp: f.kp, w: front.w, h: front.h, top: new View(f.mask, f.kp).top, bottom: new View(f.mask, f.kp).bottom},
    ms: Date.now() - t0,
  };
}
export type RunResult = Awaited<ReturnType<typeof measurePhotos>>;
