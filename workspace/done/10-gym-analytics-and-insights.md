# Feature: gym-analytics-and-insights

## Goal
Turn existing gym tracking data into higher-value insights that help users adjust training, nutrition, and recovery. The expected outcome is a more analytical gym experience comparable to the pomodoro analytics already present in the product.

## Scope
- Affects gym dashboard, dedicated analytics views if added, frontend calculations, and backend aggregation support if needed
- Includes trend analysis for workouts, body metrics, nutrition adherence, and recovery signals
- Includes summary insights such as streaks, consistency, PR trends, and drop-off warnings
- Does NOT include machine learning recommendations or coach-facing reporting

## Requirements
- Users must be able to review gym progress over meaningful time ranges
- The system must aggregate tracked data into summaries and trends that are easy to interpret
- Analytics must reflect changes made to underlying workout, body, nutrition, and recovery data
- The UI must communicate sparse-data states gracefully when there is not enough history
- Large or empty date ranges must not break the experience

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Implement using the same analytics mindset already established in the pomodoro module
- Reuse existing gym calculations, cards, charts, and formatting helpers where possible
- Avoid spreading aggregation logic across many page components
- Keep the first version focused on a few high-signal metrics rather than a very broad dashboard

## Validation
- Verify that gym analytics update correctly when underlying records are created, edited, or deleted
- Expected behavior is actionable summaries and trends across training, nutrition, recovery, and body progress
- Regression expectation is that the operational gym pages remain usable even without opening analytics

## Done Criteria
- The product exposes meaningful gym trends and summary insights
- Analytics remain consistent with the underlying gym records and user actions
