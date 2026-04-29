package com.juan.performanceApp.auth.adapter.web.controller;

import com.juan.performanceApp.auth.adapter.web.dto.LoginResponseDto;
import com.juan.performanceApp.auth.adapter.web.dto.UserLoginDto;
import com.juan.performanceApp.auth.adapter.web.dto.UserSignupDto;
import com.juan.performanceApp.auth.application.service.auth.AuthService;
import com.juan.performanceApp.auth.application.service.auth.LoginResult;
import com.juan.performanceApp.auth.application.service.auth.SignupRateLimiter;
import jakarta.validation.Valid;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Optional;

@RestController
@RequestMapping("/auth")
public class AuthController {
    final private AuthService authService;
    final private SignupRateLimiter signupRateLimiter;

    public AuthController(AuthService authService, SignupRateLimiter signupRateLimiter){
        this.authService = authService;
        this.signupRateLimiter = signupRateLimiter;
    }

    @PostMapping()
    public ResponseEntity<LoginResponseDto> login(@Valid @RequestBody UserLoginDto userLoginDto){

        LoginResult loginResult = authService.login(userLoginDto.email(), userLoginDto.password());

        LoginResponseDto loginResponseDto = new LoginResponseDto(
                loginResult.accessToken(),
                loginResult.accessTokenExpiresInSeconds(),
                loginResult.refreshToken(),
                loginResult.refreshTokenExpiresInSeconds()
        );

        return ResponseEntity.ok(loginResponseDto);
    }

    @PostMapping("/signup")
    public ResponseEntity<LoginResponseDto> signup(
            @Valid @RequestBody UserSignupDto userSignupDto,
            HttpServletRequest request
    ) {
        signupRateLimiter.checkLimit(resolveClientKey(request));

        LoginResult signupResult = authService.signup(userSignupDto.email(), userSignupDto.password());

        LoginResponseDto loginResponseDto = new LoginResponseDto(
                signupResult.accessToken(),
                signupResult.accessTokenExpiresInSeconds(),
                signupResult.refreshToken(),
                signupResult.refreshTokenExpiresInSeconds()
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(loginResponseDto);
    }

    private String resolveClientKey(HttpServletRequest request) {
        String forwardedFor = request.getHeader("X-Forwarded-For");

        if (forwardedFor != null && !forwardedFor.isBlank()) {
            return forwardedFor.split(",")[0].trim();
        }

        return request.getRemoteAddr();
    }

}
