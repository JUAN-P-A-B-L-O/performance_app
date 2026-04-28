# Feature: enable-language-selection-i18n

## Goal
Allow users to easily switch the system language (English or PT-BR), ensuring that all frontend texts dynamically adapt based on the selected language.

## Scope
- Affected areas:
  - frontend
  - shared UI/components
  - translation/i18n layer
- Includes:
  - Language selector (UI control)
  - Dynamic translation of all user-facing text
  - Centralized translation management
- Does NOT include:
  - Backend internationalization (unless strictly required)
  - Translation of external/third-party content

## Requirements
- The system must support at least:
  - English (EN)
  - Portuguese (PT-BR)
- All user-facing content must be translatable:
  - Labels
  - Buttons
  - Messages (success, error, warnings)
  - Form placeholders and inputs
  - Empty states and tooltips
- Language selection must:
  - Be easily accessible (e.g., header or settings)
  - Persist across sessions (localStorage or equivalent)
  - Apply instantly without requiring page reload
- The translation system must:
  - Use keys instead of hardcoded strings
  - Fallback safely if a translation is missing
- Edge cases:
  - Dynamic values (e.g., numbers, dates, currency) must respect locale
  - Long translations must not break layout

## Constraints
- Do NOT break existing behavior
- Do NOT change API contracts unless strictly necessary
- Keep changes incremental and localized
- Follow existing architecture and patterns

## Implementation Notes
- Where:
  - Create or integrate an i18n layer (e.g., translation service or library)
  - Refactor UI components to consume translation keys
- How:
  - Replace hardcoded strings with translation keys (e.g., t('user.name'))
  - Organize translations by domain/module (e.g., user.json, dashboard.json)
  - Store selected language in a global state (context/store)
- Reuse:
  - Reuse existing layout/components without duplication
- Important:
  - Keep translation keys stable and meaningful
  - Avoid coupling translations directly to components (use abstraction)

## Validation
- How to test:
  - Switch between EN and PT-BR and verify all screens
  - Test key flows (forms, errors, navigation)
- Expected behavior:
  - All visible text updates according to selected language
  - No untranslated or mixed-language UI elements
- Regression:
  - Existing functionality must remain unchanged

## Done Criteria
- Language selector is implemented and accessible
- All frontend text is driven by translation keys
- Language persists and updates dynamically
- UI remains consistent and functional in both languages