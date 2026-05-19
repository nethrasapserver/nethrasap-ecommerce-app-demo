#!/usr/bin/env python3
"""Mass-converts window-global JSX files to ES modules.

For each JSX file under src/components/ and src/pages/:
  1. Detects symbols exported via `Object.assign(window, { ... })` (and `window.X = X;`)
  2. Detects symbols consumed via `window.X` or bare references (Icons.Foo, IMG.bar, etc.)
  3. Strips the window-assignment pattern and emits `export { ... };`
  4. Strips `const { X, Y } = window;` lines
  5. Replaces all `window.X` references with bare `X`
  6. Prepends `import React from "react";` + per-source named imports
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "src"

# Map symbol -> source module (using @ alias)
SYMBOL_SOURCE: dict[str, str] = {
    # data
    "NETHRA_DATA": "@/data/data",
    "inr": "@/data/data",  # also re-exported from shell, but data is canonical
    # icons
    "Icons": "@/lib/icons",
    "resolveHomeIcon": "@/lib/icons",
    # images
    "IMG": "@/lib/images",
    # api
    "api": "@/lib/api",
    # shell
    "Logo": "@/components/shell",
    "Navbar": "@/components/shell",
    "AnnouncementBar": "@/components/shell",
    "Footer": "@/components/shell",
    "MobileBottomNav": "@/components/shell",
    "Breadcrumbs": "@/components/shell",
    "PageHeader": "@/components/shell",
    "PageShell": "@/components/shell",
    "ToastHost": "@/components/shell",
    "MegaMenu": "@/components/shell",
    "getQuery": "@/components/shell",
    "findProduct": "@/components/shell",
    "toast": "@/components/shell",
    "useReveal": "@/components/shell",
    # product-card
    "ProductCard": "@/components/product-card",
    "ProductTile": "@/components/product-card",
    "StarRating": "@/components/product-card",
    "Quantity": "@/components/product-card",
    "STOCK_PILL": "@/components/product-card",
    # chatbot
    "ChatBot": "@/components/chatbot",
    # portal-shell
    "PortalShell": "@/components/portal-shell",
    "PortalPanel": "@/components/portal-shell",
    "PortalKpi": "@/components/portal-shell",
    "LineChart": "@/components/portal-shell",
    "DonutChart": "@/components/portal-shell",
    "BarRow": "@/components/portal-shell",
    "Sparkline": "@/components/portal-shell",
}

JSX_FILES = [
    "components/shell.jsx",
    "components/product-card.jsx",
    "components/chatbot.jsx",
    "components/portal-shell.jsx",
    "pages/home.jsx",
    "pages/products-page.jsx",
    "pages/product-detail.jsx",
    "pages/categories-pages.jsx",
    "pages/cart-page.jsx",
    "pages/checkout-page.jsx",
    "pages/confirmation-page.jsx",
    "pages/search-page.jsx",
    "pages/compare-page.jsx",
    "pages/track-page.jsx",
    "pages/auth-pages.jsx",
    "pages/policy-page.jsx",
    "pages/offline-page.jsx",
    "pages/extra-pages.jsx",
    "pages/user-pages.jsx",
    "pages/sales-pages.jsx",
    "pages/manager-pages.jsx",
    "pages/admin-pages.jsx",
]


def convert(src: str, own_module: str) -> str:
    """Returns the converted source."""
    exports: list[str] = []

    # 1. Object.assign(window, { ... }); — multi-line aware
    m = re.search(r"Object\.assign\(\s*window\s*,\s*\{([^}]+)\}\s*\)\s*;?", src, re.DOTALL)
    if m:
        raw = m.group(1)
        for part in raw.split(","):
            name = part.split(":")[0].split("=")[0].strip()
            if name and name.isidentifier():
                exports.append(name)
        src = src[: m.start()] + src[m.end():]

    # 2. window.X = X; one-liners
    for sm in list(re.finditer(r"^\s*window\.(\w+)\s*=\s*\w+\s*;?\s*$", src, re.MULTILINE))[::-1]:
        name = sm.group(1)
        if name not in exports:
            exports.append(name)
        src = src[: sm.start()] + src[sm.end():]

    # 2b. Skip files that already have `export {` (re-run idempotency)
    if exports and not re.search(r"^export \{", src, re.MULTILINE):
        src = src.rstrip() + "\n\nexport { " + ", ".join(exports) + " };\n"

    # 3. Strip `const { X, Y } = window;`
    src = re.sub(r"const\s*\{[^}]+\}\s*=\s*window\s*;\s*\n?", "", src)

    # 4. Replace window.X usages
    for sym in SYMBOL_SOURCE:
        src = re.sub(rf"\bwindow\.{re.escape(sym)}\b", sym, src)

    # 5. Detect needed imports (any symbol referenced that we don't export ourselves)
    needed: set[str] = set()
    for sym, module in SYMBOL_SOURCE.items():
        if sym in exports:
            continue
        if module == own_module:
            continue
        # Bare reference: \bSYM\b followed by . or [ or , or ) or whitespace or end
        if re.search(rf"\b{re.escape(sym)}\b", src):
            needed.add(sym)

    by_module: dict[str, list[str]] = {}
    for sym in needed:
        by_module.setdefault(SYMBOL_SOURCE[sym], []).append(sym)

    import_lines = ['import React from "react";']
    for module in sorted(by_module):
        names = sorted(by_module[module])
        import_lines.append(f"import {{ {', '.join(names)} }} from \"{module}\";")

    # 6. Insert imports after the leading comment block (if any)
    insert_at = 0
    s = src.lstrip()
    if s.startswith("/*"):
        end = src.find("*/")
        if end > 0:
            nl = src.find("\n", end)
            insert_at = nl + 1 if nl > 0 else end + 2

    head = src[:insert_at]
    body = src[insert_at:]
    if not head.endswith("\n"):
        head += "\n"
    converted = head + "\n".join(import_lines) + "\n\n" + body

    # 7. Final cleanup: collapse 3+ blank lines to 2
    converted = re.sub(r"\n{3,}", "\n\n", converted)
    return converted


def main() -> int:
    if not ROOT.exists():
        print(f"ERROR: src not found at {ROOT}")
        return 1

    for relpath in JSX_FILES:
        path = ROOT / relpath
        if not path.exists():
            print(f"SKIP: {relpath}")
            continue
        own_module = "@/" + str(path.relative_to(ROOT).with_suffix("")).replace("\\", "/")
        src = path.read_text()
        new = convert(src, own_module)
        path.write_text(new)
        print(f"OK: {relpath}  ({len(new) - len(src):+d} chars)")

    return 0


if __name__ == "__main__":
    sys.exit(main())
