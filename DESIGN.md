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
