# Decision log

This log records choices the project owner has confirmed. Open questions belong in [Decisions](https://github.com/users/timjonaswechler/projects/3/views/1). For day-to-day instructions, see the [working agreement](AGENTS.md).

## E-001

**Where project information lives** · Accepted 2026-12-27 · **Active**

**Decision.** Keep tasks, priorities, progress, handoffs and open questions in the [private GitHub Project](https://github.com/users/timjonaswechler/projects/3). Keep the project goal, research, catalog, technical evidence and confirmed decisions in the project folder.

**Reason.** Priorities change more often than the underlying research. One home for each kind of information lets a new contributor find the current state without reconciling several status reports or searching old conversations.

**Effect.** A work item points to the relevant files and stable identifiers. The roadmap explains goals and dependencies. Reordering work changes the backlog. A discussion becomes a lasting decision only after explicit confirmation and recording here.

## E-002

**Handling new ideas and defects during an assignment** · Accepted 2026-12-27 · **Active**

**Decision.** The agent classifies new information against the agreed outcome. Fix defects within the assignment and repeat the affected check. A review-only assignment ends with findings. Defer unrelated ideas, record missing prerequisites and continue independent work. Changes to the objective, underlying model or priorities require agreement with the owner.

**Reason.** The owner should be free to suggest ideas without turning every suggestion into additional work. A stable completion check lets the agent finish the current task.

**Effect.** A question about volcanism during a plate motion study can become a research item. If the study depends on the answer, identify the affected step and explain the options. Adding volcanism to the model requires an explicit change of scope.

## E-003

**The first observable change in the world** · Accepted 2026-12-28 · **Active**

**Decision.** Treat the reproducible starting world and its location queries as an independently testable milestone. The first end-to-end outcome is autonomous, locally explainable deformation. Continental breakup is a later goal.

**Reason.** A location query at the start can establish which material is present and which plate carries it. Following that material over time also tests whether the world can explain a change without the player prescribing it. Requiring a complete split would add questions about fracture propagation and the fate of separated material.

**Effect.** The game must be able to explain why material between two stable continental cores deforms or stays stable. A quiet world is valid, but at least one seed must demonstrate actual deformation. Movement of an intact rigid plate alone cannot demonstrate it. See the [roadmap](weltenbau/vertiefung/synthese/Roadmap.md) for the proposed checks.

## E-004

**When relief develops** · Accepted 2026-12-28 · **Active**

**Decision.** Relief evolves during the simulation alongside the geological processes that shape it.

**Reason.** Two places with the same elevation today may have different histories of uplift and subsidence. The game needs to explain the terrain at the time of an event as well as its present shape.

**Effect.** Compare terrain and material at the same world time. Keep changes in ground elevation distinct from changes in water level. This decision leaves open how relief affects subsequent deformation and when regional routes enter the plan. See the [roadmap](weltenbau/vertiefung/synthese/Roadmap.md).

## E-005

**Order of tectonic and terrain studies** · Accepted 2026-12-28 · **Active**

**Decision.** Study each tectonic process together with its immediate effects on relief. Begin with the starting world and local deformation, then examine continental breakup, ocean formation and subduction, followed by accretion and collision. Test partial contact and its terrain history before regional routes. Erosion, sediment transport, full river systems and climate interactions come later.

**Reason.** Comparing material and terrain through the same event lets us check the geological explanation early. Explaining a route also requires evidence about water supply and connectivity. Those inputs can be assessed separately.

**Effect.** This order guides the [investigations](weltenbau/vertiefung/synthese/Roadmap.md#untersuchungsfolge). Each generated world follows its own history. Existing subduction zones remain part of the starting world. The first outcome in [E-003](#e-003) includes evolving relief as agreed in [E-004](#e-004). How terrain feeds back into deformation remains open.

## E-006

**Spatial distribution of deformation** · Accepted 2026-12-28 · **Active**

**Decision.** The first outcome in [E-003](#e-003) must explain where material deforms between the stable cores, how strongly it deforms across the region and why neighboring areas can respond differently. Regional vector detail must reflect that history.

**Reason.** The same increase in distance between the cores can result from extension across a broad region or from extension concentrated in a narrow band. The two histories imply different answers at a location.

**Effect.** Compare the history of the same material across and along the affected zone, including surrounding areas that may remain stable. A uniform response is valid when the conditions explain it. See the [spatial comparison](weltenbau/vertiefung/synthese/Roadmap.md#verteilung).

## E-007

**Acceptance criteria for the first autonomous deformation** · Accepted 2026-12-28 · **Active**

**Decision.** At least one seed must produce explainable deformation between stable continental cores. Compare the same material across and along the affected zone and query the terrain at matching dates. Repeating the run must reproduce the history. In a control without load or stored stress, a marked weakness alone must cause neither extension nor fracture.

**Reason.** A change in the distance between cores can hide where deformation occurred. A repeat tests reproducibility. The unloaded control exposes a rule that treats a weakness as a source of force.

**Effect.** Apply these [checks](weltenbau/vertiefung/synthese/Roadmap.md#abnahme-verformung) to the outcome in [E-003](#e-003), including [evolving relief](#e-004) and [regional detail](#e-006). A quiet seed is valid. Continental breakup and erosion remain later studies under [E-005](#e-005). The criteria define what to verify. Evidence requires a generator run.

## E-008

**Ownership of the geological world** · Accepted 2026-12-28 · **Active**

**Decision.** An engine-independent Rust library owns the world state, simulation time, material history, saving, loading and queries. A Bevy plugin connects the game and its views to the library. The same operations must work without Bevy or a renderer.

**Reason.** A player can revisit a location after its original material has moved elsewhere. Both histories must remain available after unloading a region or reopening a save. A persistent Bevy ECS world could also run without rendering. Keeping the records in the library lets the game and isolated checks ask the same questions directly.

**Effect.** The library controls stable identities and dated events. Bevy can discard and rebuild views without changing geological history. The plugin must keep those views consistent with the state they show. The [worked example and alternatives](ARCHITECTURE.md) explain the trade-off. Crate layout, storage format and mechanics remain open.

## E-009

**Geological features on the sphere** · Accepted 2026-12-29 · **Active**

**Decision.** A geological feature has its own identity and a dated location on the sphere. It can refer to a point, a line or curve, a polygon, or just a section of a curve or part of an area. The seed can generate these geometries directly. Adjacent polygons may share a boundary. A fault may follow only part of it.

**Reason.** If cell addresses determine material IDs and contours, changing resolution can change what exists. The projected cube in [TECH-03](INITIAL_WORLD.md#1-obtain-the-abstract-faces) was chosen for hand-checkable examples. Its 864 faces are specific to that test.

**Effect.** Calculation meshes, drawing triangles and spatial indexes may be rebuilt. Their edges alone cannot create a geological boundary or constrain where a feature begins or ends. The curve representation and numerical methods remain open.

**Check.** Place an irregular polygon on the sphere, attach a feature to a proper subarc with both endpoints between polygon vertices, and place a point inside. Query the point and the boundary inside and outside that subarc. Repeat with a different mesh crossing the contour. Require the same IDs, feature extent, neighbors and answers within declared geometric tolerances. An extra mesh edge through the interior must leave the material intact.

## E-010

**Contours in each view** · Accepted 2026-12-29 · **Active**

**Decision.** Draw the geometry of the object or layer shown at the selected date. A filled region and its outline must follow the same contour. A fault follows only its recorded section of a curve. A point symbol stays anchored at the point's location.

**Reason.** Several objects can occupy the same place while having different boundaries. For example, continental crust can extend under the sea. Drawing the shoreline as the crust boundary would hide the submerged part.

**Effect.** Derive display triangles from the relevant [feature geometry](#e-009). Preserve shared edges without gaps as the view changes scale. Picking must identify the object shown. This leaves the number and design of calculation meshes open.

**Check.** Show a coastal region with a submerged shelf. Switch between land and continental crust. The land fill ends at the shore and the crust fill extends to the crust boundary. Change only water level on a sloping coast. The shoreline moves while the crust boundary stays fixed. Inspect a point between the two contours in each view.

## Maintaining the log

- Give each new decision the next unused `E-NNN` heading. Record its original acceptance date, **Active** status, decision, reason and practical effect. Keep routine execution details in the work item.
- If a decision changes, preserve its original text, date and heading. Replace **Active** with **Superseded**. Record the change date and link forward using `Superseded by [E-NNN](#e-nnn)`. In the new entry, link back with `Replaces [E-MMM](#e-mmm)`. Use the actual identifiers for both links. Update current instructions and affected work items in the same change.
- Follow the links from the old identifier to exactly one active decision. Check that the successor links back and the current instructions agree. Keep historical references readable.
- Write a separate architecture decision record (ADR) only for a choice that is costly to reverse, surprising without context and made between meaningful alternatives. Link the rationale and trade-offs from this log. See [Matt Pocock’s ADR criteria](https://github.com/mattpocock/skills/blob/main/skills/engineering/domain-modeling/ADR-FORMAT.md).

## E-011

**Inherited outer ocean at the starting date** · Accepted 2026-12-30 · **Active**

**Decision.** Start with one connected continent on one plate. Keep material throughout the inherited ocean and active subduction on local stretches. Leave the remaining outer-ocean plate boundaries unresolved at the starting date.

**Reason.** A known patch of seafloor and the polarity of a nearby trench do not identify a boundary across the far side of the planet. A complete partition would add an assumed history. Starting with a single global plate would instead require an explanation for the onset of subduction and change [E-005](#e-005).

**Effect.** Require complete material coverage. Report where plate membership is unknown. A local front identifies the upper and lower sides and the attached slab. Two fronts alone establish neither shared nor distinct global lower plates. Keep regional heat in model C. The first fracture and motion remain outcomes. See the [starting-world checks](INITIAL_WORLD.md#starting-world-contract).

**Check.** Inspect the continental interior, the two sides of a marked trench and a remote patch of inherited ocean. The last must have material, provenance and an unresolved plate assignment. After saving, restoring without a seed and refining the calculation mesh, these answers must persist. No plate edge may appear at an unmarked extension of the trench.

## E-012

**Material weakness as a local field** · Accepted 2026-12-30 · **Active**

**Decision.** Derive local resistance to deformation from material composition and state, including inherited structure and prior deformation where known. Show relative weakness as a gradient that can vary within a material. A mapped fault or suture can contribute to the field. Its outline cannot prescribe a uniform weak area. [Regional temperature](INITIAL_HEAT.md) is a separate input.

**Reason.** A binary flag forces a whole region to share one response. Copying thermal values would lose differences between materials at the same temperature. A continuous color scale can also show real jumps at material contacts without smoothing them away.

**Effect.** Carry inherited properties with the material. Query resistance independently of display triangles. The model still needs a loading regime, units and a constitutive law. Report missing values as unknown. The [existing starting profile](INITIAL_WORLD.md#inherited-weakness-at-the-starting-date) contains a provisional flag and cannot yet supply this field.

**Check.** At fixed temperature compare different compositions and then vary prior damage within a single material. Repeat the same samples after changing only the display mesh. Preserve physical differences and the [unloaded control](#e-007). A gradient alone cannot initiate motion or draw a future rupture.

## E-013

**Using inherited fronts in the starting-world prototype** · Accepted 2026-12-31 · **Active**

**Decision.** Accept the observed millimetre-scale uncertainty in inherited front positions for the starting-world prototype. Use its recorded fronts as the reference for the independent [thermal layer](INITIAL_HEAT.md). Track the loss of contact under cyclic reindexing separately in [BUG-02](https://github.com/users/timjonaswechler/projects/3/views/2?pane=issue&itemId=364188233).

**Reason.** Changing the first vertex of a closed boundary moved a tip by about 2.95 mm at a radius of 6000 km in a synthetic example. Two original tip queries lost their contact. The 257 generated worlds passed the existing checks. Thermal samples can be verified against fixed geometry while the contact defect remains open.

**Effect.** This exception applies only to the observed positional uncertainty. Keep the existing geometric tolerances and report the failed contact check separately. A contact used for motion still needs evidence that its identity survives a change in vertex order.

**Check.** Vary only the thermal state and preserve each front, its endpoints, banks and slab links. During integration, repeat the cyclic reindexing cases and report the contact results independently of thermal coverage.

## E-014

**Geometry and load transfer of a descending slab** · Accepted 2027-01-01 · **Active** · [DEC-15](https://github.com/users/timjonaswechler/projects/3/views/1?pane=issue&itemId=365535158)

**Decision.** Represent the descending slab as a geological vector object with its own geometry at depth, material history and dated connection to the lower plate. In option C of the [interactive cross-section](docs/decisions/dec-15.html), geometry and coupling determine where the distributed load in B can act. Keep A, the concentrated edge load, as a comparison. Count each physical load once.

**Reason.** Two load distributions can give the same total force beyond the contact zone while transmitting different forces inside it. The [regional deformation check](#e-006) needs that distinction.

**Effect.** Resolve the spatial transfer for cuts inside the zone. Outside it, an equivalent edge load must preserve both force and moment. Unknown coupling or traction leaves the dependent response unresolved. The choice sets no force, dip, detachment rule or numerical method. The letters in this drawing are independent of the [TECH-04 driver switches](TECTONIC_DRIVERS.md#matched-comparison).

**Check.** Open the HTML file locally in a browser. In the flat example, move the cut from before the yellow zone to its midpoint and then beyond it. A gives 12 N throughout. B gives 0, 6 and 12 N. Switch to the steeper geometry at the original midpoint. The cut is now beyond the zone. The example assumes uniform horizontal transfer and omits torque. It cannot establish a calibrated load.

[![Cross-section at the middle of the contact zone. The edge load gives 12 N and distributed transfer gives 6 N.](docs/decisions/dec-15.svg)](docs/decisions/dec-15.html)

## E-015

**Material response and time in the first controlled comparison** · Accepted 2027-01-01 · **Active** · [DEC-16](https://github.com/users/timjonaswechler/projects/3/views/1?pane=issue&itemId=365535177)

**Decision.** Start with rate-independent elastoplasticity with hardening. Compare it with a purely elastic control at the same ordered load stages. Keep creep separate as a demonstration of sensitivity to duration.

**Reason.** Loading and unloading reveal how much deformation recovers and how much remains. Two different histories can leave the same final height. A single observation after release cannot distinguish them.

**Effect.** Track elastic recovery, signed plastic strain and accumulated plastic strain separately. Ordered stages suffice for this comparison. A dated world response still requires a justified conversion to physical time. Revisit creep once duration, temperature, pressure and material parameters are supported in the applicable range. The decision selects no solver and supplies no world calibration.

**Check.** Open the [interactive material comparison](docs/decisions/dec-16.html) locally in a browser. In tension at 1× duration the three samples start at 240 m and finish at 240, 235.50 and 237.75 m. Switch to 2×. The elastoplastic and creep examples now both finish at 235.50 m. At peak load they were at 231 and 237.75 m respectively. Only the creep curve changes with duration. The creep rate is illustrative.

[![Tension after release at 1× duration. The elastic sample recovers fully. The elastoplastic and creep examples retain 4.50 m and 2.25 m of subsidence.](docs/decisions/dec-16.svg)](docs/decisions/dec-16.html)
