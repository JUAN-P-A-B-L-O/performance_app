# Feature: 2. guided-pomodoro-break-cycle

## Goal
Reduce friction between consecutive pomodoro cycles by guiding the user from completed focus sessions into the appropriate break mode. The expected outcome is a smoother, more intentional flow that makes the timer feel like a real cycle instead of isolated manual states.

## Scope
- Frontend pomodoro timer UX and cycle state
- Optional lightweight frontend persistence for cycle counters if already aligned with current patterns
- Includes automatic preparation of the next break after a completed pomodoro
- Includes basic cycle progression logic for short and long breaks
- Does NOT include advanced productivity coaching or calendar-style planning

## Requirements
- After a pomodoro is completed, the next recommended mode must be prepared automatically
- The system must support a predictable cycle rule for when to recommend a long break instead of a short break
- The user must still be able to override the suggested next mode manually
- The UI must communicate what the next step is and why
- The cycle rule must behave consistently across repeated pomodoro completions in the same session
- Edge case: partial pomodoros must not advance the completed-cycle counter

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Implement primarily in the timer and home-facing pomodoro frontend flow
- Reuse existing mode definitions and completion callbacks
- Keep cycle progression state isolated from persisted pomodoro session records unless there is a clear existing storage primitive to reuse
- Prefer small, explicit state transitions over implicit mode changes hidden inside multiple effects
- Avoid duplicating completion logic already handled by the timer save path

## Validation
- Verify that completing one pomodoro prepares a short break by default
- Verify that the configured cycle threshold prepares a long break at the correct time
- Verify that manual mode changes still work and do not corrupt cycle progression
- Regression expectation: partial sessions, history records, and analytics remain unchanged except for improved flow into breaks

## Done Criteria
- Completed pomodoros lead into a clear and correct next-step recommendation
- Long-break cadence is consistent and understandable
- Users can move through multiple cycles with less manual setup and no incorrect session counting
