package com.stockpilot.auth.service;

import com.stockpilot.auth.domain.UserAccount;
import com.stockpilot.common.event.DomainEvent;
import com.stockpilot.common.event.Topics;
import com.stockpilot.common.event.UserChangedEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
@RequiredArgsConstructor
public class AccountEvents {

    private final ApplicationEventPublisher publisher;

    public void publish(UserAccount account, boolean newAccount) {
        var event = new UserChangedEvent(UUID.randomUUID().toString(), account.getId(), account.getFullName(),
                account.getEmail(), account.getRole(), account.isActive(), newAccount);
        publisher.publishEvent(new DomainEvent(Topics.USERS, String.valueOf(account.getId()), event));
    }
}
