package com.splitsmart.api.repository;

import com.splitsmart.api.domain.ExpenseSplit;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ExpenseSplitRepository extends JpaRepository<ExpenseSplit, UUID> {

    @Query("""
            SELECT es
            FROM ExpenseSplit es
            JOIN FETCH es.user
            WHERE es.expense.id = :expenseId
            """)
    List<ExpenseSplit> findByExpenseIdWithUser(@Param("expenseId") UUID expenseId);

    @Query("""
            SELECT es
            FROM ExpenseSplit es
            JOIN FETCH es.user
            JOIN FETCH es.expense
            WHERE es.expense.group.id = :groupId
            """)
    List<ExpenseSplit> findByGroupIdWithUserAndExpense(@Param("groupId") UUID groupId);
}
