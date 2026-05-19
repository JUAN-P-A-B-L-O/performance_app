package com.juan.performanceApp.auth.application.service.auth;

import com.juan.performanceApp.auth.application.service.token.TokenService;
import com.juan.performanceApp.user.application.service.UserService;
import com.juan.performanceApp.user.domain.model.User;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class JwtAuthService implements AuthService {
    final private TokenService tokenService;
    final private UserService userService;
    final private PasswordEncoder passwordEncoder;

    public JwtAuthService(
            TokenService tokenService,
            UserService userService,
            PasswordEncoder passwordEncoder
    ){
        this.tokenService = tokenService;
        this.userService = userService;
        this.passwordEncoder = passwordEncoder;
    }


    @Override
    public LoginResult login(String email, String password) {
        User user = userService.findUserByEmail(email);

        if (user == null || !passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new InvalidCredentialsException();
        }

        return buildLoginResult(user);
    }

    @Override
    public LoginResult signup(String email, String password) {
        User createdUser = userService.createUser(
                User.newUser(
                        deriveDisplayName(email),
                        email,
                        password
                )
        );

        return buildLoginResult(createdUser);
    }

    @Override
    public LoginResult refresh(String refreshToken) {
        if (!Boolean.TRUE.equals(tokenService.validateRefreshToken(refreshToken))) {
            throw new InvalidCredentialsException();
        }

        AuthenticatedUser authenticatedUser = tokenService.parseRefreshToken(refreshToken);

        if (authenticatedUser == null) {
            throw new InvalidCredentialsException();
        }

        User user = userService.findUserById(authenticatedUser.id());
        return buildLoginResult(user);
    }

    private LoginResult buildLoginResult(User user) {
        AuthenticatedUser authenticatedUser = new AuthenticatedUser(user.getId(), List.of("USER"));

        return new LoginResult(
                tokenService.generateAccessToken(authenticatedUser),
                tokenService.getAccessTokenExpiresInSeconds(),
                tokenService.generateRefreshToken(authenticatedUser),
                tokenService.getRefreshTokenExpiresInSeconds()
        );
    }

    private String deriveDisplayName(String email) {
        if (email == null) {
            return "user";
        }

        String normalizedEmail = email.trim().toLowerCase();
        int separatorIndex = normalizedEmail.indexOf('@');

        if (separatorIndex <= 0) {
            return "user";
        }

        String localPart = normalizedEmail.substring(0, separatorIndex).trim();
        return localPart.isBlank() ? "user" : localPart;
    }
}
