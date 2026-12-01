package com.example.demo.dto;

import com.example.demo.model.TaskStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class UpdateTaskStatusRequest {
    @NotNull(message = "Task status is required")
    private TaskStatus status;
}
