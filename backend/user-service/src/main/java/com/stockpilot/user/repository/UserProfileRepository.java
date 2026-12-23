package com.stockpilot.user.repository;

import com.stockpilot.user.domain.UserProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface UserProfileRepository extends JpaRepository<UserProfile, Long> {

    @Query("""
            select p from UserProfile p
            where :search = ''
               or lower(p.fullName) like lower(concat('%', :search, '%'))
               or lower(p.email) like lower(concat('%', :search, '%'))
               or lower(coalesce(p.department, '')) like lower(concat('%', :search, '%'))
            order by p.fullName
            """)
    List<UserProfile> search(@Param("search") String search);
}
