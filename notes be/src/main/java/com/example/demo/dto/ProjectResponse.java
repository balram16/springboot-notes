package com.example.demo.dto;


import com.example.demo.model.Project;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProjectResponse {
private Long id;
private String name;
private String description;
private UserSummaryyResponse createdBy;
private List<UserSummaryyResponse> members;
private LocalDateTime createdAt;


public static ProjectResponse from(Project project){
    return ProjectResponse.builder()
            .id(project.getId())
            .name(project.getName())
            .description(project.getDescription())
            .createdBy(project.getCreatedBy()!=null ? UserSummaryyResponse.from(project.getCreatedBy()):null)


            .members(project.getMembers().stream()
                    .map(UserSummaryyResponse::from)
                    .toList())
            .createdAt(project.getCreatedAt())
            .build();
}


}
