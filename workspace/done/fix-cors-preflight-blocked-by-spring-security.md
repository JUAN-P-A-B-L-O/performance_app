# Feature: fix-cors-preflight-and-auth-integration

## Goal
Fully resolve CORS issues blocking authentication requests, ensuring the frontend can communicate with the backend without preflight failures and that login works reliably.

## Scope
- Backend: Spring Security, CORS config, filters
- Frontend: request compatibility (no structural changes)
- Includes:
  - Fixing preflight (OPTIONS) handling
  - Ensuring correct CORS headers
  - Aligning security + CORS behavior
- Does NOT include:
  - Changing business logic
  - Disabling security protections

## Requirements
- All requests from `http://localhost:5173` must be accepted
- Preflight (OPTIONS) requests must:
  - Return HTTP 200
  - Include proper CORS headers
- Authentication endpoint `/auth` must:
  - Be accessible without CORS errors
- System must:
  - Not block requests before CORS is applied
  - Not require frontend changes to work

## Constraints
- Do NOT disable Spring Security
- Do NOT use wildcard origins in production logic
- Keep configuration centralized
- Maintain security integrity

## Implementation Notes
- Fix must ensure:
  - Spring Security processes CORS correctly
  - Preflight requests are never blocked
  - JWT/auth filters do not interfere with OPTIONS requests
- CORS must be configured at security level (not only MVC)
- All necessary headers must be returned automatically
- Any conflicting or duplicated CORS configs must be removed
- Filter chain must allow CORS before authentication logic
- Requests must not fail silently or be dropped

## Validation
- Browser no longer shows CORS error
- OPTIONS request returns 200 with correct headers
- POST `/auth` executes successfully
- Login flow works from frontend without network failure

## Done Criteria
- No CORS errors in console
- Preflight requests succeed
- Auth endpoint is reachable
- System behaves consistently across requests