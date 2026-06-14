# Feature: 5. daily-target-and-cycle-progress

## Goal
Turn raw completed-session counts into a clearer daily objective by exposing a target and visible progress through the user's pomodoro day. The expected outcome is stronger feedback, better pacing, and a more actionable sense of progress.

## Scope
- Frontend home and timer experience
- Optional backend or local preference persistence only if required by existing architecture
- Includes a configurable or default daily pomodoro target
- Includes visible progress indicators tied to completed pomodoros
- Does NOT include long-term goal planning, streak redesign, or gamification systems

## Requirements
- Users must be able to see progress toward a daily pomodoro target from the main pomodoro experience
- Progress must advance only on completed focus pomodoros, not breaks or partial sessions
- The target must have a sensible default if the user has not configured one
- The UI must make current progress and remaining target obvious at a glance
- If target configuration is supported, updates must take effect without corrupting existing completed counts
- Edge case: timezone boundaries must reset the daily target progress consistently with the existing completed-today logic

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Build on top of the existing completed-today count rather than recalculating a parallel metric
- Implement primarily in the frontend home and timer-related pomodoro screens
- Reuse existing timezone utilities and completion callbacks
- Keep target configuration simple in the first iteration; avoid introducing a broad settings system unless already present
- Avoid duplication between target progress state and history or analytics summaries

## Validation
- Verify that each completed pomodoro increments daily progress exactly once
- Verify that partial sessions and breaks do not affect target progress
- Verify that day rollover resets the progress baseline in the same way as the completed-today counter
- Regression expectation: existing count displays, history, and analytics remain correct while the new target UI adds clarity

## Done Criteria
- Users can see a clear daily pomodoro target and current progress
- Progress is based only on valid completed focus sessions
- The feature improves day-to-day usefulness without disrupting existing pomodoro reporting
