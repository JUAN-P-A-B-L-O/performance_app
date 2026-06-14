package com.juan.performanceApp.auth.application.service.auth;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class CurrentAuthenticatedUserProviderTest {

    private final CurrentAuthenticatedUserProvider provider = new CurrentAuthenticatedUserProvider();

    @AfterEach
    void clearSecurityContext() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void requireUserIdThrowsWhenAuthenticationIsMissing() {
        AuthenticationCredentialsNotFoundException exception = assertThrows(
                AuthenticationCredentialsNotFoundException.class,
                provider::requireUserId
        );

        assertEquals("Authentication is required", exception.getMessage());
    }

    @Test
    void requireUserIdReturnsAuthenticatedPrincipalUuid() {
        UUID userId = UUID.randomUUID();
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        userId.toString(),
                        null,
                        AuthorityUtils.NO_AUTHORITIES
                )
        );

        assertEquals(userId, provider.requireUserId());
    }

    @Test
    void requireUserIdTreatsMalformedPrincipalAsMissingAuthentication() {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(
                        "not-a-uuid",
                        null,
                        AuthorityUtils.NO_AUTHORITIES
                )
        );

        assertEquals(java.util.Optional.empty(), provider.currentUserId());

        AuthenticationCredentialsNotFoundException exception = assertThrows(
                AuthenticationCredentialsNotFoundException.class,
                provider::requireUserId
        );

        assertEquals("Authentication is required", exception.getMessage());
    }
}
