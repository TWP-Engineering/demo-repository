import re
from collections.abc import Mapping
from pathlib import Path

import yaml

Frontmatter = Mapping[str, object]


def parse_frontmatter(content: str) -> tuple[Frontmatter, str]:
    if not content.startswith("---"):
        return {}, content

    match = re.match(r"^---\n(.*?)\n---\n?(.*)", content, re.DOTALL)
    if match is None:
        return {}, content

    try:
        metadata = yaml.safe_load(match.group(1)) or {}
    except yaml.YAMLError:
        return {}, content

    if not isinstance(metadata, Mapping):
        return {}, content

    return metadata, match.group(2)


def dump_frontmatter(metadata: Frontmatter, body: str) -> str:
    if not metadata:
        return body

    frontmatter = yaml.dump(
        metadata,
        default_flow_style=False,
        allow_unicode=True,
        sort_keys=False,
    )
    if body and not body.startswith("\n"):
        body = "\n" + body
    return f"---\n{frontmatter}---{body}"


def read_markdown(path: Path) -> tuple[Frontmatter, str]:
    return parse_frontmatter(path.read_text(encoding="utf-8"))


def write_markdown(path: Path, metadata: Frontmatter, body: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(dump_frontmatter(metadata, body), encoding="utf-8")


def slugify(text: str) -> str:
    slug = text.lower()
    slug = re.sub(r"[\s\-]+", "_", slug)
    slug = re.sub(r"[^a-z0-9_]", "", slug)
    slug = re.sub(r"_+", "_", slug)
    return slug.strip("_")
