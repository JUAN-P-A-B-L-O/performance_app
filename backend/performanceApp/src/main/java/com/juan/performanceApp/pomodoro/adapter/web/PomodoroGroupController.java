package com.juan.performanceApp.pomodoro.adapter.web;

import com.juan.performanceApp.auth.application.service.auth.CurrentAuthenticatedUserProvider;
import com.juan.performanceApp.pomodoro.adapter.web.dto.CreatePomodoroGroupDto;
import com.juan.performanceApp.pomodoro.adapter.web.dto.PomodoGroupResponseDto;
import com.juan.performanceApp.pomodoro.adapter.web.mapper.PomodoGroupDtoMapper;
import com.juan.performanceApp.pomodoro.application.service.PomodoroGroupService;
import com.juan.performanceApp.pomodoro.domain.model.PomodoroGroup;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/pomodoro-groups")
public class PomodoroGroupController {
    private final PomodoroGroupService pomodoroGroupService;
    private final CurrentAuthenticatedUserProvider currentAuthenticatedUserProvider;

    public PomodoroGroupController(
            PomodoroGroupService pomodoroGroupService,
            CurrentAuthenticatedUserProvider currentAuthenticatedUserProvider
    ) {
       this.pomodoroGroupService = pomodoroGroupService;
       this.currentAuthenticatedUserProvider = currentAuthenticatedUserProvider;
    }

    @GetMapping
    public ResponseEntity<List<PomodoGroupResponseDto>> findAll(){
        List<PomodoroGroup> pomodoroGroups = pomodoroGroupService.findAll(
                currentAuthenticatedUserProvider.requireUserId()
        );

        return ResponseEntity
                .status(HttpStatus.OK)
                .body(PomodoGroupDtoMapper.toDto(pomodoroGroups));
    }

    @GetMapping("/{id}")
    public ResponseEntity<PomodoGroupResponseDto> findById(@PathVariable UUID id) {
        PomodoroGroup pomodoroGroup = pomodoroGroupService.findById(
                id,
                currentAuthenticatedUserProvider.requireUserId()
        );

        return ResponseEntity.status(HttpStatus.OK)
                .body(PomodoGroupDtoMapper.toDto(pomodoroGroup));
    }

    @PostMapping
    public ResponseEntity<PomodoGroupResponseDto> createPomodoroGroup(@RequestBody @Valid CreatePomodoroGroupDto createPomodoroGroupDto){
        PomodoroGroup createdPomodoroGroup = pomodoroGroupService
                .createPomodoroGroup(
                        PomodoGroupDtoMapper.toDomain(createPomodoroGroupDto),
                        currentAuthenticatedUserProvider.requireUserId()
                );

        return ResponseEntity.status(HttpStatus.CREATED).body(PomodoGroupDtoMapper.toDto(createdPomodoroGroup));
    }
}
