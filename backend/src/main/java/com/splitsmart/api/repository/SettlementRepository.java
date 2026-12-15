package com.splitsmart.api.repository;

import com.splitsmart.api.domain.Settlement;
import com.splitsmart.api.domain.SettlementStatus;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SettlementRepository extends JpaRepository<Settlement, UUID> {

    @Query("""
            SELECT s
            FROM Settlement s
            JOIN FETCH s.group
            JOIN FETCH s.paidBy
            JOIN FETCH s.paidTo
            WHERE s.group.id = :groupId
            ORDER BY s.createdAt DESC
            """)
    List<Settlement> findByGroupIdWithDetails(@Param("groupId") UUID groupId);

    @Query("""
            SELECT s
            FROM Settlement s
            JOIN FETCH s.group
            JOIN FETCH s.paidBy
            JOIN FETCH s.paidTo
            WHERE s.paidBy.id = :userId OR s.paidTo.id = :userId
            ORDER BY s.createdAt DESC
            """)
    List<Settlement> findByUserInvolvedWithDetails(@Param("userId") UUID userId);

    List<Settlement> findByGroupIdAndStatus(UUID groupId, SettlementStatus status);
}
