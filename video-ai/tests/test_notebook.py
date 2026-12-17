"""Offline notebook smoke tests. These do not run the model or validate video quality."""
import ast
import contextlib
import json
from pathlib import Path
import sys
import tempfile
import types
import unittest
from unittest.mock import patch

NOTEBOOK = Path(__file__).resolve().parents[1] / "Lunyx_Video.ipynb"


class NotebookTests(unittest.TestCase):
    def setUp(self):
        self.notebook = json.loads(NOTEBOOK.read_text(encoding="utf-8"))
        self.code = ["".join(c["source"]) for c in self.notebook["cells"] if c["cell_type"] == "code"]

    def test_format_and_syntax(self):
        self.assertEqual((self.notebook["nbformat"], self.notebook["nbformat_minor"]), (4, 5))
        self.assertEqual(len(self.code), 5)
        ids = [c["id"] for c in self.notebook["cells"]]
        self.assertEqual(len(ids), len(set(ids)))
        for cell in self.code:
            ast.parse(cell)

    def test_generation_cell_connects_parameters_and_output(self):
        calls = {}
        class Generator:
            def __init__(self, device): calls["device"] = device
            def manual_seed(self, value): calls["seed"] = value; return self
        torch = types.SimpleNamespace(inference_mode=contextlib.nullcontext, Generator=Generator)
        def pipeline(**kwargs):
            calls["parameters"] = kwargs
            return types.SimpleNamespace(frames=[["frame"]])
        def export(frames, filename, fps):
            calls["export"] = (frames, fps)
            Path(filename).write_bytes(b"mock video")
        display = types.ModuleType("IPython.display")
        display.Video = lambda *args, **kwargs: (args, kwargs)
        display.display = lambda value: calls.update(displayed=value)
        ipython = types.ModuleType("IPython")
        ipython.display = display
        with tempfile.TemporaryDirectory() as tmp, patch.dict(sys.modules, {"IPython": ipython, "IPython.display": display}):
            source = self.code[3].replace('Path("/content/lunyx-video")', f'Path({tmp!r})')
            env = {"torch": torch, "pipe": pipeline, "export_to_video": export}
            exec(compile(source, "generation-cell", "exec"), env)
            self.assertEqual(calls["parameters"]["num_frames"], 32)
            self.assertEqual(calls["parameters"]["num_inference_steps"], 25)
            self.assertEqual(calls["export"], (["frame"], 8))
            self.assertTrue(env["output_path"].is_file())
            self.assertIn("displayed", calls)


if __name__ == "__main__":
    unittest.main()
