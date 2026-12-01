package com.example.demo.service;


import com.example.demo.dto.AddMemberRequest;
import com.example.demo.dto.CreateProjectRequest;
import com.example.demo.dto.ProjectResponse;
import com.example.demo.exception.BadRequestException;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.model.Project;
import com.example.demo.model.Role;
import com.example.demo.model.User;
import com.example.demo.repository.ProjectRepo;
import com.example.demo.repository.UserRepo;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class ProjectService {


    private final UserRepo userRepo;
    private final ProjectRepo projectRepo;

    @Transactional
    public ProjectResponse createProject(CreateProjectRequest createProjectRequest, String adminEmail){
        User admin = userRepo.findByEmail(adminEmail)
                .orElseThrow(()->new ResourceNotFoundException("User not found"));
        Project project= Project.builder()
                .name(createProjectRequest.getName())
                .description(createProjectRequest.getDescription())
                .createdBy(admin)
                .build();

        project.getMembers().add(admin);

        Project saved= projectRepo.save(project);
        return ProjectResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<ProjectResponse> getUserProject(String email){
        User user= userRepo.findByEmail(email)
                .orElseThrow(()->new ResourceNotFoundException("User not found with this email"));

        List<Project> projects= (user.getRole()== Role.ADMIN)
                ? projectRepo.findAll()
                :projectRepo.findByMembersId(user.getId());

        return projects.stream()
                .map(ProjectResponse::from)
                .toList();
    }
    @Transactional
    public ProjectResponse addMember(Long projId, AddMemberRequest addMemberRequest){
        User user = userRepo.findByEmail(addMemberRequest.getEmail())
                .orElseThrow(()-> new ResourceNotFoundException("Email doesnt exists"));
        Project project= projectRepo.findById(projId)
                .orElseThrow(()->new ResourceNotFoundException("This proj doesnt exists"));

        if (project.getMembers().contains(user)){
            throw new BadRequestException("User already there");
        }
        project.getMembers().add(user);
        Project updated= projectRepo.save(project);
        return ProjectResponse.from(updated);
    }
    @Transactional
    public void deleteProject(Long projectId) {
        Project project = projectRepo.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found with id: " + projectId));

        projectRepo.delete(project);
    }
}
