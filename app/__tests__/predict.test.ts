/** Predict from height + weight, step sizes, learn from try-on outcomes. */
import {CHARTS} from '../src/measure/pipeline';
import {bodyFromHW, learnedOffset, Outcome, predictSizes, stepSize} from '../src/measure/predict';

const chart = (n: string) => CHARTS.find(c => c.name === n)!;

test('height + weight gives a plausible body and sizes', () => {
  const b = bodyFromHW('male', 175, 75);
  expect(b.chest).toBeGreaterThan(90);
  expect(b.chest).toBeLessThan(110);
  const [shirt] = predictSizes(b, [chart('men_kameez_example')], 'male', 'hw', []);
  expect(['M', 'L']).toContain(shirt.size);
  expect(shirt.second).not.toBe(shirt.size);
  expect(shirt.offset_cm).toBe(0);
  expect(bodyFromHW('male', 175, 95).chest).toBeGreaterThan(b.chest);
});

test('size steps keep the length on a chest + length chart', () => {
  const j = chart('men_jacket_example');
  expect(stepSize(j, '40R', 1)).toBe('42R');
  expect(stepSize(j, '40L', -1)).toBe('38L');
  expect(stepSize(j, '46R', 1)).toBeNull();
  expect(stepSize(chart('men_kameez_example'), 'M', 1)).toBe('L');
});

test('outcomes shift later predictions, shrunk while data is thin', () => {
  const c = chart('men_kameez_example');
  // people predicted at chest 99 cm (size M, 93-100) who all kept L (100-107, centre 103.5): +4.5 cm each
  const o = (n: number): Outcome[] => Array.from({length: n}, () => ({chart: c.name, sex: 'male', method: 'hw', height: 175, weight: 75,
    primary_cm: 99, predicted: 'M', kept: 'L', at: ''}));
  expect(learnedOffset(o(20), c, 'male', 'hw')).toEqual({cm: 2.3, n: 20});
  expect(learnedOffset(o(20), c, 'female', 'hw').n).toBe(0);
  expect(learnedOffset(o(20), c, 'male', 'photo').n).toBe(0);
  const body = {chest: 99, waist: 84, hip: 98, neck: 39, height: 175};
  expect(predictSizes(body, [c], 'male', 'hw', []).map(p => p.size)).toEqual(['M']);
  expect(predictSizes(body, [c], 'male', 'hw', o(200)).map(p => p.size)).toEqual(['L']);
});
