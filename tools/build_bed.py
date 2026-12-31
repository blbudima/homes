"""Build the owner-only Mattress and bed page.

    HH_OWNER_PASSWORD=... python3 tools/build_bed.py <out-dir>

Reads tools/bed.enc (prices, sales, notes) and tools/bed-photos.enc (store photos), both locked with the owner
password, and writes the UNLOCKED page <out-dir>/bed.owner.html (keep <out-dir> outside the repo).
tools/deploy_bed.sh locks it as bed.html. Change the data with tools/bed.py first."""
import json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(ROOT, "src")


def read(*p):
    return open(os.path.join(SRC, *p), encoding="utf-8").read()


def load(name):
    out = subprocess.run(["node", os.path.join(HERE, "private.js"), "decrypt", os.path.join(HERE, name)],
                         capture_output=True, check=True)
    return json.loads(out.stdout)


def blob(d):
    return json.dumps(d, separators=(",", ":")).replace("</", "<\\/")


def main():
    out = os.path.abspath(sys.argv[1])
    if out == ROOT or out.startswith(ROOT + os.sep):
        sys.exit("build_bed.py: write the unlocked page outside the repo")
    data = load("bed.enc")
    css = read("shared", "fonts.css") + read("shared", "base.css") + read("bed", "bed.css")
    page = read("bed", "bed.html")
    for mark, text in (("/*CSS*/", css), ("/*JS*/", read("bed", "bed.js")),
                       ("{{partner}}", None),
                       ("/*PHOTOS*/", blob(load("bed-photos.enc"))), ("/*DATA*/", blob(data))):
        # the source is public, so names live only in the locked data
        page = page.replace(mark, data["partner"]) if text is None else page.replace(mark, text, 1)
    os.makedirs(out, exist_ok=True)
    with open(os.path.join(out, "bed.owner.html"), "w", encoding="utf-8") as f:
        f.write(page)
    print("built", os.path.join(out, "bed.owner.html"))


if __name__ == "__main__":
    main()
