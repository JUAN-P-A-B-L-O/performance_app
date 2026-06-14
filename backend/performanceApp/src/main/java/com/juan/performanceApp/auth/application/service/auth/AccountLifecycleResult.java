package com.juan.performanceApp.auth.application.service.auth;

public record AccountLifecycleResult(
        String email,
        AccountLifecycleState state
) {
}
