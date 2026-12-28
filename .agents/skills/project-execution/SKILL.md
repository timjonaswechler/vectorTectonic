---
name: project-execution
description: Route an authorized vectorTectonic work package to its selected worker and independent reviewer, check remaining attempts, or inspect execution settings without starting work. Use for execution and review coordination after planning.
---

# Run a configured work package

GitHub holds the settings. A coordinator applies them when starting an authorized assignment. Editing fields, inspecting settings and planning do not start a run.

For planning suggestions, use GPT-6 Luna Medium for simple fixes or documentation, GPT-6.1 Terra High for routine implementation, GPT-6.2 Sol Medium for drafting and Sol High for complex mathematics or independent review. Reserve GPT-6.3 Astra High for architecture, coordination or explicit escalation. A package can override any suggestion. Never fill missing fields silently.

## Check the assignment

Read the private item, prerequisites, latest handoff and relevant decisions. Match the checkout to the handoff, including uncommitted inputs. Use the numeric itemId from the link and the last recorded counters. Use zeroes only for a new run.

```sh
python3 .agents/skills/project-execution/scripts/settings.py ITEM_ID --used ATTEMPTS --stalled CONSECUTIVE_MISSES
```

The [reader](scripts/settings.py) uses Python 3 and authenticated GitHub CLI. Check the returned title and status. Exit 1 means settings could not be verified. Exit 2 stops further worker changes. Exit 0 checks the budget only. For a settings question, report the result and stop.

Match each non-null role against the live Codex catalog in `orchestrator_capabilities` before dispatch. Verify the exact model and reasoning effort together. If unavailable, report the mismatch. Never inherit a model by accident, silently substitute, or increase access.

## Route the work

- **Coordinator** — Start only the assigned package. Use the worker settings as the T3 task target. When the user requests a new thread, use the worker model and options in its model selection with the selected provider as the instance. Keep the requested group. Request completion notification for review. Verify the actual model and effort. A worker already running with those settings does the work directly. Avoid recursive dispatch.
- **Worker** — Mark the draft In progress. Follow its fixed checks. One focused change and the resulting evaluation consume one attempt, including a failed build or a review fix. Baseline checks and read-only reviews consume none. Reset the consecutive count only for verified progress without regression. Record both counters and evidence on the draft. Carry them through handoffs and retries.
- **Checks** — Rerun the same checks after each attempt. Stop changes at either limit or a missing prerequisite. A passing final attempt may proceed to review. Otherwise record the best verified result and blocker. A plateau permits a diagnostic review. It grants no more attempts.
- **Independent review** — After self-checks pass, move to Review. If Review Required is Yes, use a fresh review task with the reviewer target. Give it the original brief, exact candidate including local files, checks and prior objections. Keep the candidate unchanged during review. Ask for independent verification, a counterexample and reproducible findings or an explicit pass. The reviewer must leave code and Project state alone. If unavailable, keep review pending.
- **Resolution** — Return actionable findings to the worker within the remaining limits. A reproduced defect fixed without regressions counts as progress. Repeat independent review on the corrected candidate. A changed candidate invalidates an earlier pass. Record the reviewed revision or local diff fingerprint, actual roles, evidence, remaining limits and handoff before Done. With Review Required set to No, retain the normal self-checks and handoff.

Refresh settings at handoff. Never reset spent attempts or raise limits without authorization. The coordinator owns dispatch and the worker owns the running record. After the worker hands off, the coordinator records the verdict. Role assignments grant no publication rights.
