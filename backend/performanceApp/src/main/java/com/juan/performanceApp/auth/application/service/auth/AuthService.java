package com.juan.performanceApp.auth.application.service.auth;

public interface AuthService {

    LoginResult login(String email, String password);
    AccountLifecycleResult signup(String email, String password);
    AccountLifecycleResult verify(String email, String token);
    LoginResult refresh(String refreshToken);

}
