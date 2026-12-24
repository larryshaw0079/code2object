# Code2Object project page

Serve this folder as a static site. There is no build step. Open [index.html](index.html) directly to preview the airplane, or run `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs` from the repository root and open [the local page](http://127.0.0.1:8000/).

## Release checklist

1. Set `releases.dataset` in [assets/site.js](assets/site.js) when the dataset is public. An empty URL keeps the Dataset button marked “Soon”.
2. Place the two self-contained, uncompressed walkthrough GLB exports in `docs/assets/models/`. Set `models.raygun` and `models.stage` to their paths relative to `docs/`, such as `assets/models/raygun.glb`. Empty paths show the recorded renders and skip requests for those runs. A populated path enables **View 3D** for that run. Use HTTP to preview GLB loading.
3. To refresh `assets/Code2Object.pdf` from a compiled report, run the following from the repository root with Ghostscript installed.

   ```sh
   gs -q -dBATCH -dNOPAUSE -sDEVICE=pdfwrite -dCompatibilityLevel=1.6 -dPDFSETTINGS=/ebook -sOutputFile=docs/assets/Code2Object.pdf main.pdf
   ```

## Data and visuals

- [assets/results.js](assets/results.js) mirrors `tables/task_results.tex`, `native_3d_results.tex`, `harness_comparison.tex`, and `harness_ablation.tex`. Keep the reported paired changes when updating the harness results.
- The benchmark section displays `assets/img/benchmark_gallery.jpg` from `figures/benchmark_overview/stage_labels.pdf` and a WebP preview of `assets/img/final_400_stage.png`. The viewer opens the full PNG on demand.
- The walkthrough in [assets/site.js](assets/site.js) uses the saved states and scores under `figures/harness_walkthrough/` and `figures/harness_walkthrough/concert_stage/`. The images in `assets/runs/` follow the step numbers. Benchmark and method images in `assets/objects/` come from the taxonomy, teaser, and framework slides.
- [assets/aircraft.js](assets/aircraft.js) loads the [airplane reconstruction](assets/models/aircraft.glb) for the introduction. Scrolling rotates the model through Shaded, Parts, and Wireframe at viewport sizes of at least 960 × 680 CSS pixels with reduced motion off. The three `assets/objects/aircraft-*.webp` stills cover loading and browsers without WebGL 2.
- The default appearance follows the system. The monitor icon restores automatic switching after a manual choice.
- The site bundles Three.js r180 with GLTFLoader and Latin subsets of Inter, Nunito Sans, Source Serif 4, and JetBrains Mono. Their licenses are in `assets/vendor/` and `assets/fonts/`.

## Local airplane preview

Browsers restrict fetching a GLB from a `file://` page. Only direct file previews load `aircraft.local.js`, which contains the same GLB compressed with gzip. When replacing the airplane, refresh this copy from the repository root.

```sh
python3 - <<'PY'
from pathlib import Path
import base64, gzip
model = Path("docs/assets/models/aircraft.glb")
data = base64.b64encode(gzip.compress(model.read_bytes(), mtime=0)).decode("ascii")
model.with_suffix(".local.js").write_text(f'// Generated from aircraft.glb for file previews. See docs/README.md.\ndocument.currentScript.gzip="{data}";\n')
PY
```
