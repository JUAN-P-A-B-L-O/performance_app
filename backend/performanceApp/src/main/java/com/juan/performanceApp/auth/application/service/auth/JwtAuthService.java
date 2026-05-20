package com.juan.performanceApp.auth.application.service.auth;

import com.juan.performanceApp.auth.application.service.token.TokenService;
import com.juan.performanceApp.notification.application.service.VerificationEmailCommand;
import com.juan.performanceApp.notification.application.service.VerificationEmailSender;
import com.juan.performanceApp.pomodoro.domain.exception.ResourceNotFoundException;
import com.juan.performanceApp.user.application.service.UserService;
import com.juan.performanceApp.user.domain.exception.EmailAlreadyInUseException;
import com.juan.performanceApp.user.domain.model.User;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class JwtAuthService implements AuthService {
    final private TokenService tokenService;
    final private UserService userService;
    final private AccountVerificationService accountVerificationService;
    final private VerificationEmailSender verificationEmailSender;
    final private PasswordEncoder passwordEncoder;

    public JwtAuthService(
            TokenService tokenService,
            UserService userService,
            AccountVerificationService accountVerificationService,
            VerificationEmailSender verificationEmailSender,
            PasswordEncoder passwordEncoder
    ){
        this.tokenService = tokenService;
        this.userService = userService;
        this.accountVerificationService = accountVerificationService;
        this.verificationEmailSender = verificationEmailSender;
        this.passwordEncoder = passwordEncoder;
    }


    @Override
    public LoginResult login(String email, String password) {
        User user = userService.findUserByEmail(email);

        if (user == null || !passwordEncoder.matches(password, user.getPasswordHash())) {
            throw new InvalidCredentialsException();
        }

        ensureUserCanAuthenticate(user);
        return buildLoginResult(user);
    }

    @Override
    @Transactional
    public AccountLifecycleResult signup(String email, String password) {
        User existingUser = userService.findUserByEmail(email);

        if (existingUser != null) {
            if (existingUser.isVerified()) {
                throw new EmailAlreadyInUseException();
            }

            IssuedAccountVerification verification = accountVerificationService.ensureVerificationForPendingUser(existingUser.getId());
            dispatchVerificationEmail(existingUser, verification);
            return new AccountLifecycleResult(existingUser.getEmail(), AccountLifecycleState.PENDING_VERIFICATION);
        }

        User createdUser = userService.createPendingUser(
                User.newPendingUser(
                        deriveDisplayName(email),
                        email,
                        password
                )
        );
        IssuedAccountVerification verification = accountVerificationService.issueForNewUser(createdUser.getId());
        dispatchVerificationEmail(createdUser, verification);

        return new AccountLifecycleResult(createdUser.getEmail(), AccountLifecycleState.PENDING_VERIFICATION);
    }

    @Override
    @Transactional
    public AccountLifecycleResult verify(String email, String token) {
        User user = userService.findUserByEmail(email);

        if (user == null) {
            throw new InvalidAccountVerificationTokenException();
        }

        if (user.isVerified()) {
            return new AccountLifecycleResult(user.getEmail(), AccountLifecycleState.VERIFIED);
        }

        accountVerificationService.consume(user.getId(), token);
        User verifiedUser = userService.verifyUserById(user.getId());
        return new AccountLifecycleResult(verifiedUser.getEmail(), AccountLifecycleState.VERIFIED);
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

        User user;

        try {
            user = userService.findUserById(authenticatedUser.id());
        } catch (ResourceNotFoundException ex) {
            throw new InvalidCredentialsException();
        }

        ensureUserCanAuthenticate(user);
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

    private void ensureUserCanAuthenticate(User user) {
        if (user == null) {
            throw new InvalidCredentialsException();
        }

        if (!user.isVerified()) {
            throw new AccountPendingVerificationException();
        }
    }

    private void dispatchVerificationEmail(User user, IssuedAccountVerification verification) {
        if (!verification.deliveryRequired()) {
            return;
        }

        verificationEmailSender.sendVerificationEmail(new VerificationEmailCommand(
                user.getId(),
                user.getEmail(),
                verification.rawToken(),
                verification.verification().getExpiresAt(),
                verification.verification().getResendAvailableAt()
        ));
    }
}
