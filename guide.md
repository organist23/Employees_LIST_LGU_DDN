# Guide: using the workflow template in a real project

This guide covers setup, then the exact prompts for each stage. It is for you,
not for Claude, so do not copy it into projects.

## Template layout

```
template/
├── CLAUDE.md                               ← rules + "Project facts" to fill in
├── roadmap.md                              ← phase template, step 3 overwrites it
├── guide.md                                ← this file, stays in the template
├── .claude/
│   └── skills/
│       ├── project-workflow/SKILL.md       ← /project-workflow (steps 1–4, Amend)
│       ├── feature-workflow/SKILL.md       ← /feature-workflow (steps 5–12, Cleanup)
│       └── e2e-testing/SKILL.md            ← placeholder, replace per project (Step 4)
└── examples/
    └── e2e-testing-clio.md                 ← model for your project's e2e skill
```

Claude Code loads skills only from `.claude/skills/<name>/SKILL.md`. The
`e2e-testing` placeholder is marked `disable-model-invocation`, and step 8
ignores it until you replace it. The Clio example sits outside that folder on
purpose. It is specific to the Firm B Clio project and must not load in other
projects.

---

## Part 1 — One-time setup

### Step 1. Install the plugins (once per machine)

The workflow calls plugins it does not include. Without them, steps fail silently.

| Plugin | Source | Tested with | Used in |
|---|---|---|---|
| `superpowers` | Anthropic official marketplace | 7.0.0 | steps 5, 7–11 |
| `ponytail` | community, `dietrichgebert/ponytail` | 5.3.3 | steps 6, 10, Cleanup |
| `mattpocock-skills` | Anthropic official marketplace | 1.3.1 | required: `grilling` and `domain-modeling` in step 1 and every grilling round. Optional: `wayfinder`, `to-spec`, `to-tickets`. Those need `/setup-matt-pocock-skills` and an issue tracker, and publish there instead of `spec.md` and `roadmap.md`. Do not mix them with project-workflow in one project |

The skills quote these versions. After a plugin update, re-check `feature-workflow`'s
Constraints section before relying on it.

In Claude Code, run these from the template folder. When asked for a scope, pick
**project**. That writes `.claude/settings.json`, so the plugin list is saved
with the template and every copied project declares the same plugins.

Both marketplaces are already declared in the template's `.claude/settings.json`.
Accept the folder trust prompt, then install:

```
/plugin install superpowers@claude-plugins-official
/plugin install mattpocock-skills@claude-plugins-official
/plugin install ponytail@ponytail
```

Restart Claude Code. Type `/` and confirm `/ponytail-review` appears.

Other tools:

| Tool | Used in | How |
|---|---|---|
| Claude in Chrome extension | step 8, exploring and the visual pass | Chrome Web Store |
| Playwright | step 8, web and desktop / Electron specs | per project, `npm i -D playwright`, installed by the first phase that needs it |
| `ui-ux-pro-max` skill | steps 1, 2, 5, 7, 8, 10 for UI work | user skill in `~/.claude/skills/`, needs Python 3 |
| Maestro or Detox | step 8, native mobile apps | installed by the first phase that needs it. You provide the emulator |
| git | steps 11–12 | merge hash goes into roadmap.md |

### Step 2. Copy the template into a project

PowerShell, run from the new project's root:

```powershell
$t = "C:\Users\Admin\Desktop\sample_md_files"
Copy-Item "$t\CLAUDE.md", "$t\roadmap.md" .
Copy-Item "$t\.claude" . -Recurse -Force
```

Once the template is in a git repository, `git clone <repo> my-project` works too.
Delete `guide.md` and `examples/` from the clone afterwards.

Open Claude Code in the project and accept the trust prompt. Type `/` and confirm
`project-workflow` and `feature-workflow` appear.

### Step 3. Fill in "Project facts" in CLAUDE.md

Section 3 of CLAUDE.md has placeholders that `feature-workflow` reads: trust
boundaries for step 10, the UI test driver for step 8, the fast test command
(every phase), and the full E2E command (only when step 8 triggers it).
A new project with no code skips this: project-workflow step 4 fills them from
the spec. For an existing codebase, fill them in, or let Claude do it:

```
Read CLAUDE.md and .claude/skills/feature-workflow/SKILL.md. Inspect this codebase,
then fill in the "## 3. Project facts" placeholders in CLAUDE.md. Change nothing else.
```

### Step 4. Write a project-specific e2e-testing skill

Step 8 reads `.claude/skills/e2e-testing/SKILL.md`. The template ships a
placeholder there and the Clio example in `examples/`. Use the example as the
model, not the content.

```
Read C:\Users\Admin\Desktop\sample_md_files\examples\e2e-testing-clio.md as a model only. Replace
the placeholder .claude/skills/e2e-testing/SKILL.md for THIS project. Remove
disable-model-invocation and write a description that says when to use it. Use the same sections:
isolation from live, setup, prove isolation before creating data, during the pass,
teardown, common mistakes. Keep its safety patterns: a pinned test target that
refuses to run when unset or pointing at production, reads-only against
production, teardown that deletes everything the pass created. Look up what the
repo already shows (test target, env var names, existing runner) yourself, then
grill me in rounds (invoke mattpocock-skills:grilling) about our environments,
shared accounts, and test data before writing.
```

If the project has no live system yet, skip this step and tell Claude in step 8:
"no live environment yet, use the project's own runner".

---

## Part 2 — Daily use

### Stage A. New project or vague idea → project-workflow (steps 1–4)

```
/project-workflow I want to <goal in your own words>.
```

The skill saves the spec to `spec.md`, which step 8 reads.

What happens, and what you do:

| Step | Claude does | You do |
|---|---|---|
| 1. Understand | runs Pocock's `grilling` + `domain-modeling` (`/grill-with-docs`): rounds of numbered ❓ questions, each with a ➡️ recommended answer. Writes `GLOSSARY.md` as terms settle, and an ADR in `docs/adr/` only for hard-to-reverse decisions. For UI, shows a `ui-ux-pro-max` design preview | answer by number ("1 yes, 2 no, because…"), push back, say "I don't know" when true, approve the design, then confirm the one-sentence goal |
| 2. Spec | writes numbered user stories (US-1, US-2…) in the glossary's terms, with "Accepts when" and "Rejects when" from your answers, no new questions. Saves the design to `design-system/<slug>/MASTER.md` | check every story is testable |
| 3. Slice | fills roadmap.md, one phase NEXT, rest LATER | check the order and that Phase 0 is small |
| 4. Route | fills CLAUDE.md "Project facts", hands Phase 0 to feature-workflow | confirm |

Grilling tips: keep plan mode off. Don't `/clear` or `/compact` between steps 1
and 2, because most answers live only in the conversation. Answering "yes" to
every recommendation gives you Claude's spec, not yours. Twenty to fifty
questions is normal. If it runs far past that, the goal is too big: split it.

Already have a spec? Paste or point to it. Claude checks it against step 2's rules
and grills you on any gaps before slicing:

```
/project-workflow Here is my spec: spec.md. Check it, then slice it into roadmap.md.
```

### Stage B. Build one phase → feature-workflow (steps 5–12)

Start each phase in a fresh session:

```
/feature-workflow Build the phase marked NEXT in roadmap.md. The spec is spec.md.
```

| Step | What happens | Your prompt if it stalls |
|---|---|---|
| 5. Plan | writes the implementation plan. Lists your login-setup task if specs need one | `Write the plan for the NEXT phase.` |
| 6. Cut gate | re-arms ponytail, cuts speculative plan steps | `Invoke ponytail:ponytail and cut the plan.` |
| 7. Code + TDD | tests first, then code | `Execute the plan with TDD.` |
| 8. E2E | this phase's stories, plus DONE-phase specs only if regression selection picks them. Full suite only on a trigger. Visual pass on changed screens and printed forms | `Run step 8. Show the Test scope first.` |
| 9. Verify | runs every command, reads output | `Verify before claiming done.` |
| 10. Review | complexity, correctness, UI if the diff touches UI, then security if gated | `/ponytail-review`, then `/code-review`, then the UI review pass, then `/security-review` |
| 11. Merge | merge, rebase, or abandon. A UI change merges only after you approve its screenshots, which become committed baselines | `Finish the branch.` |
| 12. Roadmap | marks phase DONE, promotes next phase to NEXT | `Apply the roadmap rule in CLAUDE.md.` |

Then start a new session and repeat Stage B for the next NEXT phase.

### Stage C. Bug or small fix

```
/feature-workflow Bug: <what happens, what should happen, how to reproduce>.
```

Claude branches, re-arms ponytail (step 6), debugs first, then fixes with TDD
(step 7) and continues through merge. The Test scope and the step 8 pass go in
one file, `docs/test-results/FIX-<date>-<slug>.md`. If the fix changes a story's
condition instead of restoring it, it becomes an Amend.

### Stage D. Long session or after /compact

```
Invoke ponytail:ponytail to re-arm the ruleset.
```

Do this after every `/compact` or `/clear`, and whenever the session has run for
hours. The `[PONYTAIL]` badge does not prove the rules are still in context.

### Stage E. A requirement changes

```
/project-workflow Amend: <what changed and why>.
```

This also works after the whole system is DONE. Claude classifies the change,
shows you a change note, waits for your OK, then edits only the affected stories
and phases. It returns to feature-workflow step 5 if the affected phase is NEXT,
otherwise the new phase waits as LATER. Completed phases stay as they are. A new
phase carries a "Reopens", "Supersedes", or "Reverts" line.

### Stage F. Cleanup

```
/feature-workflow Cleanup: <area, or "whole repo">.
```

Claude runs `/ponytail-audit`, checks references for each candidate, and deletes
nothing until you approve the list.

---

## Part 3 — Rules to remember

- **One phase at a time.** Never start a LATER phase before NEXT is DONE, unless
  an Amend you approved pauses NEXT.
- **Do not log in for Claude.** When a browser test hits a login, Claude stops. Log
  in yourself in that Chrome window, then say "done".
- **Reviews report, you decide.** Do not use `/simplify` or `/code-review --fix` at
  step 10.
- **E2E results** go in `docs/test-results/PHASE-<N>-TEST-RESULTS.md`, and
  roadmap.md links them.
- **Template updates:** fix gaps here in `sample_md_files` first. Edits made
  inside one project do not flow back.
- **Updating an existing project:** copy only
  `.claude/skills/project-workflow/` and `.claude/skills/feature-workflow/`.
  Never copy `CLAUDE.md`, `roadmap.md`, or `e2e-testing/` over filled ones: merge
  new "Project facts" lines into CLAUDE.md §3 by hand, and merge
  `enabledPlugins` and `extraKnownMarketplaces` from `.claude/settings.json`
  (the skills now require `mattpocock-skills`). Older root
  `PHASE-*-TEST-RESULTS.md` files stay where they are, and new phases write to
  `docs/test-results/`. Check that `.gitignore` does not ignore it.

---

## Quick reference

| Situation | Prompt |
|---|---|
| New project | `/project-workflow I want to <goal>.` |
| Have a spec | `/project-workflow Here is my spec: spec.md. Check it, then slice it into roadmap.md.` |
| Build next phase | `/feature-workflow Build the phase marked NEXT in roadmap.md. The spec is spec.md.` |
| Bug | `/feature-workflow Bug: <symptom, expected, repro>.` |
| After /compact | `Invoke ponytail:ponytail to re-arm the ruleset.` |
| Requirement changed | `/project-workflow Amend: <change>.` |
| Cleanup | `/feature-workflow Cleanup: <area>.` |
| Full system E2E (release) | `Run the Full E2E command from CLAUDE.md and record it in docs/test-results/.` |
| Where am I? | `Read roadmap.md and tell me which phase is NEXT and which step we are on.` |
