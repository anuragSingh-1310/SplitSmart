package com.splitsmart.api.repository;

import com.splitsmart.api.domain.GroupMember;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface GroupMemberRepository extends JpaRepository<GroupMember, UUID> {

    @Query("""
            SELECT gm
            FROM GroupMember gm
            JOIN FETCH gm.user
            WHERE gm.group.id = :groupId
            ORDER BY gm.joinedAt ASC
            """)
    List<GroupMember> findByGroupIdWithUser(@Param("groupId") UUID groupId);

    boolean existsByGroupIdAndUserId(UUID groupId, UUID userId);

    Optional<GroupMember> findByGroupIdAndUserId(UUID groupId, UUID userId);

    List<GroupMember> findByUserId(UUID userId);
}
