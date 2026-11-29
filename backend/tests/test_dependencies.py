"""What the code imports is declared, and every dependency has one exact version."""
import ast
import json
import re
import sys
import tomllib
from importlib.metadata import packages_distributions
from pathlib import Path

import pytest

BACKEND = Path(__file__).resolve().parents[1]
FRONTEND = BACKEND.parent / "frontend"
PROJECT = tomllib.loads((BACKEND / "pyproject.toml").read_text(encoding="utf-8"))
DECLARED = [*PROJECT["project"]["dependencies"], *PROJECT["dependency-groups"]["dev"]]
OURS = {"app", "tests", "migrations"}


def normal(name: str) -> str:
    return re.sub(r"[-_.]+", "-", name).lower()


def imported_packages() -> dict[str, str]:
    """Each outside package the code imports -> one file that does."""
    found = {}
    for area in sorted(OURS):
        for path in (BACKEND / area).rglob("*.py"):
            for node in ast.walk(ast.parse(path.read_text(encoding="utf-8-sig"))):
                if isinstance(node, ast.Import):
                    modules = [alias.name for alias in node.names]
                elif isinstance(node, ast.ImportFrom) and node.level == 0:
                    modules = [node.module]
                else:
                    continue
                for module in modules:
                    top = module.split(".")[0]
                    if top not in sys.stdlib_module_names and top not in OURS:
                        found.setdefault(top, path.relative_to(BACKEND).as_posix())
    return found


def test_every_package_the_code_imports_is_declared():
    """One that only arrives as another's dependency can vanish or change with it."""
    declared = {normal(re.match(r"[A-Za-z0-9_.\-]+", entry).group()) for entry in DECLARED}
    provided_by = packages_distributions()
    missing = {
        module: file for module, file in imported_packages().items()
        if not {normal(name) for name in provided_by.get(module, [module])} & declared
    }
    assert not missing, f"add these to pyproject.toml (package: a file importing it): {missing}"


@pytest.mark.parametrize("entry", DECLARED)
def test_each_python_dependency_has_one_exact_version(entry):
    assert re.fullmatch(r"[A-Za-z0-9_.\-]+(\[[a-z,\-]+\])?==\d+(\.\d+)*", entry), entry


def test_each_frontend_dependency_has_the_exact_version_that_is_locked():
    package = json.loads((FRONTEND / "package.json").read_text(encoding="utf-8"))
    locked = json.loads((FRONTEND / "package-lock.json").read_text(encoding="utf-8"))["packages"]
    wanted = {**package["dependencies"], **package["devDependencies"]}
    assert wanted == {name: locked[f"node_modules/{name}"]["version"] for name in wanted}
    assert locked[""]["dependencies"] == package["dependencies"]
    assert locked[""]["devDependencies"] == package["devDependencies"]


@pytest.mark.parametrize("dockerfile, command", [
    ("Dockerfile.backend", "uv sync --locked"), ("Dockerfile.frontend", "npm ci"),
])
def test_the_images_install_what_is_locked(dockerfile, command):
    text = (BACKEND.parent / "infra" / "docker" / dockerfile).read_text(encoding="utf-8")
    assert f"{command}\n" in text.replace("\r\n", "\n") + "\n"
