package com.stockpilot.user;

import com.stockpilot.common.event.UserChangedEvent;
import com.stockpilot.common.security.Role;
import com.stockpilot.user.domain.UserProfile;
import com.stockpilot.user.repository.UserProfileRepository;
import com.stockpilot.user.service.ProfileService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProfileServiceTest {

    @Mock
    private UserProfileRepository profiles;

    @InjectMocks
    private ProfileService service;

    @Test
    void syncUpdatesTheRoleOfAnExistingProfileWithoutLosingDetails() {
        UserProfile existing = new UserProfile(7L, "Ravi", "ravi@example.com", Role.EMPLOYEE);
        existing.setDepartment("Receiving");
        when(profiles.findById(7L)).thenReturn(Optional.of(existing));

        service.sync(new UserChangedEvent("e1", 7L, "Ravi", "ravi@example.com", Role.MANAGER, true, false));

        assertThat(existing.getRole()).isEqualTo(Role.MANAGER);
        assertThat(existing.getDepartment()).isEqualTo("Receiving");
        verify(profiles).save(existing);
    }
}
