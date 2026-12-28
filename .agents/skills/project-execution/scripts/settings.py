"""Read private Project settings and check remaining attempts. No writes or launches."""

import argparse
import json
import subprocess
import sys

PROJECT = "/users/timjonaswechler/projectsV2/3"
FIELDS = {
    "Status", "Worker Model", "Worker Reasoning", "Reviewer Model",
    "Reviewer Reasoning", "Review Required", "Iteration Budget", "Plateau Limit",
}


def get(path, *args):
    return json.loads(subprocess.check_output(
        ["gh", "api", "-X", "GET", PROJECT + path, *args], text=True
    ))


def read_item(item_id):
    project = get("")
    if project["public"] is not False or project["closed_at"]:
        raise ValueError("Expected the open private vectorTectonic Project")
    params = []
    for field in get("/fields", "-f", "per_page=100"):
        if field["name"] in FIELDS:
            params.extend(["-F", f"fields[]={field['id']}"])
    item = get(f"/items/{item_id}", *params)
    if item["archived_at"] or item["content_type"] != "DraftIssue":
        raise ValueError("Expected an active Project draft")
    values = {}
    for field in item["fields"]:
        if field["name"] in FIELDS and field.get("value") is not None:
            value = field["value"]
            if field["data_type"] == "single_select":
                value = value["name"]["raw"]
            values[field["name"]] = value
    return item["content"]["title"], values


def settings(fields, used, stalled):
    def role(name):
        model = fields[name + " Model"].lower().replace(" ", "-")
        effort = fields[name + " Reasoning"].lower()
        if not model or not effort:
            raise ValueError(f"Missing {name} selection")
        return {"providerInstanceId": "codex", "model": model,
                "options": {"reasoningEffort": effort}}

    review = fields["Review Required"]
    if review not in ("Yes", "No"):
        raise ValueError("Review Required must be Yes or No")
    budget, plateau = fields["Iteration Budget"], fields["Plateau Limit"]
    if any(type(n) not in (int, float) or n <= 0 or int(n) != n for n in (budget, plateau)):
        raise ValueError("Both limits must be positive whole numbers")
    if not 0 <= stalled <= used:
        raise ValueError("Invalid attempt counts")
    return {
        "status": fields["Status"],
        "worker": role("Worker"),
        "reviewer": role("Reviewer") if review == "Yes" else None,
        "iterationBudget": int(budget), "plateauLimit": int(plateau),
        "attemptsRemaining": max(0, int(budget) - used),
        "untilPlateau": max(0, int(plateau) - stalled),
        "limitReached": used >= budget or stalled >= plateau,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("item_id", type=int, help="Numeric itemId from the Project URL")
    parser.add_argument("--used", type=int, required=True)
    parser.add_argument("--stalled", type=int, required=True)
    args = parser.parse_args()
    try:
        title, fields = read_item(args.item_id)
        result = settings(fields, args.used, args.stalled)
    except (KeyError, ValueError, subprocess.CalledProcessError) as exc:
        sys.exit(f"Cannot verify Project settings. Check the draft and GitHub access. {exc}")
    print(json.dumps({"title": title, **result}, indent=2))
    if result["limitReached"]:
        sys.exit(2)
