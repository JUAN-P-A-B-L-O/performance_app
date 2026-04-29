package com.juan.performanceApp.user.application.service;

import com.juan.performanceApp.user.domain.model.User;
import com.juan.performanceApp.user.domain.repository.UserRepositoryI;
import com.juan.performanceApp.user.domain.service.IUserService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;


@Service
public class UserService implements IUserService
{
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
        User userToPersist = User.newUser(
                user.getName(),
                user.getEmail(),
                passwordEncoder.encode(user.getPasswordHash())
        );

        User createdUser = userRepository.create(userToPersist);

        return createdUser;
    }


}
