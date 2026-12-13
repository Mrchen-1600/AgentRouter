"""Restore optional upstream test fixtures for the public AgentRouter Harness source snapshot."""
import argparse
import hashlib
import json
import os
import tempfile
import re
import subprocess
from concurrent.futures import ThreadPoolExecutor
from itertools import count
from pathlib import Path
from urllib.parse import quote
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = json.loads((ROOT / "scripts/public-fixtures.json").read_text())
BRAND = re.compile(MANIFEST["brandTokenPattern"].encode(), re.IGNORECASE)


def blob_id(data):
    return hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()


def restore(name, output_dir, upstream, verify_only):
    spec = MANIFEST["files"][name]
    expected = spec.get("resultBlob", spec["upstreamBlob"])
    target = output_dir / name
    if not target.resolve().is_relative_to(output_dir) or target.is_symlink():
        raise ValueError(f"Unexpected fixture path: {name}")
    if target.exists():
        if blob_id(target.read_bytes()) == expected:
            return
        raise ValueError(f"Existing file differs from the expected fixture: {name}")
    if verify_only:
        raise ValueError(f"Missing public fixture: {name}")
    if upstream:
        data = subprocess.check_output(["git", "-C", upstream, "show", f"{MANIFEST['commit']}:{name}"])
    else:
        url = f"https://raw.githubusercontent.com/pingdotgg/t3code/{MANIFEST['commit']}/{quote(name)}"
        with urlopen(url, timeout=60) as response:
            data = response.read()
    if blob_id(data) != spec["upstreamBlob"]:
        raise ValueError(f"Upstream fixture checksum mismatch: {name}")
    if "edits" in spec:
        edits = dict(spec["edits"])
        indices = count()
        data = BRAND.sub(lambda match: edits.get(next(indices), match[0].decode()).encode(), data)
    if blob_id(data) != expected:
        raise ValueError(f"AgentRouter fixture checksum mismatch: {name}")
    target.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=target.parent) as output:
        output.write(data)
        output.flush()
        try:
            os.link(output.name, target)
        except FileExistsError:
            if blob_id(target.read_bytes()) != expected:
                raise ValueError(f"Concurrent write produced a different fixture: {name}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path, default=ROOT, help="Write or verify the manifest paths under this directory.")
    source = parser.add_mutually_exclusive_group()
    source.add_argument("--upstream", help="Read the pinned public Git objects from an existing checkout.")
    source.add_argument("--verify-only", action="store_true", help="Verify existing files without downloading missing ones.")
    args = parser.parse_args()
    output_dir = args.output_dir.resolve()
    with ThreadPoolExecutor(max_workers=6) as pool:
        list(pool.map(
            lambda name: restore(name, output_dir, args.upstream, args.verify_only),
            MANIFEST["files"],
        ))
    print(f"Verified {len(MANIFEST['files'])} public test fixtures.")
