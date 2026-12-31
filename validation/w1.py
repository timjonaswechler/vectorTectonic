"""Reproduce the starting inventories, audits and synthetic controls from the repository root."""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import tempfile
import zlib

BASE = "20df09ebb359b0cc6e4702647beb149413170797"
SEEDS = [i * 257 for i in range(256)] + [64]
ARCHIVES = {
    3: "7524000a986a31cc90917dc1013ec2d6ac4894737ce3e137750cc4c3bc166645",
    7: "3d7db079822a9f4d1d884a626e99111e9a39028d73b29c5b7359e6252da030f3",
    8: "29697ee0f14c076807772ea808d2cdd8b4b0032b446971992ec7ca8fda8a061e",
    9: "c0a690c1d3ecab741608055be9858d86a71a5a2504b18c38faa5acb39935e21f",
}
AUDITS = {
    "start": (None, "56565a53286ce4a9404a2e8c29e8cf199a0bd366af9509c07b30218ca86bce15"),
    "front": (3, "495d5feab7c8a7d0149a1c706daf20358bbd481c27ba575411146dbde2bc5bac"),
    "heat": (7, "e87b66f900b53b7dfbb5a711ca6b39ee800d88de48b745a2f931cf662185b161"),
    "material": (8, "c045276671bac1473cab5479662c31f1f247ce576fe9ae036e235ffd6d1aefda"),
}
DUMP = """
use tectonic_core::initial_world::InitialWorld;
fn main() {
    for s in (0..256).map(|i| i * 257).chain([64]) {
        let w = InitialWorld::create(s).unwrap();
        std::fs::write(s.to_string(), w.snapshot().unwrap()).unwrap();
    }
}
"""


def digest(data, expected):
    actual = hashlib.sha256(data).hexdigest()
    if actual != expected:
        raise ValueError(f"SHA-256 {actual}, expected {expected}")
    return actual


def generate(directory, version):
    files = ["Cargo.toml", "Cargo.lock", "rust-toolchain.toml", "crates"]
    if version == 3:
        archive = subprocess.check_output(["git", "archive", BASE, *files])
        subprocess.run(["tar", "-xf", "-"], cwd=directory, input=archive, check=True)
    else:
        for name in files[:-1]:
            shutil.copy(name, directory)
        shutil.copytree("crates", directory / "crates")
    (directory / "crates/tectonic-core/examples/dump.rs").write_text(DUMP)
    subprocess.run(["cargo", "run", "--locked", "-p", "tectonic-core", "--example", "dump"],
                   cwd=directory, check=True)


def historical(dirs, seed):
    # Retain exact float spellings and field order. Check against independent
    # hashes of the original archives before using these bytes in any audit.
    def payload(v):
        return (dirs[v] / str(seed)).read_bytes().split(b"\n", 1)[1]

    current = payload(9)
    key = b',"anomalies":'
    v7 = current.split(key)[0] + key + payload(3).split(key)[1]
    v8 = current.split(b',"properties":')[0] + b',"events":[]}'
    for version, data in [(7, v7), (8, v8)]:
        data = data.replace(str(9 * 65536 + seed).encode(), str(version * 65536 + seed).encode(), 1)
        header = f"vectorTectonic 2 model-c-vector-v{version} {zlib.crc32(data):08x}\n"
        (dirs[version] / str(seed)).write_bytes(header.encode() + data)
    old, front = map(json.loads, (payload(3), payload(7)))
    for field in ("identity", "zones", "slabs"):
        old.pop(field)
        front.pop(field)
    if old != front:
        raise ValueError(f"v3/v7 inventory at {seed}")


with tempfile.TemporaryDirectory() as tmp:
    dirs = {v: Path(tmp) / str(v) for v in ARCHIVES}
    for path in dirs.values():
        path.mkdir()
    for v in (3, 9):
        generate(dirs[v], v)
    for seed in SEEDS:
        historical(dirs, seed)
    for v, path in dirs.items():
        data = [(path / str(seed)).read_bytes() for seed in SEEDS]
        sizes = sorted((len(b), s) for b, s in zip(data, SEEDS))
        print(v, digest(b"".join(data), ARCHIVES[v]), "total", sum(map(len, data)),
              "median/p95/max (bytes, seed)", sizes[128], sizes[244], sizes[-1])
    for name, (v, expected) in AUDITS.items():
        args = ["cargo", "run", "--locked", "-p", "tectonic-core", "--example", name + "_audit"]
        if v:
            args.extend(["--", dirs[v]])
        print(name, digest(subprocess.check_output(args), expected))

    tests = dirs[9] / "crates/tectonic-core/src/initial_world/fronts/tests.rs"
    with tests.open("a") as out:
        out.write(Path("validation/w1_controls.rs").read_text())
    output = subprocess.check_output(
        ["cargo", "test", "--locked", "-p", "tectonic-core", "--lib", "fronts::tests::w1_",
         "--", "--nocapture", "--test-threads=1"], cwd=dirs[9], text=True)
    print(output)
    if "2 passed" not in output or output.count("W1 contact ") != 4:
        raise RuntimeError("incomplete controls")
    print("Contact evidence", "FAILED" if "W1 contact FAILED" in output else "PASS")
