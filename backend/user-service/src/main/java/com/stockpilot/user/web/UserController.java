package com.stockpilot.user.web;

import com.stockpilot.common.security.AuthUser;
import com.stockpilot.user.dto.ProfileDtos.ProfileRequest;
import com.stockpilot.user.dto.ProfileDtos.ProfileResponse;
import com.stockpilot.user.service.ProfileService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final ProfileService profiles;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'MANAGER')")
    public List<ProfileResponse> list(@RequestParam(required = false) String search) {
        return profiles.search(search);
    }

    @GetMapping("/me")
    public ProfileResponse me(@AuthenticationPrincipal AuthUser user) {
        return profiles.ownProfile(user);
    }

    @PutMapping("/me")
    public ProfileResponse updateMe(@AuthenticationPrincipal AuthUser user,
                                    @Valid @RequestBody ProfileRequest request) {
        return profiles.updateOwn(user, request);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ProfileResponse update(@PathVariable Long id, @Valid @RequestBody ProfileRequest request) {
        return profiles.update(id, request);
    }
}
