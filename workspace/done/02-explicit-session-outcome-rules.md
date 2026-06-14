# Feature: 2. explicit-session-outcome-rules

## Goal
Define one consistent ruleset for active, paused, partial, completed, and mode-switch outcomes so the pomodoro experience behaves predictably across timer UI, persistence, history, and goal tracking. The expected outcome is fewer ambiguous edge cases and fewer mismatches between what the user sees and what the system records.

## Scope
- Frontend timer state model and pomodoro interaction logic
- Backend pomodoro status semantics only where existing rules are incomplete or inconsistent
- Includes formalized outcome rules for stop, pause, resume, completion, and mode switching
- Includes alignment between persistence, history, and progress counting
- Does NOT include new analytics concepts unrelated to timer outcome semantics

## Requirements
- The system must define clear rules for at least these states: active, paused, partial, and completed
- A pause action must have a distinct semantic outcome from a stop or abandon action
- Switching from focus to break while a focus session is active must follow an explicit and deterministic outcome rule
- Goal or progress counting must use a documented rule that is consistent with timer persistence and history
- The same session action must not produce different outcomes in anonymous versus authenticated mode unless that difference is explicitly justified
- Edge case: repeated finish or transition events must be idempotent and must not change the final outcome unexpectedly

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Start by documenting and enforcing the source-of-truth outcome rules in the pomodoro feature modules
- Reuse existing `COMPLETED` and `PARTIAL` concepts where possible instead of inventing overlapping statuses
- Avoid duplicating rule logic across timer UI, local persistence, and backend mapping layers
- If backend changes are needed, keep them small and only to support the agreed semantics
- Make the rule boundaries explicit in code so pause, finish, and switch-mode actions are easy to reason about and test

## Validation
- Verify that pause, resume, stop, completion, and mode-switch actions all produce predictable recorded outcomes
- Verify that history labels, saved session state, and progress counting all reflect the same rule set
- Verify that anonymous and authenticated paths do not diverge in user-visible semantics without intent
- Regression expectation: existing completed and partial records remain compatible with the clarified model

## Done Criteria
- There is one clear outcome model for timer actions
- Timer UI, persistence, history, and progress counting follow the same rules
- Edge-case actions no longer create ambiguous or contradictory session outcomes
