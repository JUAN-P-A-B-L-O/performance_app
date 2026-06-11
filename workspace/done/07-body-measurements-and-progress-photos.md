# Feature: body-measurements-and-progress-photos

## Goal
Expand body tracking beyond weight so users can monitor physical progress more accurately. The expected outcome is a richer body metrics experience that supports measurements and visual progress over time.

## Scope
- Affects body metrics UI, repository support, media handling if added, and backend persistence if available
- Includes body measurement entry tracking such as waist, chest, hips, arms, and thighs
- Includes optional progress photo storage and timeline display
- Does NOT include advanced image editing or computer vision analysis

## Requirements
- Users must be able to log body measurements by date
- Users must be able to review measurement history over time
- Users must be able to attach or manage progress photos if photo support is included
- Weight, measurements, and dates must remain consistent in history views
- Missing or partial measurement fields must be accepted without breaking the flow

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Implement on top of the existing body metrics flow and the existing `MeasurementEntry` type
- Reuse current chart and summary presentation patterns where possible
- Avoid duplicating separate history models for weight and measurement timelines without strong reason
- If photo upload is added, keep storage strategy simple and compatible with current architecture

## Validation
- Verify that measurements can be created, persisted, listed, and correlated by date with body progress views
- Expected behavior is that users can track more than weight alone and review progress historically
- Regression expectation is that current body weight logging continues to work unchanged

## Done Criteria
- Users can record and review body measurements over time
- The body module supports richer progress tracking without breaking weight-only workflows
