"""Run from the repository root. Keep both renderers in one test executable."""
import json
import math
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import sys

root = Path.cwd()
base = "20df09ebb359b0cc6e4702647beb149413170797"
host = Path("crates/tectonic-host")
seeds = [257*i for i in range(256)] + [64]


def run(exe, name, directory):
    # wait4 measures the test process alone (bytes on Darwin, KiB on Linux).
    proc = subprocess.Popen([exe, "--exact", name, "--nocapture"],
                            stdout=subprocess.PIPE, text=True, cwd=directory)
    rows = []
    for line in proc.stdout:
        if line.startswith("W3 "):
            rows.append(json.loads(line[3:]))
        else:
            print(line, end="", flush=True)
    _, status, usage = os.wait4(proc.pid, 0)
    proc.returncode = os.waitstatus_to_exitcode(status)
    if proc.returncode:
        raise RuntimeError(name)
    assert [r["seed"] for r in rows] == seeds
    print(name, "maxrss", usage.ru_maxrss)
    for key in rows[0]:
        if key == "seed":
            continue
        values = sorted((r[key], r["seed"]) for r in rows)
        print(key, "sum", sum(v for v, _ in values), "min/median/p95/max",
              *(values[math.ceil(q*len(rows))-1][0] for q in (1/257, .5, .95, 1)),
              "max seed", values[-1][1])
    return rows


with tempfile.TemporaryDirectory() as tmp:
    folder = Path(tmp)
    for file in ("Cargo.toml", "Cargo.lock", "rust-toolchain.toml"):
        shutil.copy(file, folder)
    shutil.copytree("crates", folder / "crates")
    tests = folder / host / "tests"
    shutil.copy("validation/w3.rs", tests / "w3.rs")
    integrated = sys.argv[1:] == ["--w1"]
    if integrated:
        with (tests / "w3.rs").open("a") as out:
            out.write(Path("validation/w1.rs").read_text())
    (tests / "uniform").mkdir()
    (tests / "uniform/scene.rs").write_bytes(subprocess.check_output(
        ["git", "show", f"{base}:{host}/src/globe/scene.rs"]))
    args = ["cargo", "test", "--locked", "-p", "tectonic-host", "--test", "w3",
            "--no-run", "--message-format=json", "--target-dir", root / "target",
            "--config", 'profile.test.package.tectonic-host.opt-level=2',
            "--config", 'profile.test.package.tectonic-core.opt-level=2']
    build = subprocess.Popen(args, cwd=folder, stdout=subprocess.PIPE, text=True)
    for line in build.stdout:
        msg = json.loads(line)
        if msg["reason"] == "compiler-message":
            print(msg["message"]["rendered"])
        if msg.get("executable") and msg["target"]["name"] == "w3":
            exe = msg["executable"]
    if build.wait():
        raise RuntimeError("build")
    old = run(exe, "uniform_cost", tmp)
    new = run(exe, "adaptive_cost", tmp)
    for a, b in zip(old, new):
        assert a["bytes"] == b["bytes"]
        assert b["crust"] < a["crust"] and b["water"] < a["water"]
    evidence = run(exe, "replay", tmp)
    assert sum(r["continental"] for r in evidence) == 81640
    if integrated:
        run(exe, "integrated", tmp)
