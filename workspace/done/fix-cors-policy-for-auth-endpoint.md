# Feature: fix-cors-policy-for-auth-endpoint

## Goal
Resolve CORS issues preventing the frontend (http://localhost:5175) from accessing the backend (/auth endpoint), ensuring proper cross-origin communication during authentication.

## Scope
- Backend: Spring Boot CORS configuration, security config
- Frontend: request origin validation (no major changes)
- Includes:
  - Fixing preflight (OPTIONS) request handling
  - Allowing frontend origin explicitly
- Does NOT include:
  - Changing authentication logic
  - Disabling security protections

## Requirements
- Fix error:
  - `No 'Access-Control-Allow-Origin' header is present`
- Ensure:
  - Backend allows requests from `http://localhost:5175`
  - Preflight (OPTIONS) requests return correct headers
- Required headers:
  - `Access-Control-Allow-Origin`
  - `Access-Control-Allow-Methods`
  - `Access-Control-Allow-Headers`
- Behavior:
  - Login request must succeed without CORS blocking
- Edge cases:
  - OPTIONS request blocked by security
  - Missing headers in response
  - CORS configured but overridden by security filter

## Constraints
- Do NOT disable security entirely
- Do NOT allow all origins in production (`*`)
- Keep configuration centralized
- Follow Spring Boot best practices

## Implementation Notes

### Step 1: Global CORS config
```java
@Bean
public WebMvcConfigurer corsConfigurer() {
    return new WebMvcConfigurer() {
        @Override
        public void addCorsMappings(CorsRegistry registry) {
            registry.addMapping("/**")
                .allowedOrigins("http://localhost:5175")
                .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
                .allowedHeaders("*")
                .allowCredentials(true);
        }
    };
}