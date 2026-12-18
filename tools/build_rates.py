"""Build the owner-only Rates page (refinance watch for the Briarberry loan).

    HH_OWNER_PASSWORD=... python3 tools/build_rates.py <out-dir>

Reads tools/rates.enc (the rate history and loan terms, locked with the owner password) and writes the
UNLOCKED page <out-dir>/rates.owner.html (keep <out-dir> outside the repo). tools/deploy_rates.sh locks it
as rates.html with the owner password. Add the day's rates with tools/rates.py first."""
import json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(ROOT, "src")


def read(*p):
    return open(os.path.join(SRC, *p), encoding="utf-8").read()


def load():
    out = subprocess.run(["node", os.path.join(HERE, "private.js"), "decrypt", os.path.join(HERE, "rates.enc")],
                         capture_output=True, check=True)
    return json.loads(out.stdout)


def main():
    out = sys.argv[1]
    if os.path.abspath(out).startswith(ROOT + os.sep) or os.path.abspath(out) == ROOT:
        sys.exit("build_rates.py: write the unlocked page outside the repo")
    data = load()
    css = read("shared", "fonts.css") + read("shared", "base.css") + read("rates", "rates.css")
    page = read("rates", "rates.html")
    blob = json.dumps(data, separators=(",", ":")).replace("</", "<\\/")
    page = page.replace("/*CSS*/", css, 1).replace("/*DATA*/", blob, 1).replace("/*JS*/", read("rates", "rates.js"), 1)
    os.makedirs(out, exist_ok=True)
    with open(os.path.join(out, "rates.owner.html"), "w", encoding="utf-8") as f:
        f.write(page)
    print("built", os.path.join(out, "rates.owner.html"))


if __name__ == "__main__":
    main()
