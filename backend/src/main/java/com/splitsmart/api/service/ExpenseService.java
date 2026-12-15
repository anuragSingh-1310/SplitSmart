package com.splitsmart.api.service;

import com.splitsmart.api.domain.Expense;
import com.splitsmart.api.domain.ExpenseGroup;
import com.splitsmart.api.domain.ExpenseSplit;
import com.splitsmart.api.domain.User;
import com.splitsmart.api.dto.CreateExpenseRequest;
import com.splitsmart.api.dto.ExpenseResponse;
import com.splitsmart.api.dto.ExpenseSplitRequest;
import com.splitsmart.api.dto.ExpenseSplitResponse;
import com.splitsmart.api.exception.BusinessRuleException;
import com.splitsmart.api.repository.ExpenseRepository;
import com.splitsmart.api.repository.ExpenseSplitRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ExpenseService {

    private final ExpenseRepository expenseRepository;
    private final ExpenseSplitRepository splitRepository;
    private final UserService userService;
    private final GroupService groupService;

    public ExpenseService(
            ExpenseRepository expenseRepository,
            ExpenseSplitRepository splitRepository,
            UserService userService,
            GroupService groupService
    ) {
        this.expenseRepository = expenseRepository;
        this.splitRepository = splitRepository;
        this.userService = userService;
        this.groupService = groupService;
    }

    @Transactional
    public ExpenseResponse createExpenseForActor(UUID actorUserId, CreateExpenseRequest request) {
        if (request.groupId() != null) {
            groupService.requireMembershipForAccess(request.groupId(), actorUserId);
        } else if (!request.paidById().equals(actorUserId)) {
            throw new AccessDeniedException("You cannot record personal expenses on behalf of another user");
        }
        return createExpense(request);
    }

    @Transactional
    public ExpenseResponse createExpense(CreateExpenseRequest request) {
        BigDecimal totalAmount = normalizeMoney(request.amount());
        if (totalAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessRuleException("Expense amount must be positive");
        }

        User paidBy = userService.getUserEntity(request.paidById());
        ExpenseGroup group = request.groupId() != null
                ? groupService.getGroupEntity(request.groupId())
                : null;

        if (group != null) {
            groupService.requireMembership(
                    group.getId(),
                    paidBy.getId(),
                    "Payer must belong to the expense group"
            );
        } else if (request.splits().size() != 1
                || !request.splits().getFirst().userId().equals(paidBy.getId())) {
            throw new BusinessRuleException("Personal expenses without a group can only involve the payer");
        }

        Set<UUID> seenParticipants = new HashSet<>();
        BigDecimal splitsSum = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        List<PreparedSplit> preparedSplits = new ArrayList<>();

        for (ExpenseSplitRequest splitReq : request.splits()) {
            if (!seenParticipants.add(splitReq.userId())) {
                throw new BusinessRuleException("Duplicate participant in expense splits: " + splitReq.userId());
            }

            BigDecimal owedAmount = normalizeMoney(splitReq.owedAmount());
            if (owedAmount.compareTo(BigDecimal.ZERO) < 0) {
                throw new BusinessRuleException("Split owed amount cannot be negative");
            }

            User participant = userService.getUserEntity(splitReq.userId());
            if (group != null) {
                groupService.requireMembership(
                        group.getId(),
                        participant.getId(),
                        "All split participants must belong to the expense group"
                );
            }

            splitsSum = splitsSum.add(owedAmount);
            preparedSplits.add(new PreparedSplit(participant, owedAmount));
        }

        if (splitsSum.compareTo(totalAmount) != 0) {
            throw new BusinessRuleException(
                    "Expense splits total (" + splitsSum + ") must equal expense amount (" + totalAmount + ")"
            );
        }

        if (request.splitType() == com.splitsmart.api.domain.SplitType.EQUAL && preparedSplits.size() > 1) {
            BigDecimal minShare = preparedSplits.stream()
                    .map(PreparedSplit::owedAmount)
                    .min(BigDecimal::compareTo)
                    .orElse(BigDecimal.ZERO);
            BigDecimal maxShare = preparedSplits.stream()
                    .map(PreparedSplit::owedAmount)
                    .max(BigDecimal::compareTo)
                    .orElse(BigDecimal.ZERO);
            if (maxShare.subtract(minShare).compareTo(new BigDecimal("0.01")) > 0) {
                throw new BusinessRuleException("Equal split shares cannot differ by more than 0.01");
            }
        }

        Expense expense = new Expense(
                group,
                paidBy,
                request.description().trim(),
                totalAmount,
                request.category(),
                request.splitType(),
                request.expenseDate()
        );
        Expense savedExpense = expenseRepository.save(expense);

        List<ExpenseSplit> savedSplits = new ArrayList<>();
        for (PreparedSplit ps : preparedSplits) {
            savedSplits.add(splitRepository.save(new ExpenseSplit(savedExpense, ps.user(), ps.owedAmount())));
        }

        return toResponse(savedExpense, savedSplits);
    }

    @Transactional(readOnly = true)
    public List<ExpenseResponse> getVisibleExpensesForUser(UUID userId) {
        userService.getUserEntity(userId);
        return expenseRepository.findVisibleExpensesForUser(userId).stream()
                .map(expense -> toResponse(expense, splitRepository.findByExpenseIdWithUser(expense.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ExpenseResponse> getGroupExpensesForMember(UUID groupId, UUID actorUserId) {
        groupService.requireMembershipForAccess(groupId, actorUserId);
        return getGroupExpenses(groupId);
    }

    @Transactional(readOnly = true)
    public List<ExpenseResponse> getGroupExpenses(UUID groupId) {
        groupService.getGroupEntity(groupId);
        return expenseRepository.findByGroupIdWithDetails(groupId).stream()
                .map(expense -> toResponse(expense, splitRepository.findByExpenseIdWithUser(expense.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ExpenseResponse> getExpensesPaidByUser(UUID userId) {
        userService.getUserEntity(userId);
        return expenseRepository.findByPaidByIdWithDetails(userId).stream()
                .map(expense -> toResponse(expense, splitRepository.findByExpenseIdWithUser(expense.getId())))
                .toList();
    }

    private BigDecimal normalizeMoney(BigDecimal value) {
        if (value == null) {
            throw new BusinessRuleException("Monetary amount is required");
        }
        return value.setScale(2, RoundingMode.HALF_UP);
    }

    private ExpenseResponse toResponse(Expense expense, List<ExpenseSplit> splits) {
        List<ExpenseSplitResponse> splitDtos = splits.stream()
                .map(s -> new ExpenseSplitResponse(
                        s.getId(),
                        s.getUser().getId(),
                        s.getUser().getFullName(),
                        s.getOwedAmount()
                ))
                .toList();

        return new ExpenseResponse(
                expense.getId(),
                expense.getDescription(),
                expense.getAmount(),
                expense.getCategory(),
                expense.getPaidBy().getId(),
                expense.getPaidBy().getFullName(),
                expense.getGroup() != null ? expense.getGroup().getId() : null,
                expense.getGroup() != null ? expense.getGroup().getName() : null,
                expense.getSplitType(),
                expense.getExpenseDate(),
                expense.getCreatedAt(),
                splitDtos
        );
    }

    private record PreparedSplit(User user, BigDecimal owedAmount) {
    }
}
