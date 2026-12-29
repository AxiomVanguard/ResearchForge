# Documentation visuals

The architecture and Research Mode SVG images are generated from the current package version, number of skill directories, workflow catalog, and successful execution of the public synthetic Research Mode demonstration. They are original diagrams, not screenshots of private research or benchmarks of model efficiency.

~~~sh
node docs/generate-visuals.js
node docs/generate-visuals.js --check
~~~

The second command checks the committed visuals against regenerated content without replacing them. The same check is included in the test suite.

To inspect the real, expandable offline checkpoint dashboards:

~~~sh
node examples/mode/demo.js mode-output
~~~

Open the generated dashboard-before.html and dashboard-after.html in your local browser. They are rendered from the demo plan and checkpoint. For actual research, use mode report on your authorized local inputs and keep private reports out of the public repository.

## Brand artwork and Research Doctor

The static banner and social-preview PNGs are original project artwork, not product screenshots. The illustrated input/check/output panel is schematic. Counts refer to the v0.6 skill, playbook and adapter catalogs. The Doctor diagram is generated from the synthetic demo using `node docs/generate-doctor.js`; `--check` verifies it. All graphics exclude real research material.
