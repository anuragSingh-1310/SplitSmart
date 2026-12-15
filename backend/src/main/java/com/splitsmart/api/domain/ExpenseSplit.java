package com.splitsmart.api.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.math.BigDecimal;
import java.util.UUID;

/**
 * Participant share owed for a specific expense.
 */
@Entity
@Table(
        name = "expense_splits",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_expense_splits_expense_user",
                columnNames = {"expense_id", "user_id"}
        ),
        indexes = {
                @Index(name = "idx_expense_splits_expense", columnList = "expense_id"),
                @Index(name = "idx_expense_splits_user", columnList = "user_id")
        }
)
public class ExpenseSplit {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "expense_id", nullable = false)
    private Expense expense;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "owed_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal owedAmount;

    protected ExpenseSplit() {
    }

    public ExpenseSplit(Expense expense, User user, BigDecimal owedAmount) {
        this.expense = expense;
        this.user = user;
        this.owedAmount = owedAmount;
    }

    public UUID getId() {
        return id;
    }

    public Expense getExpense() {
        return expense;
    }

    public User getUser() {
        return user;
    }

    public BigDecimal getOwedAmount() {
        return owedAmount;
    }
}
