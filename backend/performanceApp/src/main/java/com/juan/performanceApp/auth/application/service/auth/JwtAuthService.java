package com.juan.performanceApp.auth.application.service.auth;

import com.juan.performanceApp.auth.application.service.token.TokenService;
import com.juan.performanceApp.notification.application.service.VerificationEmailCommand;
import com.juan.performanceApp.notification.application.service.VerificationEmailSender;
import com.juan.performanceApp.pomodoro.domain.exception.ResourceNotFoundException;
import com.juan.performanceApp.user.application.service.UserService;
import com.juan.performanceApp.user.domain.exception.EmailAlreadyInUseException;
import com.juan.performanceApp.user.domain.model.User;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class JwtAuthService implements AuthService {
    private static final Logger log = LoggerFactory.getLogger(JwtAuthService.class);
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
            log.warn("auth.login.failed email={} reason=invalid_credentials", maskEmail(email));
            throw new InvalidCredentialsException();
        }

        ensureUserCanAuthenticate(user);
        log.info("auth.login.succeeded userId={} email={}", user.getId(), maskEmail(user.getEmail()));
        return buildLoginResult(user);
    }

    @Override
    @Transactional
    public AccountLifecycleResult signup(String email, String password) {
        User existingUser = userService.findUserByEmail(email);

        if (existingUser != null) {
            if (existingUser.isVerified()) {
                log.info("auth.signup.rejected email={} reason=email_already_in_use", maskEmail(email));
                throw new EmailAlreadyInUseException();
            }

            IssuedAccountVerification verification = accountVerificationService.ensureVerificationForPendingUser(existingUser.getId());
            dispatchVerificationEmail(existingUser, verification, "signup_pending_account");
            log.info(
                    "auth.signup.pending email={} userId={} deliveryRequired={}",
                    maskEmail(existingUser.getEmail()),
                    existingUser.getId(),
                    verification.deliveryRequired()
            );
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
        dispatchVerificationEmail(createdUser, verification, "signup_new_account");
        log.info("auth.signup.created email={} userId={}", maskEmail(createdUser.getEmail()), createdUser.getId());

        return new AccountLifecycleResult(createdUser.getEmail(), AccountLifecycleState.PENDING_VERIFICATION);
    }

    @Override
    @Transactional
    public AccountLifecycleResult verify(String email, String token) {
        User user = userService.findUserByEmail(email);

        if (user == null) {
            log.warn("auth.verify.failed email={} reason=user_not_found", maskEmail(email));
            throw new InvalidAccountVerificationTokenException();
        }

        if (user.isVerified()) {
            log.info("auth.verify.idempotent email={} userId={}", maskEmail(user.getEmail()), user.getId());
            return new AccountLifecycleResult(user.getEmail(), AccountLifecycleState.VERIFIED);
        }

        try {
            accountVerificationService.consume(user.getId(), token);
        } catch (InvalidAccountVerificationTokenException | ExpiredAccountVerificationTokenException exception) {
            log.warn("auth.verify.failed email={} userId={} reason={}", maskEmail(user.getEmail()), user.getId(), exception.getClass().getSimpleName());
            throw exception;
        }

        User verifiedUser = userService.verifyUserById(user.getId());
        log.info("auth.verify.succeeded email={} userId={}", maskEmail(verifiedUser.getEmail()), verifiedUser.getId());
        return new AccountLifecycleResult(verifiedUser.getEmail(), AccountLifecycleState.VERIFIED);
    }

    @Override
    public LoginResult refresh(String refreshToken) {
        if (!Boolean.TRUE.equals(tokenService.validateRefreshToken(refreshToken))) {
            log.warn("auth.refresh.failed reason=invalid_refresh_token");
            throw new InvalidRefreshTokenException();
        }

        AuthenticatedUser authenticatedUser = tokenService.parseRefreshToken(refreshToken);

        if (authenticatedUser == null) {
            log.warn("auth.refresh.failed reason=unparseable_refresh_token");
            throw new InvalidRefreshTokenException();
        }

        User user;

        try {
            user = userService.findUserById(authenticatedUser.id());
        } catch (ResourceNotFoundException ex) {
            log.warn("auth.refresh.failed userId={} reason=user_not_found", authenticatedUser.id());
            throw new InvalidRefreshTokenException();
        }

        ensureUserCanAuthenticate(user);
        log.info("auth.refresh.succeeded userId={} email={}", user.getId(), maskEmail(user.getEmail()));
        return buildLoginResult(user);
    }

    private LoginResult buildLoginResult(User user) {
        AuthenticatedUser authenticatedUser = new AuthenticatedUser(user.getId(), List.of("USER"));

        return new LoginResult(
                tokenService.generateAccessToken(authenticatedUser),
                tokenService.getAccessTokenExpiresInSeconds(),
                tokenService.generateRefreshToken(authenticatedUser),
                tokenService.getRefreshTokenExpiresInSeconds(),
                user.getId(),
                user.getName(),
                user.getEmail()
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
            log.info("auth.user.blocked userId={} email={} reason=pending_verification", user.getId(), maskEmail(user.getEmail()));
            throw new AccountPendingVerificationException();
        }
    }

    private void dispatchVerificationEmail(User user, IssuedAccountVerification verification, String source) {
        if (!verification.deliveryRequired()) {
            return;
        }

        try {
            verificationEmailSender.sendVerificationEmail(new VerificationEmailCommand(
                    user.getId(),
                    user.getEmail(),
                    verification.rawToken(),
                    verification.verification().getExpiresAt(),
                    verification.verification().getResendAvailableAt()
            ));
            log.info(
                    "auth.verification.dispatch.succeeded source={} userId={} email={} resendAvailableAt={} expiresAt={}",
                    source,
                    user.getId(),
                    maskEmail(user.getEmail()),
                    verification.verification().getResendAvailableAt(),
                    verification.verification().getExpiresAt()
            );
        } catch (RuntimeException exception) {
            log.warn(
                    "auth.verification.dispatch.failed source={} userId={} email={} reason={}",
                    source,
                    user.getId(),
                    maskEmail(user.getEmail()),
                    exception.getClass().getSimpleName()
            );
            throw exception;
        }
    }

    private String maskEmail(String email) {
        if (email == null || email.isBlank()) {
            return "unknown";
        }

        String normalizedEmail = email.trim().toLowerCase();
        int separatorIndex = normalizedEmail.indexOf('@');

        if (separatorIndex <= 0 || separatorIndex == normalizedEmail.length() - 1) {
            return "***";
        }

        String localPart = normalizedEmail.substring(0, separatorIndex);
        String domain = normalizedEmail.substring(separatorIndex + 1);
        String visiblePrefix = localPart.substring(0, 1);

        return visiblePrefix + "***@" + domain;
    }
}
