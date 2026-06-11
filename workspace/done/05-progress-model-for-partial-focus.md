# Feature: 5. progress-model-for-partial-focus

## Goal
Separate daily goal progress from strict completed-session counting so partially completed focus work can still contribute in a controlled and consistent way. The expected outcome is a more useful progress model that reflects real effort instead of only all-or-nothing completed pomodoros.

## Scope
- Frontend goal or daily target presentation in the pomodoro experience
- Backend or frontend progress counting logic, depending on where the current goal metric is derived
- Includes defining how partial focus contributes to daily progress
- Includes preserving the distinction between fully completed sessions and partial effort
- Does NOT include redesigning the full analytics module or introducing gamification systems

## Requirements
- The system must distinguish between completed pomodoro count and daily progress toward a focus goal
- Partial focus sessions must contribute to progress according to a clear rule instead of being ignored entirely
- Full completed pomodoros must continue to count as full progress units
- The contribution rule for partial focus must be deterministic and visible enough that users are not surprised by the result
- Progress counting must remain consistent when a user switches to break before a session is fully completed
- Edge case: very short or accidental focus starts must not inflate progress unfairly if they fall below the defined contribution threshold

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Build on top of the clarified session outcome rules instead of adding a second ad hoc interpretation layer
- Reuse existing completed-today metrics where they are still valid, and introduce a separate progress metric only where needed
- Keep the rule simple in the first iteration, such as threshold- or proportion-based contribution, if that matches the current product direction
- Avoid duplicating status logic between timer handling, history views, and progress calculation
- If API changes are required, keep them minimal and preserve existing completed-session semantics

## Validation
- Verify that a fully completed focus session counts as full progress
- Verify that a partial focus session contributes according to the defined rule and does not disappear from the goal model
- Verify that switching to break before completion still produces the expected progress contribution
- Regression expectation: existing completed-session history and analytics remain correct while the goal model becomes more representative

## Done Criteria
- Daily progress reflects both valid completed focus and defined partial focus contribution
- Completed-session count remains distinct from the broader progress metric
- Users can understand why their goal progressed after incomplete but meaningful focus work
