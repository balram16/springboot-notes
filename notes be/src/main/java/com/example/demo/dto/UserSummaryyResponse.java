package com.example.demo.dto;
import com.example.demo.model.User;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UserSummaryyResponse {

    private Long id;
    private String name;
    private String email;
    private String role;


    public static UserSummaryyResponse from(User user){
        return UserSummaryyResponse.builder()
                .name(user.getName())
                .id(user.getId())
                .email(user.getEmail())
                .role(user.getRole().name())
                .build();
    }
}
