# Working on vectorTectonic

Read the [project goal](weltenbau/README.md), [E-001 on information ownership](DECISIONS.md#e-001), [E-002 on scope](DECISIONS.md#e-002), [E-009 on geological geometry](DECISIONS.md#e-009) and [E-011 on the inherited ocean](DECISIONS.md#e-011). The game should generate a reproducible world from a seed, with regional vector detail explained by its geological history. Geological objects define their own shapes on the sphere independently of calculation and display meshes.

## Prepare a technical work package

When creating, updating or reviewing a technical assignment for the private Project, use [`$project-hillclimb`](.agents/skills/project-hillclimb/SKILL.md). Give the next agent a goal and a repeatable way to measure progress without regressions. Leave implementation choices open unless the assignment or a decision fixes them.

## Start an assignment

For a package with execution settings, use [`$project-execution`](.agents/skills/project-execution/SKILL.md) before dispatch, on resume and at review. Use the private item's model choices, attempt limits and review requirement. A required independent review must pass on the final candidate before Done.

1. Open the assigned draft in [Current Work](https://github.com/users/timjonaswechler/projects/3/views/3) or find its ID in the [Roadmap](https://github.com/users/timjonaswechler/projects/3/views/2). Read the objective, completion check, dependencies and latest handoff. Check [Decisions](https://github.com/users/timjonaswechler/projects/3/views/1) for answers that affect it.
2. Compare the assignment with the actual working tree and the linked material. Preserve unrelated local changes. If sources disagree, identify the conflict and continue only the independent steps. If the Project is unavailable, state which details you could not verify.
3. Identify the expected result, exclusions and how to verify completion. A proposal, a **Ready** item or a [catalog entry](weltenbau/vertiefung/synthese/Katalog.md) alone does not authorize implementation. Mark the assigned draft **In progress** when work starts.
4. For research, follow the [source review rules](weltenbau/AGENTS.md) and the [research overview](weltenbau/vertiefung/synthese/README.md). Keep evidence, interpretations and proposed checks distinct.

## Handle interruptions

| What changed? | Action |
|---|---|
| A clarification concerns the current goal | Answer it and resume the same step. |
| A defect invalidates the current check | Capture the smallest case and expected versus observed behavior. If repair is in scope, fix it and rerun the check. For a review-only task, report the finding. |
| A prerequisite is missing or the repair exceeds scope | Record the dependency, impact and restart point. Mark the affected item **Blocked** when it cannot advance. Continue independent work. |
| An unrelated bug appears | Record a **Bug** draft with a reproduction and impact. Return to the assignment. |
| A new idea or research question appears | Check for duplicates. Capture the reason to revisit it as **Idea** or **Research** with **Proposed** status. Resume the current task. |
| The goal, priorities or underlying model would change | Ask the owner to decide. Explain what would be displaced. Prepare a handoff before switching goals and suggest a separate thread for independent work. |

## Record an owner decision

Use a private **Decision** draft. Put the question in its title. Include the recommendation, alternatives, consequences, urgency and what can proceed meanwhile. Keep unanswered or disputed questions open. Silence and requests to discuss are not approval.

An explicit answer in the project or conversation is sufficient. Move the draft to **Review**, record durable decisions in the [decision log](DECISIONS.md), update affected references and attach the result before marking it **Done**. A decision about a feature does not itself assign implementation.

## Hand off or finish

Update [Feature Progress](https://github.com/users/timjonaswechler/projects/3/views/9) when a package changes the evidence for a catalog step. Use the existing feature or validation draft. Keep each child ID in exactly one column. **Open** includes unanswered and conditional steps, **Designed** has a written design, **Prototype** demonstrates part of the behavior, **Implemented** covers the full step, **Validated** also passes its counterexample and regressions, and **Deferred** follows the catalog. Keep D3a as local context.

Summarize the evidence and remaining limits in **Coverage**. This field includes the row in the view. Link the supporting package or check in the draft. Read back the row and compare the IDs with the [catalog](weltenbau/vertiefung/synthese/Katalog.md). Task status and feature coverage are independent. Completing a prototype alone cannot close its parent.

Keep the same private draft current at meaningful changes. Before a pause or thread change, add a dated handoff that another agent can use without the conversation.

- **Scope** — objective, exclusions and completion check.
- **Verified** — results, checks run, limitations and relevant decision IDs.
- **Workspace** — local changes, what remains uncommitted and where to find it.
- **Open** — blocking questions, dependencies and deferred ideas.
- **Resume** — the exact next action, file or item ID and expected observation.

For example, a reviewer checking catalog links could write “Open [W1b](weltenbau/vertiefung/synthese/Welt.md#w1b) from the catalog and compare the heading with the entry. Report any mismatch without editing the text.” Recheck the state before resuming.

At **Review**, compare the result with each completion criterion and try a counterexample. Record the outcome and remaining limits. A completed validation may have **Failed** evidence. Keep unmet work open unless the owner explicitly revises the criterion. Mark the draft **Done** only after documenting the result.

Use English for project items and working agreements. Cite repository-relative paths for local work. Keep private conversations, machine paths and credentials out of GitHub. Publish only explicitly approved material.
