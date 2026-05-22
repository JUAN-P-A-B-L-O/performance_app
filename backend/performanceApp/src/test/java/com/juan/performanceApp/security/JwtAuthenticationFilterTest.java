package com.juan.performanceApp.security;

import com.juan.performanceApp.auth.application.service.auth.AuthenticatedUser;
import com.juan.performanceApp.auth.application.service.token.TokenService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import java.io.IOException;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class JwtAuthenticationFilterTest {

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void skipsAuthenticationWhenAuthorizationHeaderIsMissing() throws ServletException, IOException {
        RecordingTokenService tokenService = new RecordingTokenService();
        JwtAuthenticationFilter filter = new JwtAuthenticationFilter(tokenService);
        MockHttpServletRequest request = new MockHttpServletRequest();
        MockHttpServletResponse response = new MockHttpServletResponse();
        RecordingFilterChain chain = new RecordingFilterChain();

        filter.doFilter(request, response, chain);

        assertTrue(chain.invoked);
        assertEquals(0, tokenService.validateCalls);
        assertNull(SecurityContextHolder.getContext().getAuthentication());
    }

    @Test
    void skipsCorsPreflightRequests() throws ServletException, IOException {
        RecordingTokenService tokenService = new RecordingTokenService();
        JwtAuthenticationFilter filter = new JwtAuthenticationFilter(tokenService);
        MockHttpServletRequest request = new MockHttpServletRequest("OPTIONS", "/auth");
        request.addHeader("Origin", "http://localhost:5173");
        request.addHeader("Access-Control-Request-Method", "POST");
        request.addHeader("Access-Control-Request-Headers", "content-type");
        MockHttpServletResponse response = new MockHttpServletResponse();
        RecordingFilterChain chain = new RecordingFilterChain();

        filter.doFilter(request, response, chain);

        assertTrue(chain.invoked);
        assertEquals(0, tokenService.validateCalls);
        assertNull(SecurityContextHolder.getContext().getAuthentication());
    }

    @Test
    void ignoresInvalidBearerTokens() throws ServletException, IOException {
        RecordingTokenService tokenService = new RecordingTokenService();
        tokenService.valid = false;
        JwtAuthenticationFilter filter = new JwtAuthenticationFilter(tokenService);
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer invalid-token");
        MockHttpServletResponse response = new MockHttpServletResponse();
        RecordingFilterChain chain = new RecordingFilterChain();

        filter.doFilter(request, response, chain);

        assertTrue(chain.invoked);
        assertEquals("invalid-token", tokenService.lastValidatedToken);
        assertEquals(0, tokenService.parseCalls);
        assertNull(SecurityContextHolder.getContext().getAuthentication());
        assertEquals(
                JwtAuthenticationFilter.INVALID_TOKEN_MESSAGE,
                request.getAttribute(JwtAuthenticationFilter.AUTH_ERROR_ATTRIBUTE)
        );
    }

    @Test
    void treatsNullValidationResultAsInvalidTokenAndClearsExistingAuthentication() throws ServletException, IOException {
        RecordingTokenService tokenService = new RecordingTokenService();
        tokenService.valid = null;
        JwtAuthenticationFilter filter = new JwtAuthenticationFilter(tokenService);
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer token-with-null-validation");
        MockHttpServletResponse response = new MockHttpServletResponse();
        RecordingFilterChain chain = new RecordingFilterChain();
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("stale-user", null, List.of())
        );

        filter.doFilter(request, response, chain);

        assertTrue(chain.invoked);
        assertEquals("token-with-null-validation", tokenService.lastValidatedToken);
        assertEquals(0, tokenService.parseCalls);
        assertNull(SecurityContextHolder.getContext().getAuthentication());
        assertEquals(
                JwtAuthenticationFilter.INVALID_TOKEN_MESSAGE,
                request.getAttribute(JwtAuthenticationFilter.AUTH_ERROR_ATTRIBUTE)
        );
    }

    @Test
    void authenticatesRequestsWithAValidBearerToken() throws ServletException, IOException {
        UUID userId = UUID.randomUUID();
        RecordingTokenService tokenService = new RecordingTokenService();
        tokenService.valid = true;
        tokenService.parsedUser = new AuthenticatedUser(userId, List.of());
        JwtAuthenticationFilter filter = new JwtAuthenticationFilter(tokenService);
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer valid-token");
        MockHttpServletResponse response = new MockHttpServletResponse();
        RecordingFilterChain chain = new RecordingFilterChain();

        filter.doFilter(request, response, chain);

        assertTrue(chain.invoked);
        assertEquals("valid-token", tokenService.lastValidatedToken);
        assertEquals("valid-token", tokenService.lastParsedToken);

        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        assertNotNull(authentication);
        assertEquals(userId, authentication.getPrincipal());
        assertNotNull(authentication.getDetails());
    }

    @Test
    void skipsAuthenticationWhenValidatedTokenCannotBeParsed() throws ServletException, IOException {
        RecordingTokenService tokenService = new RecordingTokenService();
        tokenService.valid = true;
        JwtAuthenticationFilter filter = new JwtAuthenticationFilter(tokenService);
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Authorization", "Bearer valid-but-unparseable-token");
        MockHttpServletResponse response = new MockHttpServletResponse();
        RecordingFilterChain chain = new RecordingFilterChain();
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("stale-user", null, List.of())
        );

        filter.doFilter(request, response, chain);

        assertTrue(chain.invoked);
        assertEquals("valid-but-unparseable-token", tokenService.lastValidatedToken);
        assertEquals("valid-but-unparseable-token", tokenService.lastParsedToken);
        assertNull(SecurityContextHolder.getContext().getAuthentication());
        assertEquals(
                JwtAuthenticationFilter.INVALID_TOKEN_MESSAGE,
                request.getAttribute(JwtAuthenticationFilter.AUTH_ERROR_ATTRIBUTE)
        );
    }

    private static final class RecordingFilterChain implements FilterChain {
        private boolean invoked;

        @Override
        public void doFilter(jakarta.servlet.ServletRequest request, jakarta.servlet.ServletResponse response) {
            this.invoked = true;
        }
    }

    private static final class RecordingTokenService implements TokenService {
        private Boolean valid;
        private int validateCalls;
        private int parseCalls;
        private String lastValidatedToken;
        private String lastParsedToken;
        private AuthenticatedUser parsedUser;

        @Override
        public String generateAccessToken(AuthenticatedUser authenticatedUser) {
            return null;
        }

        @Override
        public String generateRefreshToken(AuthenticatedUser authenticatedUser) {
            return null;
        }

        @Override
        public long getAccessTokenExpiresInSeconds() {
            return 0;
        }

        @Override
        public long getRefreshTokenExpiresInSeconds() {
            return 0;
        }

        @Override
        public Boolean valitadeToken(String token) {
            this.validateCalls += 1;
            this.lastValidatedToken = token;
            return valid;
        }

        @Override
        public Boolean validateRefreshToken(String token) {
            return null;
        }

        @Override
        public AuthenticatedUser parse(String token) {
            this.parseCalls += 1;
            this.lastParsedToken = token;
            return parsedUser;
        }

        @Override
        public AuthenticatedUser parseRefreshToken(String token) {
            return null;
        }
    }
}
