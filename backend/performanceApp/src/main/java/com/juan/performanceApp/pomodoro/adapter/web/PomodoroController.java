package com.juan.performanceApp.pomodoro.adapter.web;


import com.juan.performanceApp.auth.application.service.auth.CurrentAuthenticatedUserProvider;
import com.juan.performanceApp.pomodoro.adapter.web.dto.CreatePomodoroDto;
import com.juan.performanceApp.pomodoro.adapter.web.dto.PomodoroResponseDto;
import com.juan.performanceApp.pomodoro.adapter.web.mapper.PomodoroDtoMapper;
import com.juan.performanceApp.pomodoro.application.service.PomodoroService;
import com.juan.performanceApp.pomodoro.domain.model.Pomodoro;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/pomodoros")
public class PomodoroController {
    PomodoroService pomodoroService;
    CurrentAuthenticatedUserProvider currentAuthenticatedUserProvider;

    public PomodoroController(
            PomodoroService pomodoroService,
            CurrentAuthenticatedUserProvider currentAuthenticatedUserProvider
    ) {
        this.pomodoroService = pomodoroService;
        this.currentAuthenticatedUserProvider = currentAuthenticatedUserProvider;
    }

    @GetMapping()
    public ResponseEntity<List<PomodoroResponseDto>> findAll(){
        List<Pomodoro> pomodoros = pomodoroService.findAll(
                currentAuthenticatedUserProvider.requireUserId()
        );

        return ResponseEntity.status(HttpStatus.OK)
                .body(PomodoroDtoMapper.toDto(pomodoros));
    }

    @GetMapping("/{id}")
    public ResponseEntity<PomodoroResponseDto> findById(@PathVariable UUID id){
        Pomodoro pomodoro = pomodoroService.findById(
                id,
                currentAuthenticatedUserProvider.requireUserId()
        );

        return ResponseEntity.status(HttpStatus.OK)
                .body(PomodoroDtoMapper.toDto(pomodoro));
    }

    @PostMapping("/start")
    public ResponseEntity<PomodoroResponseDto> createPomodoro(@RequestBody @Valid CreatePomodoroDto createPomodoroDto){
        Pomodoro createdPomodoro = pomodoroService
                .createPomodoro(
                        PomodoroDtoMapper.toDomain(createPomodoroDto),
                        currentAuthenticatedUserProvider.requireUserId()
                );

        return ResponseEntity.status(HttpStatus.CREATED).body(PomodoroDtoMapper.toDto(createdPomodoro));
    }

    @PostMapping("/{id}/finish")
    public ResponseEntity<PomodoroResponseDto> finishPomodoro(@PathVariable UUID id) {
        Pomodoro pomodoro = pomodoroService.finishPomodoro(
                id,
                currentAuthenticatedUserProvider.requireUserId()
        );

        return ResponseEntity.status(HttpStatus.OK).body(PomodoroDtoMapper.toDto(pomodoro));
    }
}
