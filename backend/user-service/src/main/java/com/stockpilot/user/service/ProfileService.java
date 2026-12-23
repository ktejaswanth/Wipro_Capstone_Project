package com.stockpilot.user.service;

import com.stockpilot.common.event.UserChangedEvent;
import com.stockpilot.common.exception.NotFoundException;
import com.stockpilot.common.security.AuthUser;
import com.stockpilot.user.domain.UserProfile;
import com.stockpilot.user.dto.ProfileDtos.ProfileRequest;
import com.stockpilot.user.dto.ProfileDtos.ProfileResponse;
import com.stockpilot.user.repository.UserProfileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ProfileService {

    private final UserProfileRepository profiles;

    @Transactional(readOnly = true)
    public List<ProfileResponse> search(String search) {
        return profiles.search(search == null ? "" : search.trim()).stream().map(ProfileResponse::from).toList();
    }

    /** Creates the profile on first use if the Kafka message has not arrived yet. */
    @Transactional
    public ProfileResponse ownProfile(AuthUser user) {
        return ProfileResponse.from(findOrCreate(user));
    }

    @Transactional
    public ProfileResponse updateOwn(AuthUser user, ProfileRequest request) {
        return ProfileResponse.from(apply(findOrCreate(user), request));
    }

    @Transactional
    public ProfileResponse update(Long id, ProfileRequest request) {
        UserProfile profile = profiles.findById(id).orElseThrow(() -> NotFoundException.of("User", id));
        return ProfileResponse.from(apply(profile, request));
    }

    @Transactional
    public void sync(UserChangedEvent event) {
        UserProfile profile = profiles.findById(event.userId())
                .orElseGet(() -> new UserProfile(event.userId(), event.fullName(), event.email(), event.role()));
        profile.setFullName(event.fullName());
        profile.setEmail(event.email());
        profile.setRole(event.role());
        profile.setActive(event.active());
        profiles.save(profile);
    }

    private UserProfile findOrCreate(AuthUser user) {
        return profiles.findById(user.id())
                .orElseGet(() -> profiles.save(
                        new UserProfile(user.id(), user.name(), user.email(), user.role())));
    }

    private UserProfile apply(UserProfile profile, ProfileRequest request) {
        profile.setPhone(request.phone());
        profile.setJobTitle(request.jobTitle());
        profile.setDepartment(request.department());
        return profile;
    }
}
