package com.splitsmart.api.repository;

import com.splitsmart.api.domain.ExpenseGroup;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ExpenseGroupRepository extends JpaRepository<ExpenseGroup, UUID> {

    @Query("""
            SELECT DISTINCT gm.group
            FROM GroupMember gm
            JOIN FETCH gm.group.createdBy
            WHERE gm.user.id = :userId
            ORDER BY gm.group.createdAt DESC
            """)
    List<ExpenseGroup> findGroupsByUserId(@Param("userId") UUID userId);

    @Query("""
            SELECT g
            FROM ExpenseGroup g
            JOIN FETCH g.createdBy
            WHERE g.id = :groupId
            """)
    Optional<ExpenseGroup> findByIdWithCreator(@Param("groupId") UUID groupId);
}
