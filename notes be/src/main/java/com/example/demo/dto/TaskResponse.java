package com.example.demo.dto;

import com.example.demo.model.Task;
import lombok.*;

import java.time.LocalDateTime;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class TaskResponse {

    private Long id;
    private String title;
    private String description;
    private UserSummaryyResponse assignedTo;
    private String status;
    private Long projectId;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public static TaskResponse from(Task task){
        return TaskResponse.builder()
                .id(task.getId())
                .title(task.getTitle())
                .description(task.getDescription())
                .status(task.getStatus().name())
                .projectId(task.getProject().getId())
                .assignedTo(task.getAssignedTo()!=null
                ?UserSummaryyResponse.from(task.getAssignedTo())
                        :null)
                .createdAt(task.getCreatedAt())
                .updatedAt(task.getUpdatedAt())
                .build();
    }
}
