package com.juan.performanceApp.user.application.service;

import com.juan.performanceApp.user.domain.exception.EmailAlreadyInUseException;
import com.juan.performanceApp.user.domain.model.User;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class DefaultAdminUserInitializer implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(DefaultAdminUserInitializer.class);
    static final String DEFAULT_ADMIN_NAME = "Admin";
    static final String DEFAULT_ADMIN_EMAIL = "adm@gmail.com";
    static final String DEFAULT_ADMIN_PASSWORD = "admin123";

    private final UserService userService;

    public DefaultAdminUserInitializer(UserService userService) {
        this.userService = userService;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (userService.findUserByEmail(DEFAULT_ADMIN_EMAIL) != null) {
            return;
        }

        try {
            userService.createUser(User.newUser(
                    DEFAULT_ADMIN_NAME,
                    DEFAULT_ADMIN_EMAIL,
                    DEFAULT_ADMIN_PASSWORD
            ));
            log.info("startup.default_admin.created email={}", DEFAULT_ADMIN_EMAIL);
        } catch (EmailAlreadyInUseException exception) {
            log.info("startup.default_admin.skipped email={} reason=email_conflict", DEFAULT_ADMIN_EMAIL);
        }
    }
}
