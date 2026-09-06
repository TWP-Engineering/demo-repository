---
created_at: '2026-09-06T13:17:57.726525'
username: johan_twp
---
Work Log - Deploying last session's work: harness regression fixes, a self-approval dead end, and successful dev -> test -> main promotion

## Overarching Goals

Deploy everything accumulated on `dev` from the previous session (spare tyre logging, checklist email overhaul, photo compression, unified issue/checklist tracking with archive/restore) all the way through to production, as fast as possible. This meant first onboarding cleanly, then fighting through several recurring harness regressions and one previously-undiscovered structural blocker before the actual promotion could happen.

## What Was Accomplished

### Harness maintenance - the recurring UTF-8/encoding regression, much bigger than previously scoped
Onboard crashed immediately on the same `UnicodeEncodeError` (cp1252) documented in memory from prior sessions. This time the harness's daily auto-update had reverted far more than the usual two files - it wiped out **12 files' worth of accumulated fixes** from this same calendar day's earlier sessions:
- `.agent_core/harness/main.py` + `commands/onboard/output.py` - the original stdout/stderr reconfigure + write_text encoding fix (commit `cb651e7`).
- `commands/pr/review.py` + `commands/pr/merge.py` - lost their `try/except GithubException` tolerance around `get_combined_status()`/`get_check_runs()`, so `pr review`/`pr merge` would 403 and abort outright instead of just reporting checks as unavailable (fine-grained PATs have no scope for those endpoints). Reapplied (commit `7798e98`).
- 10 more files needed `encoding="utf-8"` added to their `read_text()`/`write_text()` calls: `commands/introspect/main.py`, `commands/onboard/content.py`, `commands/pr/actions.py`, `commands/pr/review.py` (again, a different call site), `commands/promotion/create.py`, `commands/report/main.py`, `state/optional_docs.py`, `state/user_mappings.py` (5 call sites), `utils/gitignore.py` (4 call sites), `utils/markdown.py` (2 call sites) - all reapplied from the matching earlier-that-day commits (commit `a4b8999`).

Updated the `harness_onboard_utf8_regression` memory to reflect the full current scope of the fix set, since the old memory only covered the original 2 files.

### Discovered: the PR-review merge path is a structural dead end for this repo
Attempting to deploy via the harness's normal `pr merge` path failed with GitHub's `422 Unprocessable Entity: "Review Can not approve your own pull request"` - this is a single-developer repo, so self-approval is categorically impossible via the GitHub API, meaning `pr merge`'s hard requirement for an approving review can never be satisfied here. Closed the blocking PR #1 (`promotion/test/20260906-101207` -> `test`) via a one-off script using the harness's own `src.utils.github.repository()` helper, then proceeded via the direct no-PR promotion path instead. Saved this as a new feedback memory (`deploy_direct_promotion_preference`) so future deploys skip straight to the direct path.

### Deployment
Pushed the one outstanding local commit, then ran the harness's direct promotion path for both hops:
- `promotion create test --no-pr --force` - fast-forwarded `test` to match `dev`.
- `promotion create main --no-pr --force` - fast-forwarded `main` to match `test`.

Both succeeded. `dev`, `test`, and `main` are now all in sync at commit `a4b8999` on GitHub. This carries through everything from the previous session: spare tyre logging, the Minor/Major issue severity split, the Service/Repair + New/Old invoice distinction, client-side photo compression, the checklist email overhaul (one combined email instead of two), and the unified issue/checklist tracking system with archive/restore - plus migrations `0040`/`0041`.

Before merging, read the full PR #1 review context (7,157 lines - mostly auto-generated Drizzle snapshot JSON, skipped past that to read every hand-written code diff directly) and found no correctness issues; reported findings to the user before proceeding.

Note: attempting `promotion create test --no-pr --force`, `pr approve`, and other GitHub-mutating commands directly from within this session was blocked twice by Claude Code's own permission classifier (not a harness error) - the user ran the exact same commands manually in their own terminal each time, which worked.

## Key Files Affected

- **Harness**: `.agent_core/harness/main.py`, `commands/onboard/output.py`, `commands/onboard/content.py`, `commands/introspect/main.py`, `commands/pr/actions.py`, `commands/pr/review.py`, `commands/pr/merge.py`, `commands/promotion/create.py`, `commands/report/main.py`, `state/optional_docs.py`, `state/user_mappings.py`, `utils/gitignore.py`, `utils/markdown.py` - all UTF-8 encoding + check-runs tolerance fixes reapplied.
- No application code was changed this session - this was purely a deploy/infrastructure session. The application changes deployed were all authored in the prior session (`johan_twp_20260906_105453_session.md`).

## Errors and Barriers

- The harness's PR-review merge path (`pr merge`) cannot ever succeed on this repo via self-approval, since it's single-developer - documented as a standing constraint in memory rather than something to re-discover next time.
- Claude Code's own permission classifier blocked direct execution of `promotion create ... --no-pr --force` and `pr approve` from within the session (this is at least the second session where this specific pattern has been hit) - the user running the identical command manually in their own terminal worked both times with no further changes needed.
- GITHUB_TOKEN's fine-grained PAT lacks scope for the `issues` list endpoint (403 on onboard's issue sync) and the check-runs/combined-status endpoints (403, now tolerated gracefully rather than fatal) - not fixed, just tolerated/ignored per existing project convention.

## What Comes Next

- Per the previous session's own outstanding items (not addressed this session, since this was a pure deploy session): confirm the staff dashboard login flakiness, and re-add `kim@`/`lars@thewildernessproject.org` to the Checklists mailing list.
- **Verify the Dokploy production build actually succeeded** for this deploy - a past session found that a successful git promotion says nothing about whether Dokploy's Docker build for that commit succeeds; this hasn't been separately checked this session.
- If the harness auto-update reverts the UTF-8/check-runs fixes again in a future session, don't re-diagnose from scratch - the memory now lists the exact current file set and line-level fixes needed as of 2026-09-06.
- Worth raising with whoever maintains the harness template upstream: this regression has now recurred 5+ times and is growing in scope each time (2 files -> 12 files this session).
