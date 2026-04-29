# Feature: pomodoro-analytics-dashboard

## Goal
Provide a dedicated analytics/reports tab that visualizes the user’s focus evolution over time, using pomodoro data to generate meaningful insights (time spent, consistency, trends, and correlated metrics).

## Scope
- Affected areas:
  - frontend
  - backend (analytics aggregation layer)
  - database (read models / queries)
- Includes:
  - Analytics dashboard UI with charts
  - Time-based aggregation of pomodoro data
  - Metrics such as total focus time, sessions, streaks, and trends
- Does NOT include:
  - Advanced predictive analytics or AI recommendations (future evolution)
  - Anonymous analytics persistence (only for logged users)

## Requirements
- Access:
  - Only authenticated users can access analytics
- Data:
  - Use only persisted pomodoros associated with the user
- Core metrics:
  - Total focus time (daily, weekly, monthly)
  - Number of pomodoros per period
  - Average focus duration
  - Streaks (consecutive days with activity)
- Visualizations:
  - Time-series charts (e.g., focus time over days/weeks)
  - Distribution charts (e.g., sessions per day)
  - Summary cards (totals and averages)
- Filtering:
  - Allow filtering by date range (e.g., last 7 days, 30 days, custom)
  - Optional grouping (day, week, month)
- Correlated insights:
  - Compare volume vs consistency (e.g., many sessions vs regular usage)
  - Highlight peaks and drops in activity
- Edge cases:
  - No data → show meaningful empty state
  - Sparse data → avoid misleading charts
  - Timezone consistency for aggregations

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Where:
  - Backend:
    - Analytics service (aggregation queries)
    - Endpoints for summarized data (not raw-heavy payloads)
  - Frontend:
    - Analytics page (dashboard)
    - Chart components
- How:
  - Prefer backend aggregation (reduce frontend complexity)
  - Return pre-aggregated data (e.g., grouped by day/week)
  - Use efficient queries (indexes by userId and date)
- Reuse:
  - Reuse existing pomodoro domain and services
  - Reuse shared UI components for cards and layout
- Important:
  - Avoid sending large raw datasets to frontend
  - Keep charts simple, readable, and mobile-friendly
  - Ensure consistent time grouping logic (backend as source of truth)

## Validation
- How to test:
  - Create pomodoros across different days and verify aggregation
  - Test filters and grouping options
  - Validate calculations (totals, averages, streaks)
- Expected behavior:
  - Accurate and consistent charts reflecting real usage
  - Smooth performance even with growing data
- Regression:
  - Existing pomodoro creation and listing must remain unchanged

## Done Criteria
- Analytics tab is accessible for logged-in users
- Charts and summaries correctly represent user data
- Filters and grouping work as expected
- Performance remains acceptable with increasing data volume