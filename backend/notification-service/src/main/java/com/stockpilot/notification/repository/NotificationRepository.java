package com.stockpilot.notification.repository;

import com.stockpilot.notification.domain.Notification;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    boolean existsByEventId(String eventId);

    @Query("""
            select n from Notification n
            where n.recipientId = :userId
               or (n.recipientId is null and n.audience like concat('%', :role, '%'))
            order by n.createdAt desc, n.id desc
            """)
    List<Notification> findVisible(@Param("userId") Long userId, @Param("role") String role, Pageable pageable);
}
