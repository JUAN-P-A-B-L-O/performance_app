# Feature: 3. safe-mode-switch-from-focus-to-break

## Goal
Make switching from a running focus session into a break safe and deterministic so the timer never loses progress or records the wrong outcome during the transition. The expected outcome is that users can move to break naturally without worrying about whether the session was counted, saved, or reset incorrectly.

## Scope
- Frontend timer state transitions between focus and break modes
- Pomodoro session persistence at the moment of mode switching
- Includes explicit handling of switching while the timer is running
- Includes preserving the correct outcome for the focus session before entering break mode
- Does NOT include broader cycle automation beyond the immediate focus-to-break transition

## Requirements
- When the user switches from a running focus session to a break mode, the system must resolve the focus session outcome before activating the break
- The transition must not drop elapsed progress or silently reset the session
- The next mode must only become active after the current focus outcome has been persisted or reconciled safely
- If the focus session already reached its effective threshold for counting, the switch must not lose the intended progress contribution
- The UI must give clear feedback during the transition so the user knows the switch is being processed
- Edge case: rapid clicking between focus and break modes must not create duplicate finish calls or inconsistent saved states

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Implement in the frontend timer feature where mode switching and active-session persistence are already coordinated
- Reuse the existing finish and save services rather than introducing a special transition-only persistence path
- Keep one source of truth for pending mode transitions and current session outcome
- Avoid duplication between manual stop, natural completion, and switch-triggered finalization logic
- If progress counting depends on the resolved outcome, trigger it only after the outcome is confirmed

## Validation
- Verify that switching from focus to break while the timer is running no longer loses recorded progress
- Verify that the focus session outcome is consistent in history, timer feedback, and any goal counter
- Verify that the break mode still activates correctly after the transition resolves
- Regression expectation: standard completion and manual pause flows remain stable after the switch handling is tightened

## Done Criteria
- Focus-to-break switching is deterministic and safe
- The current focus session always resolves correctly before the break takes over
- Users no longer experience lost counts or misleading resets during mode changes
