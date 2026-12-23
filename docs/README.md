# Code2Object project page

Serve this folder as a static site. There is no build step. To preview from the repository root, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs` and open [the local page](http://127.0.0.1:8000/).

## Release checklist

1. Fill `code` and `dataset` in the `releases` object at the top of [assets/site.js](assets/site.js). Empty URLs keep the corresponding buttons marked “Soon”.
2. Place the two self-contained, uncompressed GLB exports in `docs/assets/models/`. Set `models.raygun` and `models.stage` to their paths relative to `docs/`, such as `assets/models/raygun.glb`. Empty paths show the recorded renders and skip all model requests. A populated path enables **View 3D** for that run. Use HTTP to preview GLB loading.
3. Replace `assets/Code2Object.pdf` when the final report is ready. The current web copy preserves the draft repository URLs in the manuscript. To refresh from a compiled report, run the following from the repository root with Ghostscript installed.

   ```sh
   gs -q -dBATCH -dNOPAUSE -sDEVICE=pdfwrite -dCompatibilityLevel=1.6 -dPDFSETTINGS=/ebook -sOutputFile=docs/assets/Code2Object.pdf main.pdf
   ```

## Data and visuals

- [assets/results.js](assets/results.js) mirrors `tables/task_results.tex`, `native_3d_results.tex`, `harness_comparison.tex`, and `harness_ablation.tex`. Keep the reported paired changes when updating the harness results.
- The benchmark section displays `assets/img/benchmark_gallery.jpg` from `figures/benchmark_overview/stage_labels.pdf` and a WebP preview of `assets/img/final_400_stage.png`. The viewer opens the full PNG on demand.
- The walkthrough in [assets/site.js](assets/site.js) uses the saved states and scores under `figures/harness_walkthrough/` and `figures/harness_walkthrough/concert_stage/`. The images in `assets/runs/` follow the step numbers. Benchmark and method images in `assets/objects/` come from the taxonomy, teaser, and framework slides.
- [assets/aircraft.js](assets/aircraft.js) builds the illustrative airplane separately. The three `aircraft-*.webp` files provide matching stills on devices without WebGL 2.
- The default appearance follows the system. The monitor icon restores automatic switching after a manual choice.
- The site bundles Three.js r180 with GLTFLoader and Latin subsets of Inter, Nunito Sans, Source Serif 4, and JetBrains Mono. Their licenses are in `assets/vendor/` and `assets/fonts/`.
