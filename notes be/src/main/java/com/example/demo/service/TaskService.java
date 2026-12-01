package com.example.demo.service;

import com.example.demo.dto.CreateTaskRequest;
import com.example.demo.dto.TaskResponse;
import com.example.demo.dto.UpdateTaskStatusRequest;
import com.example.demo.exception.BadRequestException;
import com.example.demo.exception.ResourceNotFoundException;
import com.example.demo.model.*;
import com.example.demo.repository.ProjectRepo;
import com.example.demo.repository.TaskRepo;
import com.example.demo.repository.UserRepo;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class TaskService {

    private final TaskRepo taskRepo;
    private final ProjectRepo projectRepo;
    private final UserRepo userRepo;

    @Transactional
    public TaskResponse createTask(Long projectId, CreateTaskRequest request, String userEmail) {
        User currentUser = getUserByEmail(userEmail);
        Project project = getProjectAndVerifyAccess(projectId, currentUser);

        User assignee = null;
        if (request.getAssignedToId() != null) {
            assignee = userRepo.findById(request.getAssignedToId())
                    .orElseThrow(() -> new ResourceNotFoundException("Assignee user not found"));

            if (!projectRepo.existsByIdAndMembersId(projectId, assignee.getId())) {
                throw new BadRequestException("Assignee must be a member of this project");
            }
        }

        Task task = Task.builder()
                .title(request.getName())
                .description(request.getDescription())
                .status(TaskStatus.TODO)
                .project(project)
                .assignedTo(assignee)
                .build();

        Task saved = taskRepo.save(task);
        return TaskResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public Page<TaskResponse> getProjectTasks(
            Long projectId,
            TaskStatus status,
            Pageable pageable,
            String userEmail
    ) {
        User currentUser = getUserByEmail(userEmail);
        getProjectAndVerifyAccess(projectId, currentUser);

        Page<Task> tasks = (status != null)
                ? taskRepo.findByProjectIdAndStatus(projectId, status, pageable)
                : taskRepo.findByProjectId(projectId, pageable);

        return tasks.map(TaskResponse::from);
    }

    @Transactional
    public TaskResponse updateTaskStatus(
            Long projectId,
            Long taskId,
            UpdateTaskStatusRequest request,
            String userEmail
    ) {
        User currentUser = getUserByEmail(userEmail);
        getProjectAndVerifyAccess(projectId, currentUser);

        Task task = taskRepo.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found with id: " + taskId));

        if (!task.getProject().getId().equals(projectId)) {
            throw new BadRequestException("Task does not belong to this project");
        }

        // MEMBER sirf apne assigned tasks ka status update kar sakta hai
        if (currentUser.getRole() == Role.MEMBER) {
            boolean isAssignedToMe = task.getAssignedTo() != null
                    && task.getAssignedTo().getId().equals(currentUser.getId());
            if (!isAssignedToMe) {
                throw new AccessDeniedException("You can only update status of tasks assigned to you");
            }
        }

        task.setStatus(request.getStatus());
        Task updated = taskRepo.save(task);
        return TaskResponse.from(updated);
    }

    @Transactional
    public void deleteTask(Long projectId, Long taskId, String userEmail) {
        User currentUser = getUserByEmail(userEmail);
        getProjectAndVerifyAccess(projectId, currentUser);

        Task task = taskRepo.findById(taskId)
                .orElseThrow(() -> new ResourceNotFoundException("Task not found with id: " + taskId));

        if (!task.getProject().getId().equals(projectId)) {
            throw new BadRequestException("Task does not belong to this project");
        }

        taskRepo.delete(task);
    }

    private User getUserByEmail(String email) {
        return userRepo.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    private Project getProjectAndVerifyAccess(Long projectId, User user) {
        Project project = projectRepo.findById(projectId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found with id: " + projectId));

        if (user.getRole() != Role.ADMIN && !projectRepo.existsByIdAndMembersId(projectId, user.getId())) {
            throw new AccessDeniedException("You are not a member of this project");
        }
        return project;
    }
}