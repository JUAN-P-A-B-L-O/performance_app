package com.juan.performanceApp.pomodoro.infrastructure.config;


import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class PomodoroConfig  implements WebMvcConfigurer {
    private static final String FRONTEND_ORIGIN = "http://localhost:5175";
//
//    @Bean
//    public PomodoroRepositoryI findAllPomodoroRepository (){
//        return new PomodoroRepositoryImpl() {};
//
//    }


    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/**")
                .allowedOrigins(FRONTEND_ORIGIN)
                .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
                .allowedHeaders("*")
                .allowCredentials(true);
    }
}
