"""Counts the Selenium and pytest constructs in a Python test suite, from its syntax tree.

Usage: python scripts/count-golden-constructs.py [suite_dir] [--json]
"""
import ast
import json
import sys
from collections import Counter
from pathlib import Path

CALL_SUFFIXES = {
    "WebDriverWait": "WebDriverWait",
    "find_elements": "find_elements",
    "find_element": "find_element",
    "switch_to.frame": "switch_to.frame",
    "switch_to.default_content": "switch_to.default_content",
    "switch_to.parent_frame": "switch_to.parent_frame",
    "switch_to.window": "switch_to.window",
    "execute_script": "execute_script",
    "ActionChains": "ActionChains",
    "Select": "Select",
    "time.sleep": "time.sleep",
    "send_keys": "send_keys",
    "clear": "clear",
    "click": "click",
    "get": "driver.get",
    "back": "driver.back",
    "forward": "driver.forward",
    "refresh": "driver.refresh",
    "close": "driver.close",
    "accept": "alert.accept",
    "dismiss": "alert.dismiss",
    "get_attribute": "get_attribute",
    "is_displayed": "is_displayed",
    "is_enabled": "is_enabled",
}


def dotted(node):
    parts = []
    while isinstance(node, ast.Attribute):
        parts.append(node.attr)
        node = node.value
    if isinstance(node, ast.Name):
        parts.append(node.id)
    return ".".join(reversed(parts))


def count(suite):
    counts = Counter()
    by_kinds = Counter()
    ec_kinds = Counter()
    files = sorted(p for p in suite.rglob("*.py") if "__pycache__" not in p.parts)
    for path in files:
        tree = ast.parse(path.read_text(encoding="utf-8"), filename=str(path))
        for node in ast.walk(tree):
            if isinstance(node, ast.Call):
                name = dotted(node.func)
                for suffix, label in CALL_SUFFIXES.items():
                    if name == suffix or name.endswith("." + suffix):
                        receiver = name[: -len(suffix)].rstrip(".").split(".")[-1]
                        if label.startswith("driver.") and receiver != "driver":
                            continue
                        if label.startswith("alert.") and receiver != "alert":
                            continue
                        counts[label] += 1
                        break
                if name.startswith("EC."):
                    ec_kinds[name[3:]] += 1
                if name.startswith("self.assert"):
                    counts["unittest assert*"] += 1
            elif isinstance(node, ast.Attribute):
                if isinstance(node.value, ast.Name) and node.value.id == "By":
                    by_kinds[node.attr] += 1
                if node.attr == "alert" and dotted(node.value).endswith("switch_to"):
                    counts["switch_to.alert"] += 1
                if isinstance(node.value, ast.Name) and node.value.id == "Keys":
                    counts[f"Keys.{node.attr}"] += 1
            elif isinstance(node, ast.Assert):
                counts["assert statements"] += 1
            elif isinstance(node, ast.FunctionDef):
                if node.name.startswith("test_"):
                    counts["test functions"] += 1
                for decorator in node.decorator_list:
                    target = decorator.func if isinstance(decorator, ast.Call) else decorator
                    label = dotted(target)
                    if label == "pytest.fixture":
                        counts["pytest fixtures"] += 1
                    elif label == "pytest.mark.parametrize":
                        counts["parametrize"] += 1
                    elif label.startswith("pytest.mark."):
                        counts[f"mark {label[len('pytest.mark.'):]}"] += 1
            elif isinstance(node, ast.ClassDef):
                bases = {dotted(b) for b in node.bases}
                if "unittest.TestCase" in bases:
                    counts["unittest.TestCase classes"] += 1
                elif node.name.endswith("Page"):
                    counts["page-object classes"] += 1
    return {
        "files": [str(p.relative_to(suite)).replace("\\", "/") for p in files],
        "constructs": dict(sorted(counts.items())),
        "byKinds": dict(sorted(by_kinds.items())),
        "expectedConditions": dict(sorted(ec_kinds.items())),
    }


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    suite = Path(args[0]) if args else Path(__file__).resolve().parent.parent / "fixtures" / "golden-python"
    result = count(suite)
    if "--json" in sys.argv:
        print(json.dumps(result, indent=2))
        return
    print(f"| Construct | Count |\n| --- | --- |")
    for key, value in result["constructs"].items():
        print(f"| `{key}` | {value} |")
    for key, value in result["byKinds"].items():
        print(f"| `By.{key}` | {value} |")
    for key, value in result["expectedConditions"].items():
        print(f"| `EC.{key}` | {value} |")


if __name__ == "__main__":
    main()
