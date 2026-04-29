package com.juan.performanceApp.pomodoro.application.service;

import com.juan.performanceApp.pomodoro.domain.model.PomodoroGroup;
import com.juan.performanceApp.pomodoro.domain.repository.IPomodoroGroupRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
public class PomodoroGroupService {
    private final IPomodoroGroupRepository pomodoroGroupRepository;

    public PomodoroGroupService(IPomodoroGroupRepository pomodoroGroupRepository){
        this.pomodoroGroupRepository = pomodoroGroupRepository;
    }

    public List<PomodoroGroup> findAll(UUID userId){
        return pomodoroGroupRepository.findAll(userId);
    }

    public PomodoroGroup findById(UUID id, UUID userId){
        return pomodoroGroupRepository.findById(id, userId);
    }

    public PomodoroGroup createPomodoroGroup(PomodoroGroup pomodoroGroup, UUID userId){

        PomodoroGroup createdPomodoroGroup = pomodoroGroupRepository.save(pomodoroGroup, userId);

        return createdPomodoroGroup;
    }

}
