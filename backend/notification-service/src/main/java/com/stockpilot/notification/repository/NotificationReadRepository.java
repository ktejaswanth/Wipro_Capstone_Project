package com.stockpilot.notification.repository;

import com.stockpilot.notification.domain.NotificationRead;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Set;

public interface NotificationReadRepository extends JpaRepository<NotificationRead, Long> {

    boolean existsByNotificationIdAndUserId(Long notificationId, Long userId);

    @Query("select r.notificationId from NotificationRead r where r.userId = :userId")
    Set<Long> readIds(@Param("userId") Long userId);
}
