"""Run one TFLite model on a raw input file (test bridge for the TypeScript port's end-to-end test).

    python scripts/run_model.py movenet|deeplab IN.bin OUT.bin
IN is the raw model input (uint8 for movenet, float32 for deeplab); OUT is float32 output.
"""
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from dressmeasure.perception import _net  # noqa: E402

name, src, dst = sys.argv[1:4]
model = {"movenet": "movenet_thunder_f16.tflite", "deeplab": "deeplabv3_257_mv_gpu.tflite"}[name]
it = _net(model)
inp = it.get_input_details()[0]
x = np.fromfile(src, dtype=inp["dtype"]).reshape(inp["shape"])
it.set_tensor(inp["index"], x)
it.invoke()
it.get_tensor(it.get_output_details()[0]["index"]).astype(np.float32).tofile(dst)
