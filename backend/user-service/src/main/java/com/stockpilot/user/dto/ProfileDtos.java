package com.stockpilot.user.dto;

import com.stockpilot.common.security.Role;
import com.stockpilot.user.domain.UserProfile;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public final class ProfileDtos {

    private ProfileDtos() {
    }

    public record ProfileRequest(
            @Pattern(regexp = "^$|^[+0-9 ()-]{7,20}$", message = "Enter a valid phone number") String phone,
            @Size(max = 80) String jobTitle,
            @Size(max = 80) String department) {
    }

    public record ProfileResponse(Long id, String fullName, String email, Role role, boolean active,
                                  String phone, String jobTitle, String department, Instant createdAt) {

        public static ProfileResponse from(UserProfile p) {
            return new ProfileResponse(p.getId(), p.getFullName(), p.getEmail(), p.getRole(), p.isActive(),
                    p.getPhone(), p.getJobTitle(), p.getDepartment(), p.getCreatedAt());
        }
    }
}
