package com.juan.performanceApp.auth.application.service.auth;

import com.juan.performanceApp.user.domain.model.AccountVerification;
import com.juan.performanceApp.user.domain.repository.AccountVerificationRepositoryI;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

@Service
public class AccountVerificationService {
    static final Duration TOKEN_LIFETIME = Duration.ofHours(24);
    static final Duration RESEND_COOLDOWN = Duration.ofMinutes(15);

    private final AccountVerificationRepositoryI accountVerificationRepository;
    private final VerificationTokenGenerator verificationTokenGenerator;
    private final Clock clock;

    @Autowired
    public AccountVerificationService(
            AccountVerificationRepositoryI accountVerificationRepository,
            VerificationTokenGenerator verificationTokenGenerator
    ) {
        this(accountVerificationRepository, verificationTokenGenerator, Clock.systemUTC());
    }

    AccountVerificationService(
            AccountVerificationRepositoryI accountVerificationRepository,
            VerificationTokenGenerator verificationTokenGenerator,
            Clock clock
    ) {
        this.accountVerificationRepository = accountVerificationRepository;
        this.verificationTokenGenerator = verificationTokenGenerator;
        this.clock = clock;
    }

    public AccountVerification issueForNewUser(UUID userId) {
        return saveIssuedVerification(userId);
    }

    public AccountVerification ensureVerificationForPendingUser(UUID userId) {
        AccountVerification existingVerification = accountVerificationRepository.findByUserId(userId);

        if (existingVerification == null || existingVerification.canBeReissuedAt(now())) {
            return saveIssuedVerification(userId);
        }

        return existingVerification;
    }

    public AccountVerification consume(UUID userId, String rawToken) {
        AccountVerification verification = accountVerificationRepository.findByUserId(userId);

        if (verification == null || !verification.matches(rawToken)) {
            throw new InvalidAccountVerificationTokenException();
        }

        if (verification.isExpiredAt(now())) {
            throw new ExpiredAccountVerificationTokenException();
        }

        if (verification.isConsumed()) {
            return verification;
        }

        return accountVerificationRepository.save(verification.consume(now()));
    }

    private AccountVerification saveIssuedVerification(UUID userId) {
        Instant now = now();
        return accountVerificationRepository.save(AccountVerification.issue(
                userId,
                verificationTokenGenerator.generate(),
                now.plus(TOKEN_LIFETIME),
                now.plus(RESEND_COOLDOWN)
        ));
    }

    private Instant now() {
        return Instant.now(clock);
    }
}
