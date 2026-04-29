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

        AuthenticatedUser authenticatedUser = new AuthenticatedUser(user.getId(), List.of("USER"));

        LoginResult loginResult = new LoginResult(
                tokenService.generateAccessToken(authenticatedUser),
                tokenService.getAccessTokenExpiresInSeconds(),
                tokenService.generateRefreshToken(authenticatedUser),
                tokenService.getRefreshTokenExpiresInSeconds()
        );

        return loginResult;
    }
}
