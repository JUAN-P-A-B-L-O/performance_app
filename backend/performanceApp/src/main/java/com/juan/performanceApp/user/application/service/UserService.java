package com.juan.performanceApp.user.application.service;

import com.juan.performanceApp.user.domain.model.User;
import com.juan.performanceApp.user.domain.exception.EmailAlreadyInUseException;
import com.juan.performanceApp.pomodoro.domain.exception.ResourceNotFoundException;
import com.juan.performanceApp.user.domain.repository.UserRepositoryI;
import com.juan.performanceApp.user.domain.service.IUserService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.UUID;


@Service
public class UserService implements IUserService
{
    private static final int MIN_PASSWORD_LENGTH = 8;

    final private UserRepositoryI userRepository;
    final private PasswordEncoder passwordEncoder;

    public UserService(UserRepositoryI userRepositoryI, PasswordEncoder passwordEncoder){
        this.userRepository = userRepositoryI;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public User findUserByEmail(String email) {
        if (email == null) {
            return null;
        }

        return userRepository.findByEmail(email.trim().toLowerCase());
    }

    @Override
    public User createUser(User user) {
        validatePasswordStrength(user.getPasswordHash());

        if (findUserByEmail(user.getEmail()) != null) {
            throw new EmailAlreadyInUseException();
        }

        User userToPersist = User.newUser(
                user.getName(),
                user.getEmail(),
                passwordEncoder.encode(user.getPasswordHash())
        );

        User createdUser = userRepository.create(userToPersist);

        return createdUser;
    }

    public User findUserById(UUID userId) {
        User user = userRepository.findById(userId);

        if (user == null) {
            throw new ResourceNotFoundException("User", userId);
        }

        return user;
    }

    private void validatePasswordStrength(String rawPassword) {
        if (rawPassword == null || rawPassword.isBlank()) {
            throw new IllegalArgumentException("Password must not be blank");
        }

        if (rawPassword.length() < MIN_PASSWORD_LENGTH) {
            throw new IllegalArgumentException("Password must be at least 8 characters long");
        }

        boolean containsLetter = rawPassword.chars().anyMatch(Character::isLetter);
        boolean containsDigit = rawPassword.chars().anyMatch(Character::isDigit);

        if (!containsLetter || !containsDigit) {
            throw new IllegalArgumentException("Password must contain at least one letter and one number");
        }
    }

}
