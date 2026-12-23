package com.stockpilot.notification.service;

import com.stockpilot.common.exception.NotFoundException;
import com.stockpilot.common.security.AuthUser;
import com.stockpilot.notification.domain.Notification;
import com.stockpilot.notification.domain.NotificationRead;
import com.stockpilot.notification.dto.NotificationResponse;
import com.stockpilot.notification.repository.NotificationReadRepository;
import com.stockpilot.notification.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private static final int HISTORY_SIZE = 100;

    private final NotificationRepository notifications;
    private final NotificationReadRepository reads;
    private final LiveStream liveStream;

    public void deliver(Notification notification) {
        if (notifications.existsByEventId(notification.getEventId())) {
            return;
        }
        // save() commits on its own, so the row exists before any browser hears about it.
        liveStream.broadcast(notifications.save(notification));
    }

    @Transactional(readOnly = true)
    public List<NotificationResponse> latest(AuthUser user) {
        Set<Long> readIds = reads.readIds(user.id());
        return visible(user).stream()
                .map(n -> NotificationResponse.of(n, readIds.contains(n.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public long unreadCount(AuthUser user) {
        Set<Long> readIds = reads.readIds(user.id());
        return visible(user).stream().filter(n -> !readIds.contains(n.getId())).count();
    }

    @Transactional
    public void markRead(Long id, AuthUser user) {
        notifications.findById(id)
                .filter(n -> n.isFor(user))
                .orElseThrow(() -> NotFoundException.of("Notification", id));
        remember(id, user);
    }

    @Transactional
    public void markAllRead(AuthUser user) {
        Set<Long> readIds = reads.readIds(user.id());
        visible(user).stream()
                .map(Notification::getId)
                .filter(id -> !readIds.contains(id))
                .forEach(id -> reads.save(new NotificationRead(id, user.id())));
    }

    private void remember(Long id, AuthUser user) {
        if (!reads.existsByNotificationIdAndUserId(id, user.id())) {
            reads.save(new NotificationRead(id, user.id()));
        }
    }

    private List<Notification> visible(AuthUser user) {
        return notifications.findVisible(user.id(), user.role().name(), PageRequest.of(0, HISTORY_SIZE));
    }
}
