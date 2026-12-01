package com.example.demo.dto;


import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CreateProjectRequest {
    @NotBlank(message = "Name cannot be blank")
    @Size(max = 255, message = "Project name must be under 255 characters")
    private String name;


    @Size(max = 1000, message = "Description must be under 1000 characters")
    private String description;
}
