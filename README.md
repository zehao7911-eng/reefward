# Reefward

Plant a coral, turn the tide, and hold Feed to send nutrients through a miniature reef. Six authored sanctuaries introduce more planting beds and distinct coastal, kelp, grotto and ruin scenery. Three coral forms grow in response to real nutrient deliveries. Current-aligned beds grow faster. Blossoming corals attract tropical visitors.

A restored reef earns one star. Using all three coral types earns another. Giving every coral at least two aligned nutrient deliveries earns the third. Nine fish species can enter the journal. Six total stars unlock gold planting beds and twelve unlock the pearl halo. These cosmetics are also optional rewards for confirmed GameWave like/direct-comment callbacks.

Touch a glowing + bed to plant the selected coral. Tap or drag the current dial (wide screens also have current arrows), then tap or hold Feed. Drag open water to inspect the 3D scene. Keyboard 1–3 selects coral, left/right changes the current, Space sends nutrients, and Escape pauses.

Progress is saved under reefward-v1. A partly grown reef and fish state can be continued after reload. The game pauses when the page is hidden. GameWave remains optional at startup, with only the reefward game envelope read/written. Local storage flags belong to the current browser. Cross-device progress depends on host save availability.

Open index.html in a WebGL browser or serve this directory from a static host. Both index.html and standalone.html include the code and Three.js. No CDN, external models, fonts or media are needed to play. Rebuild with Python 3 by running build.py. Run node core-tests.mjs and node sdk-tests.mjs for game logic and mocked host checks.

The fish behavior and growth system in life-source.mjs is a JavaScript port of actual gameplay code from cxreiff/lifecycler, commit c7b72421f5bd1109de6c6641c5188ee37adb5351. It adapts nearest-pellet ranking, movement toward food, fourfold feeding pursuit, satiation gain and ten-second growth updates. Upstream Rust snapshots and MIT license are in upstream/. Reefward keeps fish alive to maintain a relaxing gardening loop. The original is a Rust/Bevy terminal aquarium, and this release is a browser adaptation with new coral and current mechanics.

Original 3D models, shaders, UI and synthesized music were written for Reefward. Coral Crown on Rezona informed the coral/reef/current direction. Reference code, artwork, sounds and characters are not included. Three.js is MIT licensed, with its notice in vendor/THREE-LICENSE.txt.

