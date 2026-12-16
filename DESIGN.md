# Canonical design record — concept-01

## Agreed direction (2026-12-14)

- Circular, stackable measuring cups; each has a captive retractable bottom, and common top/bottom connections. Lids sold separately. With all bottoms open, ingredients form one continuous storage column.
- One flexible circular membrane, one stationary anchor, one traveling attachment, one operating string. The moving point travels around the inner circumference like an internal zipper. No iris blades, central pivot, second operating string or loose divider.
- The desired thumb control travels around the circumference; a closed-position latch and press-to-release reopening are desired. Gentle rocking may help closure through flour.
- Affordable, simple, durable, cleanable. Circular housing protrusion at most one inch beyond the cup wall. Exact dimensions and material choices are not finalized.
- Modules are independently sold calibrated cups; closure geometry and connector contributions must be accounted for in actual volume. Flour density and packing remain distinct from volume accuracy.

## Approved visual reference

The user selected the previous interactive membrane illustration (angled cutaway, 84% state). Its original 28-sector, 5-radial-step approximate length-constraint mesh is preserved in `model.js`, along with the original projected geometry, shading, anchor, cord and thumb tab. The original 100% visual sweep stops short of a full turn; preserve this as a visual reference rather than implying an airtight seal. It is not a physically validated solver: no cloth self-collision, progressive track feed, real cord tension, ingredient simulation, force, material model or measured leakage.

## Proposed / unresolved

- Membrane edge capture and release, fabric storage when open, overlap at closure, actual seal, supporting the contents, dust tolerance, washability, restoring force and latch construction.
- The second illustration proposes a separate standardized bayonet-style connector. It does not prescribe final geometry; the lug count, rotation and illustrated engagement are design study parameters only. Connector and closure actuator must remain independent.
- No validated CAD dimensions, physical test results, costs, material or food-contact compliance. Do not silently promote guesses to requirements.

## Source-of-truth rule

Read this record before changing the design. `model.js` is the single source for illustration geometry and the membrane algorithm. All views reuse it. New cuts or stack studies must use the same gate renderer and model; separate demonstrators may be added only as explicitly labeled experiments. Update this record when the user approves a design change. Do not treat a new rendering or illustrative parameter as evidence of physical performance. Record measurements only after real tests.

## Public presentation

The shareable site is a nearly wordless set of interactive dioramas. Labels are optional, hidden by default; essential interaction controls remain visible. Keep technical caveats and design decisions in this record rather than duplicating explanatory prose on the website. This is a presentation change only: the approved membrane mesh and proposed connector are unchanged.

## Walkthrough and shared vocabulary

Use **cup** for one measured module, **membrane** for its retractable bottom, **thumb tab** for the actuator, **fixed anchor**, **moving attachment**, **cord**, **retaining track**, **stack lock** for the separate connector, **top lid** and **base lid** for the optional closures. Use open/close for membranes and stack/detach for cups. Avoid calling the membrane a lid or implying that a stack lock is a membrane latch. Canonical UI vocabulary is exported from `walk-model.js`.

The public walkthrough illustrates building a stack, filling it with flour, isolating the bottom cup, isolating and removing a middle cup, and relocating an empty top cup to the bottom. All cups retain their own bottom membrane. Close the membrane immediately above a target to retain the upper column and close the target's own membrane before detaching it. Keep the base lid under the lower column when removing a middle cup. For relocation, close the source's bottom membrane before transferring the base lid and moving the empty cup underneath; open the source membrane to fill the new bottom cup, then close it again. Both detach and release options are illustrated for a bottom cup.

The walkthrough is a discrete ideal-volume model in quarter-cup units, not a powder-flow solver. It assumes perfect isolation and settling, full cups where selected, compatible stack locks and manually supported detached sections. Illustrative lid attachment and flour fill are not new engineered parts. No proof of leak-tightness, closure under load, volumetric precision or safe detachment is implied. The membrane geometry is unchanged and reused from the shared renderer. Presentation terminology is a proposed working vocabulary.

## Presentation language and stack study

The public visual grammar follows pre-midi / pre-programmed: black canvas, monospace, thin square borders, bracketed text controls and restrained signal color. The AllNeeds physical-device approach informs object-centered interaction. The approved membrane mesh remains unchanged. The stack and walkthrough share one cup renderer with a shallow side projection. The proposed stack lock has an unwrapped slot view showing insertion followed by rotation, not a finalized mechanical profile. No geometry or dimensions are newly approved. The walkthrough models ideal flour conservation, not physical flow.

## Visual revision and direct examples (2026-12-15)

All dioramas use one cup/gate renderer and the same black, monospace presentation. The user wants a flush curved thumb grip, not a projecting lever. Its arc and width are illustration parameters in model.js, not CAD dimensions. The cup renderer rotates the grip, attachment, lugs and witness marks with the body. The connector view is now a projected circular entry/turn study rather than an unwrapped slot. It is still illustrative. The earlier open mesh hung down through adjacent cups because the solver does not model material storage. For the open endpoint only, show a schematic parked membrane in the retaining track; this is the desired appearance, not a solved retraction mechanism. The original deformable mesh algorithm is retained for intermediate positions.

Four directly selectable examples (bottom detach, bottom release, middle isolation, empty top relocation) are separate from the custom build route but use the same state machine, cup renderer and conserved flour quantities. The builder shows seating then twist-to-lock; the empty-top relocation includes a lock step. Flow particles are illustrative, not a physics simulation. All connections and exact dimensions remain unvalidated.

The empty-top example explicitly removes/replaces the top lid and transfers the base lid after closing the source and empty cup membranes. The step animation is illustrative and respects reduced-motion settings. The original mesh is not modified into a proven storage system.

## Free exploration lab (2026-12-15)

The scripted walkthrough is superseded by a single open-ended workbench. Add measured cups, choose ingredient bags, stack or separate groups at any interface, operate each membrane independently, attach/remove lids, pour continuously into an open top, move a bowl under a stack, and observe the result. There is no prescribed task order or automatic prefill. Use the same cup and gate renderer as the other studies. Optional challenge prompts are deferred until the sandbox works well. The simulator tracks integer thousandths of a cup by ingredient in ordered layers, advances gravity-directed local transfers on 100 ms ticks, conserves quantity including collected and spilled material, and uses a finite bag inventory. The displayed rates, idealized seals, volume, layers and flow are visualization parameters, not experimental measurements or validated powder mechanics. It does not model grain packing, jams, forces, air flow, seal leakage or real granular mixing. The lab uses native-style touch controls within the existing black aesthetic. Shared part vocabulary now lives in model.js; sim-model.js owns sandbox state and flow rules.

Ingredient bags support tap selection plus a continuous pour control, or drag-and-drop directly onto an open stack. The current lab supports up to eight cups for mobile legibility. This is an interface limit, not a product specification. The previous scripted examples are retained in Git history, not in the live app. No challenge checklist is enabled yet.

## Object-first assembly (2026-12-15)

The exploration surface starts with a single empty 1-cup module with its membrane closed; no ingredients or additional parts are automatically placed. The parts tray is hidden behind one add-cup icon. Size thumbnails are draggable, and dropping their bottom near an unobstructed top rim snaps them into the stack; tapping a thumbnail adds a loose cup for accessible operation. A loose existing cup or group can be dragged onto another stack. The model seats, turns to lock, and only then opens the membrane belonging to the newly joined upper cup at that interface. Other membranes (especially the bottommost floor) are unchanged. The automatic opening is a sandbox interaction default, not a requirement for a physical interlock or proof of an automatic mechanism. Flow ticks pause during the short illustrative assembly animation; reduced-motion users receive the same final state immediately. Secondary actions remain behind a compact more-actions disclosure for now. The same canonical cup renderer supplies thumbnails, drag previews, and scene. No new physical assumptions about the membrane are established.

## Discoverable tap interactions (2026-12-15)

The one-cup lab must work without a drag gesture or opening the secondary action menu. An ingredient bag tap starts visible pouring into the selected stack, another tap on that bag stops it, and pouring automatically stops when the reachable supported chamber is full. Dragging a bag remains available. The add-cup control is labeled with two words and positioned immediately above the cup scene, not as a mystery icon in the toolbar. Tapping a size uses the same seat/turn/retract sequence as dragging it onto the selected stack; drag still allows explicit placement. If a top lid obstructs the selected stack, a tapped size is added loose. The automatic fill stop is a simulator usability choice, not a physical dispenser feature. Labels are intentionally minimal but not at the expense of basic discoverability.

## Exhibition order (2026-12-15)

Present the membrane and stack-lock studies first, followed by the interactive ingredient sandbox at the bottom. On wider screens the two technology studies sit side by side and the sandbox spans the row beneath them; on narrow screens the order is membrane, stack, sandbox. No simulation or mechanism behavior changes.

## Clear interactive states and flour-only sandbox (2026-12-15)

Flour is the only sandbox ingredient; remove the sugar and rice options and their unused inventories/rates. The technology demonstrations have explicit endpoint buttons with active states and animated transitions, in addition to their continuous sliders. Open and closed membranes are labeled in place, using an empty or filled circle plus text; the state label is itself the toggle. The seam detach control is available on each joined interface. These are UI cues, not additional physical parts. Cup drawings have a minimum displayed height for legible controls in the sandbox; these are illustrative proportions. The flour bag has a visible Pour/Stop affordance, and secondary actions are labeled More rather than hidden behind an ambiguous ellipsis. Maintain the membrane/stack/sandbox page order and existing physical-model limitations.

The highlighted physical grip also responds to a tap wherever visible, while the adjacent state control remains the larger, explicit alternative. Seam taps use the stable scene pointer handler so redraws during flow do not discard them.

## Optional demonstration within the sandbox

A play icon in the upper right opens an optional, tap-through example using the same sandbox state, rendering, assembly animations and flour clock. The example builds 1 cup, ¼ cup and ½ cup from bottom to top, fills the stack, isolates the middle ¼ cup, detaches it and dispenses into a bowl. It uses no prerecorded ingredient quantities. Each Next advances one operation; Previous restores the previous settled state; Explore keeps the current example as an editable sandbox; Exit restores the prior sandbox (any active pour is stopped). During guided playback manual editing is temporarily disabled. The next step waits for assembly, membrane motion and flour settling to finish. The illustrated top lid, base lid and bowl are accessible as compact accessory objects, not hidden in More. Duplicate actions are removed; rare keyboard-friendly joining and removal alternatives remain under Other actions when relevant. This is a UI change only; the mechanism and granular physics limitations remain unchanged.

The final release step completes the example directly, with no redundant completion step. Its primary next control becomes Explore; the exit control restores the pre-demo state. During movement the primary control describes the operation in progress.

## Compact object workbench

The sandbox uses one compact supply dock for flour, add-cup, top lid, base lid and bowl, one object scene, and a small quantity summary. The old duplicate selection readout is kept only for accessibility; the repeated accessory cards, separate flour card, and More/Other actions disclosure are removed. Secondary stack actions appear only when applicable in a single contextual row. During the guided example the supply dock is temporarily hidden; playback is focused on the scene. The seam controls are small paired separation arrows and membrane state controls sit in reserved side gutters. Attached lids and bowls can be removed directly by tapping their illustrations, as well as from the supply dock. Detached groups use a compact centered bench layout, and bowl and lid rendering reserves vertical space. No change to the ideal-volume simulation, automatic assembly sequence, or physical mechanism is implied. The display proportions and minimum cup heights remain illustrative.

## Terminal visual grammar

The exhibition and sandbox follow the actual pre-midi/pre-programmed monochrome terminal styles: black canvas, grayscale material and text, monospace chrome, square controls and no decorative color. The canonical palette is copied from pre-midi (cyan #08e4ec, red/pink #ff416d, mauve #ba82eb, amber #ffc266). Cyan identifies interactive grips, selection and snap targets; amber is reserved for notices. Red/pink is used only during user-triggered motion: membrane transitions, cup seating and rotation, drag previews, tilted pouring bag and flowing flour. Motion color clears at rest, even at an intermediate slider position. The mechanism geometry, ingredient rules and demonstration remain unchanged. Physical circles/ellipses are not rounded UI corners.

## Locked orientation

The fully locked stack is the common angular reference for all cups. Measurement markings, fixed anchors and witness marks align vertically; membrane actuators also align when their membranes are in the same state. The stack study starts at the required entry angles and turns toward the shared locked orientation rather than accumulating offsets at the locked endpoint. The sandbox aligns the incoming section to the receiving cup: approach to the entry angle, seat, turn into the common orientation, then retract the connecting membrane. Rejoining or relocating a cup does not accumulate rotation. These are illustrative lock-indexing requirements, not validated mechanical dimensions or a new membrane design.

## Dispense, refill, then reconfigure

The narrated example starts with a half-cup base, quarter-cup middle and two-cup reservoir. Fill, seal above the lower two modules, dispense three quarters of a cup, close the bottom and reopen the reservoir to refill the lower chambers. Then isolate and remove the quarter-cup middle module and reconnect the reservoir to the base. The walkthrough uses the same sandbox operations and waits for flow to settle. Short narration beneath the scene describes the operation and its purpose. Manual controls are not drawn during playback; membrane states remain plain annotations. Capacity labels sit outside the transparent walls, with leader lines; thumbnails retain their external size labels. There is no bowl or catch vessel in either mode. Flour leaving an open bottom is tracked as released, distinct from overfill spill, and fades beneath the illustration. Quantities are conserved. Red remains motion-only. This is idealized flow, not validated powder behavior.

## Stable sandbox playback layout

The sandbox and demonstration share one fixed-aspect work surface, one header, one supply/narration row and one footer. Playback substitutes the narration for the supply shelf above the illustration and navigation for the footer readouts; the scene is no longer resized just because playback is entered. The single-stack bottom is anchored to a common baseline and added cups grow upward. The 13 preset steps fit the same 360 × 370 visual canvas; larger custom assemblies can scroll within the fixed frame. The optional expanded cup tray can be restored on exit, with the stage's viewport position preserved where browser scrolling permits. This is a presentation change, not a new physical model.

## Icon-only controls and separation animation

Remove the base lid from the sandbox model and UI; the bottom membrane is the only bottom closure. Both the cyan physical thumb grip (with enlarged invisible pointer target) and the cyan outline/filled circle are interactive in free exploration. Open and closed are accessible names rather than visible words; the demonstration retains passive monochrome circles. The standalone membrane study also uses circle endpoint controls. The seam control uses a static monochrome icon with two horizontal surfaces and outward vertical arrows. The animated GIF was removed because it was too visually complex at control size. The icon is a separation affordance and not a physical part. Remove model-assumptions disclosure and redundant lower readouts from the visible interface; engineering caveats remain here. Narration retains only the concise step title and progress count. Keep the stable canvas and measured dispensing/refill sequence unchanged.

## Continuous workspace and separation

The seam affordance is two simple arrows with a small outward pulse. A seam action reverses the lock turn, then opens a visible gap without changing the drawing scale or rearranging other stacks. Section positions belong to sandbox state and persist through interaction and undo. Dragging a section moves the real section rather than a floating copy; compatible nearby rims snap together through the existing lock and membrane sequence. The canvas can scroll vertically when necessary; it is not a new screen. The guided demonstration uses the same separation animation. The animation and workspace placement are illustrative, not an engineered connector specification.

The workbench uses a constant scale even after separation; when multiple detached sections need more room, scroll within the work surface rather than zooming out. Free placement is bounded by the workspace width and top margin. A single stack retains its visible total fill caption; multiple stacks retain capacity annotations and accessible fill readouts. The guided reassembly moves the isolated quarter module out of the joining path.

## Progressive ingredient flow

Use the animated membrane closure percentage as the flow aperture, rather than freezing the ingredient clock until the actuator reaches its endpoint. A fully closed membrane passes nothing; every nonzero opening permits an illustrative trickle, with the transfer rate increasing linearly to the existing full-open rate. Closing progressively reduces the rate. This applies at the base and between modules, including the membrane opening phase after a stack lock engages. The simulated stream originates near the exposed part of the opening; quantity is conserved in integer thousandths of a cup. The linear rate is an illustration, not a measured granular discharge law: actual flour can bridge or clog at small openings.

## Persistent playback transport

The same physical UI button in the upper-right corner starts the demonstration, advances each operation, indicates busy motion, and finishes into free exploration. Previous, explore, and exit are adjacent in the same header during playback. Step progress shares the left header label. No playback controls remain beneath the scene, and the header height and primary button position are unchanged across modes. The scene and simulation are unaffected.

The persistent playback button uses one centered SVG glyph, changing from play to next-step, red waiting dots, or a completion check. No text is stacked beneath the icon, and its 44px touch target remains fixed. Accessible action names and tooltips remain intact.
