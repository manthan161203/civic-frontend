#!/usr/bin/env python3
"""Derive src/endpoint-access.js from the backend's route source.

    python3 scripts/derive-endpoint-access.py ../../civic-backend

Role gating lives in FastAPI ``Depends(require_role(...))`` declarations, which
OpenAPI does not carry — the generated ``schema.d.ts`` cannot tell you that
``POST /admin/admins`` is closed to ward admins. So this walks the route modules
with ``ast`` and reads the dependencies directly.

The `surfaces` column is derived by scanning the two apps for call sites, so it
answers "does anything actually use this route" rather than "should it".

Longer term the better home for this is the backend: attach ``x-roles`` to each
operation in ``custom_openapi()`` and this script disappears. Until then, rerun
it whenever backend route dependencies change.
"""

from __future__ import annotations

import ast
import json
import os
import re
import sys

ADMIN_ROLES = ["admin", "district_admin", "taluka_admin", "ward_admin"]
ALL_ROLES = ["citizen", "worker"] + ADMIN_ROLES

PKG = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FRONTEND = os.path.dirname(os.path.dirname(PKG))


# Route modules: the legacy unversioned routers, and the /api/v1 domain routers.
ROUTE_DIRECTORIES = [
    ("app/routes", "", ""),
    # app/api holds the unversioned health probes (health_routes.py); v1 is a subfolder.
    ("app/api", "", ""),
    ("app/api/v1/routes", "/api/v1", "v1/"),
]

# Dependencies that open a database session; they say nothing about who may call.
SESSION_DEPENDENCIES = ("get_db", "get_async_session", "")


def _route_modules(backend: str) -> list[tuple[str, str, str]]:
    """(file path, path prefix, router label prefix) for every route module."""
    if not os.path.isdir(os.path.join(backend, "app", "routes")):
        sys.exit(f"not a backend checkout: {backend} (no app/routes)")
    modules = []
    for directory, path_prefix, label_prefix in ROUTE_DIRECTORIES:
        routes_dir = os.path.join(backend, directory)
        if not os.path.isdir(routes_dir):
            continue
        # v1 keeps its admin routers in a subfolder (app/api/v1/routes/admin/); app/api itself is
        # read flat, because v1 is one of its subfolders and has its own entry above.
        is_versioned = path_prefix == "/api/v1"
        for subfolder in sorted(_subfolders(routes_dir) if is_versioned else [routes_dir]):
            for fn in sorted(os.listdir(subfolder)):
                if fn.endswith(".py") and fn != "__init__.py":
                    modules.append((os.path.join(subfolder, fn), path_prefix, label_prefix))
    return modules


def _subfolders(routes_dir: str) -> list[str]:
    """``routes_dir`` and every folder under it that holds Python route modules."""
    return [
        dirpath
        for dirpath, _, files in os.walk(routes_dir)
        if "__pycache__" not in dirpath and any(f.endswith(".py") for f in files)
    ]


def _module_name(path: str) -> str:
    """app/api/v1/routes/issues.py -> app.api.v1.routes.issues"""
    relative = path.split(os.sep + "app" + os.sep, 1)[1]
    return "app." + relative[: -len(".py")].replace(os.sep, ".")


def collect_guard_aliases(modules: list[tuple[str, str, str]]) -> dict[str, dict[str, str]]:
    """Module-level guards per module, e.g. ``require_super_admin = require_role_async(UserRole.ADMIN)``.

    Kept per module: two modules may use one name for different guards (a v1
    module's ``require_any_admin`` alias must not replace the real
    ``require_any_admin`` dependency other modules use). A module also sees the
    guards it imports by name from another route module.
    """
    defined: dict[str, dict[str, str]] = {}
    trees = {}
    for path, _, _ in modules:
        tree = ast.parse(open(path).read())
        trees[path] = tree
        aliases = {}
        for node in tree.body:
            if (
                isinstance(node, ast.Assign)
                and isinstance(node.value, ast.Call)
                and ast.unparse(node.value.func).startswith("require_")
            ):
                for target in node.targets:
                    if isinstance(target, ast.Name):
                        aliases[target.id] = ast.unparse(node.value)
        defined[_module_name(path)] = aliases

    visible: dict[str, dict[str, str]] = {}
    for path, tree in trees.items():
        module = _module_name(path)
        aliases = dict(defined.get(module, {}))
        for node in tree.body:
            if isinstance(node, ast.ImportFrom) and node.module in defined:
                for imported in node.names:
                    if imported.name in defined[node.module]:
                        aliases[imported.asname or imported.name] = defined[node.module][imported.name]
        visible[path] = aliases
    return visible


def parse_routes(backend: str) -> list[dict]:
    """Walk every route module and pull out (method, path, dependencies)."""
    modules = _route_modules(backend)
    aliases = collect_guard_aliases(modules)

    found = []
    for module_path, path_prefix, label_prefix in modules:
        module_aliases = aliases[module_path]
        fn = os.path.basename(module_path)
        tree = ast.parse(open(module_path).read())

        prefix = ""
        for node in ast.walk(tree):
            if isinstance(node, ast.Assign) and any(
                getattr(t, "id", None) == "router" for t in node.targets
            ):
                if isinstance(node.value, ast.Call):
                    for kw in node.value.keywords:
                        if kw.arg == "prefix":
                            prefix = ast.literal_eval(kw.value)

        for node in tree.body:
            if not isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
                continue
            for dec in node.decorator_list:
                if not isinstance(dec, ast.Call):
                    continue
                f = dec.func
                if not (
                    isinstance(f, ast.Attribute)
                    and isinstance(f.value, ast.Name)
                    and f.value.id == "router"
                ):
                    continue
                method = f.attr.upper()
                if method not in ("GET", "POST", "PUT", "PATCH", "DELETE"):
                    continue

                deps = []
                args = node.args.args + node.args.kwonlyargs
                defaults = (
                    [None] * (len(node.args.args) - len(node.args.defaults))
                    + list(node.args.defaults)
                    + list(node.args.kw_defaults)
                )
                for a, d in zip(args, defaults):
                    src = ast.unparse(d) if d is not None else ""
                    if "Depends(" in src:
                        m = re.search(r"Depends\(([^)]*)\)", src)
                        dep = m.group(1) if m else src
                        dep = module_aliases.get(dep, dep)
                        if dep not in SESSION_DEPENDENCIES:
                            deps.append(dep)

                found.append(
                    {
                        "method": method,
                        "path": path_prefix + prefix + ast.literal_eval(dec.args[0]),
                        "deps": deps,
                        "router": label_prefix + fn[:-3],
                    }
                )
    return found


# Dependencies that read paging or filter parameters; they say nothing about who may call.
# Counting them as "any signed-in user" widened every admin list to citizens and workers.
QUERY_PARAMETER_DEPENDENCY = re.compile(r"^get_\w*(params|filters)$")


def roles_for(deps: list[str]) -> list[str] | None:
    deps = [dep for dep in deps if not QUERY_PARAMETER_DEPENDENCY.match(dep)]
    if not deps:
        return None  # unauthenticated
    out: set[str] = set()
    for dep in deps:
        if dep == "require_any_admin":
            out |= set(ADMIN_ROLES)
        elif dep.startswith("require_role"):
            # Both spellings: require_role("admin") and require_role_async(UserRole.ADMIN).
            out |= set(re.findall(r"'([a-z_]+)'", dep))
            out |= {member.lower() for member in re.findall(r"UserRole\.([A-Z_]+)", dep)}
            # require_role_async(*ADMIN_ROLES): every admin role.
            if re.search(r"\*\s*ADMIN_ROLE", dep):
                out |= set(ADMIN_ROLES)
        else:  # get_current_user and anything custom: assume all roles
            out |= set(ALL_ROLES)
    return [r for r in ALL_ROLES if r in out]


def collect_calls(app_dir: str) -> set[tuple[str, str]]:
    """Every (METHOD, path) an app calls, with template params normalised."""
    pat = re.compile(
        # An optional TypeScript type argument (get<Issue[]>(...)), and `del` for DELETE.
        r"""\b(?:api|axios)?\.?(get|post|put|patch|delete|del)\s*(?:<[^()]*>)?\s*\(\s*(`[^`]*`|'[^']*'|"[^"]*")"""
    )
    pat2 = re.compile(
        r"""\bapi(Get|Post|Put|Patch|Delete)\s*\(\s*(`[^`]*`|'[^']*'|"[^"]*")"""
    )
    fetch = re.compile(r"""fetch\s*\(\s*`\$\{[^}]*\}([^`?]*)""")

    calls: set[tuple[str, str]] = set()
    for dirpath, _, files in os.walk(app_dir):
        # Build output (`next build`, `expo export`) holds compiled copies of older source, whose
        # calls would be counted as the app's own.
        parts = set(dirpath.split(os.sep))
        if parts & {"node_modules", "__tests__", ".next", ".expo", "dist", "web-build", "build"}:
            continue
        for f in files:
            if not f.endswith((".js", ".jsx", ".ts", ".tsx")) or "example" in f:
                continue
            src = open(os.path.join(dirpath, f), errors="ignore").read()
            for m in list(pat.finditer(src)) + list(pat2.finditer(src)):
                url = m.group(2)[1:-1]
                if url.startswith("/") and not url.startswith("//"):
                    method = "DELETE" if m.group(1).upper() == "DEL" else m.group(1).upper()
                    calls.add((method, re.sub(r"\$\{[^}]*\}", "{}", url.split("?")[0])))
            for m in fetch.finditer(src):
                calls.add(("POST", m.group(1)))
    return calls


def main() -> None:
    backend = sys.argv[1] if len(sys.argv) > 1 else os.path.join(FRONTEND, "..", "civic-backend")
    routes = parse_routes(backend)

    admin_calls = collect_calls(os.path.join(FRONTEND, "admin"))
    mobile_calls = collect_calls(os.path.join(FRONTEND, "mobile"))

    def key(method: str, path: str) -> tuple[str, str]:
        return (method, re.sub(r"\{[^}]*\}", "{}", path))

    entries = {}
    for r in sorted(routes, key=lambda r: (r["path"], r["method"])):
        k = key(r["method"], r["path"])
        surfaces = []
        if k in admin_calls:
            surfaces.append("admin")
        if k in mobile_calls:
            surfaces.append("mobile")
        entries[f'{r["method"]} {r["path"]}'] = {
            "roles": roles_for(r["deps"]),
            "surfaces": surfaces,
            "router": r["router"],
        }

    body = "\n".join(
        [
            "/**",
            " * Endpoint access manifest — GENERATED. Do not hand-edit.",
            " * Refresh with:",
            " *   python3 scripts/derive-endpoint-access.py ../../civic-backend",
            " *",
            " * `roles`    the roles the backend accepts. `null` means unauthenticated.",
            " *            Route-level only: several admin routes additionally narrow",
            " *            results by jurisdiction via `apply_admin_scope`, so a",
            " *            `ward_admin` who is listed here can still receive 403 or an",
            " *            empty page for anything outside their ward.",
            " * `surfaces` which app currently calls it. `[]` means neither — either a",
            " *            backend-only concern (health, setup) or an unwired feature.",
            " */",
            "",
            f"export const ADMIN_ROLES = {json.dumps(ADMIN_ROLES)};",
            f"export const ALL_ROLES = {json.dumps(ALL_ROLES)};",
            "",
            f"export const ENDPOINT_ACCESS = {json.dumps(entries, indent=2)};",
            "",
        ]
    )
    out = os.path.join(PKG, "src", "endpoint-access.js")
    open(out, "w").write(body)

    public = sum(1 for e in entries.values() if e["roles"] is None)
    admin_only = sum(
        1
        for e in entries.values()
        if e["roles"] and set(e["roles"]) <= set(ADMIN_ROLES)
    )
    unwired = sum(1 for e in entries.values() if not e["surfaces"])
    print(
        f"{out}: {len(entries)} endpoints "
        f"({public} public, {admin_only} admin-only, {unwired} called by neither app)"
    )


if __name__ == "__main__":
    main()
