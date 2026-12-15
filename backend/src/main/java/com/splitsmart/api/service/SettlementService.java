package com.splitsmart.api.service;

import com.splitsmart.api.domain.Expense;
import com.splitsmart.api.domain.ExpenseGroup;
import com.splitsmart.api.domain.ExpenseSplit;
import com.splitsmart.api.domain.GroupMember;
import com.splitsmart.api.domain.Settlement;
import com.splitsmart.api.domain.SettlementStatus;
import com.splitsmart.api.domain.User;
import com.splitsmart.api.dto.CreateSettlementRequest;
import com.splitsmart.api.dto.GroupBalanceResponse;
import com.splitsmart.api.dto.SettlementResponse;
import com.splitsmart.api.dto.SuggestedTransferResponse;
import com.splitsmart.api.exception.BusinessRuleException;
import com.splitsmart.api.exception.ResourceNotFoundException;
import com.splitsmart.api.repository.ExpenseGroupRepository;
import com.splitsmart.api.repository.ExpenseRepository;
import com.splitsmart.api.repository.ExpenseSplitRepository;
import com.splitsmart.api.repository.GroupMemberRepository;
import com.splitsmart.api.repository.SettlementRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SettlementService {

    private static final BigDecimal ZERO = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
    private static final BigDecimal EPSILON = new BigDecimal("0.01");

    private final SettlementRepository settlementRepository;
    private final ExpenseRepository expenseRepository;
    private final ExpenseSplitRepository splitRepository;
    private final GroupMemberRepository memberRepository;
    private final ExpenseGroupRepository groupRepository;
    private final GroupService groupService;
    private final UserService userService;

    public SettlementService(
            SettlementRepository settlementRepository,
            ExpenseRepository expenseRepository,
            ExpenseSplitRepository splitRepository,
            GroupMemberRepository memberRepository,
            ExpenseGroupRepository groupRepository,
            GroupService groupService,
            UserService userService
    ) {
        this.settlementRepository = settlementRepository;
        this.expenseRepository = expenseRepository;
        this.splitRepository = splitRepository;
        this.memberRepository = memberRepository;
        this.groupRepository = groupRepository;
        this.groupService = groupService;
        this.userService = userService;
    }

    @Transactional
    public SettlementResponse createSettlementForActor(UUID actorUserId, CreateSettlementRequest request) {
        groupService.requireMembershipForAccess(request.groupId(), actorUserId);
        if (!actorUserId.equals(request.paidById()) && !actorUserId.equals(request.paidToId())) {
            throw new AccessDeniedException("You can only record settlements involving yourself");
        }
        return createSettlement(request);
    }

    @Transactional
    public SettlementResponse createSettlement(CreateSettlementRequest request) {
        BigDecimal amount = request.amount().setScale(2, RoundingMode.HALF_UP);
        if (amount.compareTo(ZERO) <= 0) {
            throw new BusinessRuleException("Settlement amount must be positive");
        }
        if (request.paidById().equals(request.paidToId())) {
            throw new BusinessRuleException("Settlement payer and recipient must be different users");
        }

        ExpenseGroup group = groupService.getGroupEntity(request.groupId());
        User paidBy = userService.getUserEntity(request.paidById());
        User paidTo = userService.getUserEntity(request.paidToId());

        groupService.requireMembership(group.getId(), paidBy.getId(), "Payer must belong to the group");
        groupService.requireMembership(group.getId(), paidTo.getId(), "Recipient must belong to the group");

        Map<UUID, BigDecimal> netBalances = computeNetBalancesMap(group.getId(), true);

        BigDecimal payerNet = netBalances.getOrDefault(paidBy.getId(), ZERO);
        BigDecimal recipientNet = netBalances.getOrDefault(paidTo.getId(), ZERO);

        if (payerNet.compareTo(ZERO) >= 0) {
            throw new BusinessRuleException("Payer does not have an outstanding debt in this group");
        }
        if (recipientNet.compareTo(ZERO) <= 0) {
            throw new BusinessRuleException("Recipient is not owed any balance in this group");
        }

        BigDecimal maxSettleable = payerNet.negate().min(recipientNet);
        if (amount.compareTo(maxSettleable) > 0) {
            throw new BusinessRuleException(
                    "Settlement amount (" + amount + ") exceeds outstanding settleable balance (" + maxSettleable + ")"
            );
        }

        SettlementStatus status = request.completeImmediately()
                ? SettlementStatus.COMPLETED
                : SettlementStatus.PENDING;
        Settlement saved = settlementRepository.save(new Settlement(group, paidBy, paidTo, amount, status));
        return toResponse(saved);
    }

    @Transactional
    public SettlementResponse completeSettlementForActor(UUID actorUserId, UUID settlementId) {
        Settlement settlement = settlementRepository.findById(settlementId)
                .orElseThrow(() -> new AccessDeniedException("You do not have access to this settlement"));
        UUID groupId = settlement.getGroup().getId();
        boolean isParty = settlement.getPaidBy().getId().equals(actorUserId)
                || settlement.getPaidTo().getId().equals(actorUserId);
        if (!isParty && !groupService.isAdminOrOwner(groupId, actorUserId)) {
            throw new AccessDeniedException("Only settlement participants or group admins can complete this settlement");
        }
        return completeSettlement(settlementId);
    }

    @Transactional
    public SettlementResponse completeSettlement(UUID settlementId) {
        Settlement settlement = settlementRepository.findById(settlementId)
                .orElseThrow(() -> new ResourceNotFoundException("Settlement not found: " + settlementId));

        if (settlement.getStatus() == SettlementStatus.COMPLETED) {
            throw new BusinessRuleException("Settlement has already been completed");
        }

        settlement.markCompleted();
        Settlement saved = settlementRepository.save(settlement);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<SettlementResponse> getGroupSettlementsForMember(UUID groupId, UUID actorUserId) {
        groupService.requireMembershipForAccess(groupId, actorUserId);
        return getGroupSettlements(groupId);
    }

    @Transactional(readOnly = true)
    public List<SettlementResponse> getGroupSettlements(UUID groupId) {
        groupService.getGroupEntity(groupId);
        return settlementRepository.findByGroupIdWithDetails(groupId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<SettlementResponse> getSettlementsForUser(UUID userId) {
        userService.getUserEntity(userId);
        return settlementRepository.findByUserInvolvedWithDetails(userId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<GroupBalanceResponse> getGroupBalancesForMember(UUID groupId, UUID actorUserId) {
        groupService.requireMembershipForAccess(groupId, actorUserId);
        return getGroupBalances(groupId);
    }

    @Transactional(readOnly = true)
    public List<GroupBalanceResponse> getGroupBalances(UUID groupId) {
        groupService.getGroupEntity(groupId);
        List<GroupMember> members = memberRepository.findByGroupIdWithUser(groupId);
        Map<UUID, BigDecimal> balances = computeNetBalancesMap(groupId, false);

        return members.stream()
                .map(gm -> new GroupBalanceResponse(
                        gm.getUser().getId(),
                        gm.getUser().getFullName(),
                        balances.getOrDefault(gm.getUser().getId(), ZERO).setScale(2, RoundingMode.HALF_UP)
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<SuggestedTransferResponse> getSuggestedTransfersForUser(UUID userId) {
        List<ExpenseGroup> groups = groupRepository.findGroupsByUserId(userId);
        List<SuggestedTransferResponse> transfers = new ArrayList<>();
        for (ExpenseGroup group : groups) {
            transfers.addAll(computeSuggestedTransfersForGroup(group));
        }
        return transfers;
    }

    @Transactional(readOnly = true)
    public List<SuggestedTransferResponse> getSuggestedTransfersForGroup(UUID groupId, UUID actorUserId) {
        groupService.requireMembershipForAccess(groupId, actorUserId);
        ExpenseGroup group = groupService.getGroupEntity(groupId);
        return computeSuggestedTransfersForGroup(group);
    }

    public Map<UUID, BigDecimal> computeNetBalancesMap(UUID groupId, boolean includePending) {
        Map<UUID, BigDecimal> net = new HashMap<>();

        List<Expense> expenses = expenseRepository.findByGroupIdWithDetails(groupId);
        for (Expense expense : expenses) {
            net.merge(expense.getPaidBy().getId(), expense.getAmount(), BigDecimal::add);
        }

        List<ExpenseSplit> splits = splitRepository.findByGroupIdWithUserAndExpense(groupId);
        for (ExpenseSplit split : splits) {
            net.merge(split.getUser().getId(), split.getOwedAmount().negate(), BigDecimal::add);
        }

        List<Settlement> completed = settlementRepository.findByGroupIdAndStatus(groupId, SettlementStatus.COMPLETED);
        for (Settlement settlement : completed) {
            net.merge(settlement.getPaidBy().getId(), settlement.getAmount(), BigDecimal::add);
            net.merge(settlement.getPaidTo().getId(), settlement.getAmount().negate(), BigDecimal::add);
        }

        if (includePending) {
            List<Settlement> pending = settlementRepository.findByGroupIdAndStatus(groupId, SettlementStatus.PENDING);
            for (Settlement settlement : pending) {
                net.merge(settlement.getPaidBy().getId(), settlement.getAmount(), BigDecimal::add);
                net.merge(settlement.getPaidTo().getId(), settlement.getAmount().negate(), BigDecimal::add);
            }
        }

        return net;
    }

    private List<SuggestedTransferResponse> computeSuggestedTransfersForGroup(ExpenseGroup group) {
        List<GroupMember> members = memberRepository.findByGroupIdWithUser(group.getId());
        Map<UUID, User> memberUsers = new HashMap<>();
        for (GroupMember gm : members) {
            memberUsers.put(gm.getUser().getId(), gm.getUser());
        }

        Map<UUID, BigDecimal> net = computeNetBalancesMap(group.getId(), true);
        List<BalanceParty> debtors = new ArrayList<>();
        List<BalanceParty> creditors = new ArrayList<>();

        for (Map.Entry<UUID, BigDecimal> entry : net.entrySet()) {
            BigDecimal bal = entry.getValue().setScale(2, RoundingMode.HALF_UP);
            User user = memberUsers.get(entry.getKey());
            if (user == null) continue;
            if (bal.compareTo(EPSILON.negate()) < 0) {
                debtors.add(new BalanceParty(user, bal.abs()));
            } else if (bal.compareTo(EPSILON) > 0) {
                creditors.add(new BalanceParty(user, bal));
            }
        }

        debtors.sort(Comparator.comparing(BalanceParty::amount).reversed());
        creditors.sort(Comparator.comparing(BalanceParty::amount).reversed());

        List<SuggestedTransferResponse> result = new ArrayList<>();
        int i = 0;
        int j = 0;
        while (i < debtors.size() && j < creditors.size()) {
            BalanceParty debtor = debtors.get(i);
            BalanceParty creditor = creditors.get(j);
            BigDecimal transfer = debtor.amount.min(creditor.amount).setScale(2, RoundingMode.HALF_UP);

            if (transfer.compareTo(EPSILON) >= 0) {
                result.add(new SuggestedTransferResponse(
                        group.getId(),
                        group.getName(),
                        debtor.user.getId(),
                        debtor.user.getFullName(),
                        creditor.user.getId(),
                        creditor.user.getFullName(),
                        transfer
                ));
            }

            debtor.amount = debtor.amount.subtract(transfer);
            creditor.amount = creditor.amount.subtract(transfer);

            if (debtor.amount.compareTo(EPSILON) < 0) i++;
            if (creditor.amount.compareTo(EPSILON) < 0) j++;
        }
        return result;
    }

    private SettlementResponse toResponse(Settlement s) {
        return new SettlementResponse(
                s.getId(),
                s.getGroup().getId(),
                s.getGroup().getName(),
                s.getPaidBy().getId(),
                s.getPaidBy().getFullName(),
                s.getPaidTo().getId(),
                s.getPaidTo().getFullName(),
                s.getAmount(),
                s.getStatus(),
                s.getSettledAt(),
                s.getCreatedAt()
        );
    }

    private static final class BalanceParty {
        private final User user;
        private BigDecimal amount;

        private BalanceParty(User user, BigDecimal amount) {
            this.user = user;
            this.amount = amount;
        }

        private BigDecimal amount() {
            return amount;
        }
    }
}
