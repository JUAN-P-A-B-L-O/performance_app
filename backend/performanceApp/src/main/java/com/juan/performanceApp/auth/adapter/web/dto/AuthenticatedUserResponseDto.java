package com.juan.performanceApp.auth.adapter.web.dto;

import java.util.UUID;

public record AuthenticatedUserResponseDto(
        UUID id,
        String name,
        String email
) {
}
