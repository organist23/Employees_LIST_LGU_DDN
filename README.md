# My Template: a Claude Code workflow for any project

Two skills take a project from a vague idea to merged, tested phases:

- **`/project-workflow`** (steps 1–4): grills you on the idea, writes `spec.md`
  with numbered user stories, and slices it into phases in `roadmap.md`.
- **`/feature-workflow`** (steps 5–12): builds one phase at a time. Plan, cut,
  TDD, E2E, verify, review, merge, update the roadmap.

[guide.md](guide.md) has the full detail for every step. This page is the short path.

## What's in the template

| Path | Purpose | Copy into projects? |
|---|---|---|
| `CLAUDE.md` | rules plus "Project facts" to fill in | yes |
| `roadmap.md` | phase template, overwritten by step 3 | yes |
| `.claude/settings.json` | required plugins, safety deny rules | yes |
| `.claude/skills/` | `project-workflow`, `feature-workflow`, `e2e-testing` placeholder | yes |
| `guide.md`, `examples/`, `README.md` | docs for you, and a model e2e skill | no |

## Setup (once per machine)

1. Install [Claude Code](https://claude.com/claude-code), git, and Python 3.
2. Open Claude Code in this template folder, accept the trust prompt, and run:
   ```
   /plugin install superpowers@claude-plugins-official
   /plugin install mattpocock-skills@claude-plugins-official
   /plugin install ponytail@ponytail
   ```
   Choose **project** scope. Restart Claude Code and confirm `/ponytail-review` appears.
3. Install the `ui-ux-pro-max` skill into `~/.claude/skills/` if you build UIs.
   Install the Claude in Chrome extension for browser checks.

## Setup (once per project)

1. **Copy the template in.** New project:
   ```
   git clone https://github.com/organist23/My_Template.git my-project
   ```
   Then delete `guide.md`, `examples/`, `README.md`, and `.git`, and run `git init`.

   **Existing repo:** do not overwrite your files. Copy `.claude/skills/` in.
   Append this template's CLAUDE.md sections to yours. Merge `permissions`,
   `enabledPlugins`, and `extraKnownMarketplaces` into your `.claude/settings.json`.
2. **Check the skills load.** Open Claude Code in the project, type `/`, and
   confirm `project-workflow` and `feature-workflow` appear.
3. **Project facts.** New project: skip this, step 4 fills them. Existing code:
   ```
   Inspect this codebase and fill in the "## 3. Project facts" placeholders in CLAUDE.md. Change nothing else.
   ```
4. **E2E skill (when a live test environment exists).** Replace
   `.claude/skills/e2e-testing/SKILL.md` using `examples/e2e-testing-clio.md`
   as the model. The prompt is in [guide.md](guide.md), Part 1 Step 4.

## Daily use

1. **Plan the project.** Answer the grilling questions by number. Keep plan mode
   off and don't `/clear` until `spec.md` is written.
   ```
   /project-workflow I want to <goal in your own words>.
   ```
   Already have a spec: `/project-workflow Here is my spec: spec.md. Check it, then slice it into roadmap.md.`
2. **Review the outputs.** Check every story in `spec.md` is testable, and that
   Phase 0 in `roadmap.md` is small.
3. **Build the next phase,** one per fresh session:
   ```
   /feature-workflow Build the phase marked NEXT in roadmap.md. The spec is spec.md.
   ```
   You approve the plan and test seams, log in yourself when a browser test hits
   a login, and approve screenshots of changed screens. If step 8 writes
   `BLOCKED` in the results file, fix the reason before anything merges.
4. **Merge.** Locally or through a PR. After a PR merge, tell Claude it merged
   so step 12 marks the phase DONE in `roadmap.md`.
5. **Repeat step 3** until the roadmap is done.

## Other situations

| Situation | Prompt |
|---|---|
| Bug or small fix | `/feature-workflow Bug: <symptom, expected, repro>.` |
| Requirement changed | `/project-workflow Amend: <what changed and why>.` |
| Cleanup | `/feature-workflow Cleanup: <area, or "whole repo">.` |
| After `/compact` or a long session | `Invoke ponytail:ponytail to re-arm the ruleset.` |
| Where am I? | `Read roadmap.md and tell me which phase is NEXT and which step we are on.` |
| Release check | `Run the Full E2E command from CLAUDE.md and record it in docs/test-results/.` |

## Rules

- One phase at a time. LATER phases wait until NEXT is DONE.
- Never give Claude credentials. You log in, then say "done".
- Reviews report findings. You decide what gets applied.
- Fix workflow gaps in this template first. Edits inside a project do not flow back.
