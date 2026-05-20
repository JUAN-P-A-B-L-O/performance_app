package com.juan.performanceApp.auth.adapter.web.dto;

import com.juan.performanceApp.auth.application.service.auth.AccountLifecycleState;

public record AccountLifecycleResponseDto(
        String email,
        AccountLifecycleState state
) {
}
