package com.stockpilot.notification.service;

import com.stockpilot.common.security.AuthUser;
import com.stockpilot.notification.domain.Notification;
import com.stockpilot.notification.dto.NotificationResponse;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.time.Duration;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/** Pushes new notifications to open browser tabs with server sent events. */
@Component
public class LiveStream {

    private record Subscriber(AuthUser user, SseEmitter emitter) {
    }

    private final Set<Subscriber> subscribers = ConcurrentHashMap.newKeySet();

    public SseEmitter subscribe(AuthUser user) {
        SseEmitter emitter = new SseEmitter(Duration.ofMinutes(30).toMillis());
        Subscriber subscriber = new Subscriber(user, emitter);
        subscribers.add(subscriber);
        emitter.onCompletion(() -> subscribers.remove(subscriber));
        emitter.onTimeout(() -> subscribers.remove(subscriber));
        emitter.onError(ex -> subscribers.remove(subscriber));
        send(subscriber, SseEmitter.event().comment("connected"));
        return emitter;
    }

    public void broadcast(Notification notification) {
        subscribers.stream()
                .filter(subscriber -> notification.isFor(subscriber.user()))
                .forEach(subscriber -> send(subscriber, SseEmitter.event()
                        .name("notification")
                        .data(NotificationResponse.of(notification, false))));
    }

    /** Stops idle connections from being closed by proxies. */
    @Scheduled(fixedRate = 25_000)
    void heartbeat() {
        subscribers.forEach(subscriber -> send(subscriber, SseEmitter.event().comment("ping")));
    }

    private void send(Subscriber subscriber, SseEmitter.SseEventBuilder event) {
        try {
            subscriber.emitter().send(event);
        } catch (IOException | IllegalStateException ex) {
            subscribers.remove(subscriber);
        }
    }
}
