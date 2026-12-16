# Own analysis: how much does the photo add over height + weight? (ANSUR II simulation)

Script: `/home/zahid/360-Office/dress-computervision/analysis/size_assignment_sim.py` (run with the poc venv).
Data: ANSUR II male (US Army, 2012, 6,068 men; tape-measured chest, waist, buttock circumference, stature, weight).
Half used to fit a linear height+weight regression, the other half (2,041 men) to test.
Size chart: the app's example men's kameez chart (S to 3XL, chest/waist/hip ranges about 7 cm wide), same allocation rule as the app.
"Right size" = the size the same rule picks from the true tape measurements.

## Findings (facts from the simulation)
- Height+weight-only regression error (RMSE): chest 3.2 cm, waist 4.4 cm, hip 2.6 cm (men). Women: chest 4.3, waist 4.8, hip 2.9 (from priors.json).
- Height + weight only picks the right size for **74.7%** of men.
- **100%** are right or one size off with height + weight only (no one is two sizes off).
- Simulated photo measurement with random error, alone vs blended with the height/weight estimate:

| photo error (SD) | photo alone | photo + height/weight |
|---|---|---|
| 1 cm | 92.8% | 92.9% |
| 2 cm | 86.1% | 87.9% |
| 3 cm | 78.6% | 83.1% |
| 4 cm | 70.0% | 80.3% |
| 5 cm | 65.5% | 78.9% |

## Inference
- A photo only earns its cost if its girth error is about 2-3 cm or better after calibration. At 4-5 cm (plausible for our uncalibrated pipeline, worse over loose shalwar kameez) it adds only 4-6 percentage points over height + weight.
- Even a perfect 1 cm measurement leaves about 7% "wrong" at size boundaries; fit preference makes the real figure higher. So some try-on is always needed.
- Because almost every miss is a neighbouring size, "predict, then try on the predicted size, then the neighbour if needed" fits nearly everyone in at most two try-ons without any camera.
- Caveats: ANSUR are fit US soldiers measured by trained staff; Pakistani workers differ in body shape and weight distribution (likely larger waist relative to chest), and self-reported weight is noisy. A local calibration set (tape + kept size) is required before trusting any of these numbers. Random-error simulation ignores systematic bias (e.g. loose clothing inflating girths), which is worse than random error.
