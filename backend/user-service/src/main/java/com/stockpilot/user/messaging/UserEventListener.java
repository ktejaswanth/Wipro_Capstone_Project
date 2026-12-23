package com.stockpilot.user.messaging;

import com.stockpilot.common.event.Topics;
import com.stockpilot.common.event.UserChangedEvent;
import com.stockpilot.user.service.ProfileService;
import lombok.RequiredArgsConstructor;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class UserEventListener {

    private final ProfileService profiles;

    @KafkaListener(topics = Topics.USERS)
    public void onUserChanged(UserChangedEvent event) {
        profiles.sync(event);
    }
}
