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

    public IssuedAccountVerification issueForNewUser(UUID userId) {
        return issueVerification(userId);
    }

    public IssuedAccountVerification ensureVerificationForPendingUser(UUID userId) {
        AccountVerification existingVerification = accountVerificationRepository.findByUserId(userId);

        if (existingVerification == null || existingVerification.canBeReissuedAt(now())) {
            return issueVerification(userId);
        }

        return IssuedAccountVerification.existing(existingVerification);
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

    private IssuedAccountVerification issueVerification(UUID userId) {
        Instant now = now();
        String rawToken = verificationTokenGenerator.generate();
        AccountVerification verification = accountVerificationRepository.save(AccountVerification.issue(
                userId,
                rawToken,
                now.plus(TOKEN_LIFETIME),
                now.plus(RESEND_COOLDOWN)
        ));

        return IssuedAccountVerification.issued(verification, rawToken);
    }

    private Instant now() {
        return Instant.now(clock);
    }
}
