package com.splitsmart.api.repository;

import com.splitsmart.api.domain.Expense;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ExpenseRepository extends JpaRepository<Expense, UUID> {

    @Query("""
            SELECT e
            FROM Expense e
            JOIN FETCH e.paidBy
            LEFT JOIN FETCH e.group
            WHERE e.group.id = :groupId
            ORDER BY e.expenseDate DESC, e.createdAt DESC
            """)
    List<Expense> findByGroupIdWithDetails(@Param("groupId") UUID groupId);

    @Query("""
            SELECT e
            FROM Expense e
            JOIN FETCH e.paidBy
            LEFT JOIN FETCH e.group
            WHERE e.paidBy.id = :userId
            ORDER BY e.expenseDate DESC, e.createdAt DESC
            """)
    List<Expense> findByPaidByIdWithDetails(@Param("userId") UUID userId);

    @Query("""
            SELECT DISTINCT e
            FROM Expense e
            JOIN FETCH e.paidBy
            LEFT JOIN FETCH e.group
            WHERE (e.group IS NULL AND e.paidBy.id = :userId)
               OR e.group.id IN (
                   SELECT gm.group.id FROM GroupMember gm WHERE gm.user.id = :userId
               )
            ORDER BY e.expenseDate DESC, e.createdAt DESC
            """)
    List<Expense> findVisibleExpensesForUser(@Param("userId") UUID userId);
}
