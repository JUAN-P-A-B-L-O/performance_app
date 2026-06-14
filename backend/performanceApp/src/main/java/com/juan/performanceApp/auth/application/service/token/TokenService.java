package com.juan.performanceApp.auth.application.service.token;

import com.juan.performanceApp.auth.application.service.auth.AuthenticatedUser;

public interface TokenService {
    String generateAccessToken(AuthenticatedUser authenticatedUser);
    String generateRefreshToken(AuthenticatedUser authenticatedUser);
    long getAccessTokenExpiresInSeconds();
    long getRefreshTokenExpiresInSeconds();
    Boolean valitadeToken(String token);
    Boolean validateRefreshToken(String token);
    AuthenticatedUser parse(String token);
    AuthenticatedUser parseRefreshToken(String token);

}
