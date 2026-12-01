package com.example.demo.dto;


import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CreateTaskRequest {
    @NotBlank(message = "Task title is required")
    @Size(max = 255, message = "Title must be under 255 characters")
    private String name;
    @Size(max = 1000, message = "Description must be under 1000 characters")
    private String description;
    private Long assignedToId;
}
