package com.juan.performanceApp.auth.adapter.web.controller;

import com.juan.performanceApp.auth.adapter.web.dto.AuthenticatedUserResponseDto;
import com.juan.performanceApp.auth.adapter.web.dto.AccountLifecycleResponseDto;
import com.juan.performanceApp.auth.adapter.web.dto.LoginResponseDto;
import com.juan.performanceApp.auth.adapter.web.dto.RefreshTokenRequestDto;
import com.juan.performanceApp.auth.adapter.web.dto.UserLoginDto;
import com.juan.performanceApp.auth.adapter.web.dto.UserSignupDto;
import com.juan.performanceApp.auth.adapter.web.dto.VerifyAccountDto;
import com.juan.performanceApp.auth.application.service.auth.AccountLifecycleResult;
import com.juan.performanceApp.auth.application.service.auth.AuthActionRateLimiter;
import com.juan.performanceApp.auth.application.service.auth.AccountPendingVerificationException;
import com.juan.performanceApp.auth.application.service.auth.AuthService;
import com.juan.performanceApp.auth.application.service.auth.CurrentAuthenticatedUserProvider;
import com.juan.performanceApp.auth.application.service.auth.LoginResult;
import com.juan.performanceApp.auth.application.service.auth.SignupRateLimiter;
import com.juan.performanceApp.user.application.service.UserService;
import com.juan.performanceApp.user.domain.model.User;
import jakarta.validation.Valid;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
public class AuthController {
    final private AuthService authService;
    final private AuthActionRateLimiter authActionRateLimiter;
    final private SignupRateLimiter signupRateLimiter;
    final private CurrentAuthenticatedUserProvider currentAuthenticatedUserProvider;
    final private UserService userService;

    public AuthController(
            AuthService authService,
            AuthActionRateLimiter authActionRateLimiter,
            SignupRateLimiter signupRateLimiter,
            CurrentAuthenticatedUserProvider currentAuthenticatedUserProvider,
            UserService userService
    ){
        this.authService = authService;
        this.authActionRateLimiter = authActionRateLimiter;
        this.signupRateLimiter = signupRateLimiter;
        this.currentAuthenticatedUserProvider = currentAuthenticatedUserProvider;
        this.userService = userService;
    }

    @PostMapping()
    public ResponseEntity<LoginResponseDto> login(
            @Valid @RequestBody UserLoginDto userLoginDto,
            HttpServletRequest request
    ){
        authActionRateLimiter.checkLoginLimit(resolveClientKey(request), userLoginDto.email());

        LoginResult loginResult = authService.login(userLoginDto.email(), userLoginDto.password());

        LoginResponseDto loginResponseDto = new LoginResponseDto(
                loginResult.accessToken(),
                loginResult.accessTokenExpiresInSeconds(),
                loginResult.refreshToken(),
                loginResult.refreshTokenExpiresInSeconds(),
                new AuthenticatedUserResponseDto(
                        loginResult.userId(),
                        loginResult.userName(),
                        loginResult.userEmail()
                )
        );

        return ResponseEntity.ok(loginResponseDto);
    }

    @PostMapping("/signup")
    public ResponseEntity<AccountLifecycleResponseDto> signup(
            @Valid @RequestBody UserSignupDto userSignupDto,
            HttpServletRequest request
    ) {
        signupRateLimiter.checkLimit(resolveClientKey(request), userSignupDto.email());

        AccountLifecycleResult signupResult = authService.signup(userSignupDto.email(), userSignupDto.password());

        return ResponseEntity.status(HttpStatus.CREATED).body(new AccountLifecycleResponseDto(
                signupResult.email(),
                signupResult.state()
        ));
    }

    @PostMapping("/refresh")
    public ResponseEntity<LoginResponseDto> refresh(
            @Valid @RequestBody RefreshTokenRequestDto requestDto,
            HttpServletRequest request
    ) {
        authActionRateLimiter.checkRefreshLimit(resolveClientKey(request), requestDto.refreshToken());

        LoginResult refreshResult = authService.refresh(requestDto.refreshToken());

        LoginResponseDto loginResponseDto = new LoginResponseDto(
                refreshResult.accessToken(),
                refreshResult.accessTokenExpiresInSeconds(),
                refreshResult.refreshToken(),
                refreshResult.refreshTokenExpiresInSeconds(),
                new AuthenticatedUserResponseDto(
                        refreshResult.userId(),
                        refreshResult.userName(),
                        refreshResult.userEmail()
                )
        );

        return ResponseEntity.ok(loginResponseDto);
    }

    @PostMapping("/verify")
    public ResponseEntity<AccountLifecycleResponseDto> verify(
            @Valid @RequestBody VerifyAccountDto requestDto,
            HttpServletRequest request
    ) {
        authActionRateLimiter.checkVerificationLimit(resolveClientKey(request), requestDto.email());

        AccountLifecycleResult verificationResult = authService.verify(requestDto.email(), requestDto.token());

        return ResponseEntity.ok(new AccountLifecycleResponseDto(
                verificationResult.email(),
                verificationResult.state()
        ));
    }

    @GetMapping("/me")
    public ResponseEntity<AuthenticatedUserResponseDto> me() {
        User user = userService.findUserById(currentAuthenticatedUserProvider.requireUserId());

        if (!user.isVerified()) {
            throw new AccountPendingVerificationException();
        }

        return ResponseEntity.ok(new AuthenticatedUserResponseDto(
                user.getId(),
                user.getName(),
                user.getEmail()
        ));
    }

    private String resolveClientKey(HttpServletRequest request) {
        String forwardedFor = request.getHeader("X-Forwarded-For");

        if (forwardedFor != null && !forwardedFor.isBlank()) {
            return forwardedFor.split(",")[0].trim();
        }

        return request.getRemoteAddr();
    }

}
