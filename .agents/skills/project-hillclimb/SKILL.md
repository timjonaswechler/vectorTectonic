---
name: project-hillclimb
description: Create, update or review technical work packages in the private vectorTectonic GitHub Project. Use when turning an idea into an assignment that an agent can improve and verify independently.
---

# Write a work package the next agent can verify

**Give the agent a goal and a repeatable way to tell whether each change improves on its best verified result without breaking anything that already works.**

## Prepare the GitHub item

Use the project context already available. Check the current item, dependencies, relevant decisions and evidence for missing or changed information. Preserve the agreed scope and leave the solution open.

- When asked to create or update a work package, write it in English directly in the private GitHub Project. Check for an existing item first. Preserve its ID, references, decisions and handoffs. Read back the saved item and return its link.
- For discussion, a preview or a review alone, show the proposed wording or specific gaps in chat. If GitHub is unavailable, state what could not be verified or saved and provide the draft.
- Planning ends with the assignment. Starting implementation requires its own authorization.

Store approved execution settings in the Project fields **Worker Model**, **Worker Reasoning**, **Reviewer Model**, **Reviewer Reasoning**, **Iteration Budget**, **Plateau Limit** and **Review Required**. Preserve existing settings unless asked to change them. Refer to the fields in the brief so values stay in one place. [Project execution](../project-execution/SKILL.md) handles routing and independent review.

## Give the next agent a way to improve

Write concrete instructions for this task in the item. Adapt the detail to the goal.

1. **Outcome** — Define what must work, what may change and what must remain true.
2. **Check** — Specify how to measure the starting result. Fix the reference, inputs, conditions, expected results and regression checks. Prefer executable checks. Include a counterexample that exposes a misleading success. If the check is missing, describe how to build and verify it first.
3. **Iteration** — Address one failure or bottleneck. Repeat the same checks and confirm they ran. Compare with the best verified version. Keep a change only if it improves the result without regressions. Otherwise undo only that attempt. Record the hypothesis, change and evidence.
4. **Finish** — Define the target, available resources, finite budget and limit on consecutive attempts without progress. Stop at the first limit or missing prerequisite. Report success only when the final version passes the target and all regressions. Hand off the baseline, best result, evidence and remaining gaps.

For correctness, each new passing case counts only if earlier cases still pass. Optimize performance only after correctness holds. For visual behavior, replay fixed actions and compare observable results with a reference. Label subjective judgments.

Keep the check fixed across attempts. Reject skipped cases, weaker assertions and hardcoded answers. A faulty check needs separate approval to correct and a fresh baseline.

If no reliable check exists, identify the smallest experiment or decision needed to define one. Ask only about gaps that determine the goal or its evaluation. Mark other unknowns, including missing budgets, explicitly in the draft.
