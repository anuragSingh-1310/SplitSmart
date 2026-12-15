package com.splitsmart.api.service;

import com.splitsmart.api.domain.ExpenseGroup;
import com.splitsmart.api.domain.GroupMember;
import com.splitsmart.api.domain.GroupRole;
import com.splitsmart.api.domain.User;
import com.splitsmart.api.dto.AddGroupMemberRequest;
import com.splitsmart.api.dto.CreateGroupRequest;
import com.splitsmart.api.dto.GroupMemberResponse;
import com.splitsmart.api.dto.GroupResponse;
import com.splitsmart.api.exception.BusinessRuleException;
import com.splitsmart.api.exception.DuplicateResourceException;
import com.splitsmart.api.exception.ResourceNotFoundException;
import com.splitsmart.api.repository.ExpenseGroupRepository;
import com.splitsmart.api.repository.GroupMemberRepository;
import com.splitsmart.api.repository.UserRepository;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GroupService {

    private final ExpenseGroupRepository groupRepository;
    private final GroupMemberRepository memberRepository;
    private final UserRepository userRepository;
    private final UserService userService;

    public GroupService(
            ExpenseGroupRepository groupRepository,
            GroupMemberRepository memberRepository,
            UserRepository userRepository,
            UserService userService
    ) {
        this.groupRepository = groupRepository;
        this.memberRepository = memberRepository;
        this.userRepository = userRepository;
        this.userService = userService;
    }

    @Transactional
    public GroupResponse createGroup(CreateGroupRequest request) {
        return createGroupForUser(request.createdById(), request);
    }

    @Transactional
    public GroupResponse createGroupForUser(UUID actorUserId, CreateGroupRequest request) {
        User creator = userService.getUserEntity(actorUserId);
        ExpenseGroup group = new ExpenseGroup(
                request.name().trim(),
                request.description() != null ? request.description().trim() : null,
                request.category(),
                creator
        );

        ExpenseGroup savedGroup = groupRepository.save(group);
        // Rule: Group creators automatically become owners.
        memberRepository.save(new GroupMember(savedGroup, creator, GroupRole.OWNER));

        return toGroupResponse(savedGroup);
    }

    @Transactional
    public GroupMemberResponse addMember(UUID groupId, AddGroupMemberRequest request) {
        ExpenseGroup group = getGroupEntity(groupId);
        User user;
        if (request.userId() != null) {
            user = userService.getUserEntity(request.userId());
        } else if (request.email() != null && !request.email().isBlank()) {
            String normalized = request.email().trim().toLowerCase(Locale.ROOT);
            user = userRepository.findByEmailIgnoreCase(normalized)
                    .orElseThrow(() -> new ResourceNotFoundException("No registered user found with email: " + normalized));
        } else {
            throw new BusinessRuleException("Either userId or email is required to add a member");
        }

        // Rule: A user cannot be added to a group twice.
        if (memberRepository.existsByGroupIdAndUserId(groupId, user.getId())) {
            throw new DuplicateResourceException("User is already a member of this group");
        }

        GroupRole role = request.role() != null ? request.role() : GroupRole.MEMBER;
        GroupMember saved = memberRepository.save(new GroupMember(group, user, role));
        return toMemberResponse(saved);
    }

    @Transactional
    public GroupMemberResponse addMemberAuthorized(UUID groupId, UUID actorUserId, AddGroupMemberRequest request) {
        requireAdminOrOwner(groupId, actorUserId);
        return addMember(groupId, request);
    }

    @Transactional
    public GroupMemberResponse updateMemberRoleAuthorized(
            UUID groupId,
            UUID actorUserId,
            UUID targetUserId,
            GroupRole newRole
    ) {
        GroupMember actorMembership = memberRepository.findByGroupIdAndUserId(groupId, actorUserId)
                .orElseThrow(() -> new AccessDeniedException("You do not have access to this group"));
        if (actorMembership.getRole() != GroupRole.OWNER && actorMembership.getRole() != GroupRole.ADMIN) {
            throw new AccessDeniedException("Group owner or administrator privileges required");
        }

        GroupMember targetMember = memberRepository.findByGroupIdAndUserId(groupId, targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Group member not found"));

        if (targetMember.getRole() == GroupRole.OWNER) {
            throw new AccessDeniedException("Group owner privileges cannot be modified");
        }
        if (newRole == GroupRole.OWNER) {
            throw new BusinessRuleException("Cannot assign OWNER role directly");
        }
        if (actorMembership.getRole() != GroupRole.OWNER && (targetMember.getRole() == GroupRole.ADMIN || newRole == GroupRole.ADMIN)) {
            throw new AccessDeniedException("Only the group owner can manage administrator roles");
        }

        targetMember.setRole(newRole);
        return toMemberResponse(memberRepository.save(targetMember));
    }

    @Transactional(readOnly = true)
    public GroupResponse getGroupById(UUID groupId) {
        ExpenseGroup group = groupRepository.findByIdWithCreator(groupId)
                .orElseThrow(() -> new ResourceNotFoundException("Group not found: " + groupId));
        return toGroupResponse(group);
    }

    @Transactional(readOnly = true)
    public GroupResponse getGroupByIdForMember(UUID groupId, UUID actorUserId) {
        requireMembershipForAccess(groupId, actorUserId);
        return getGroupById(groupId);
    }

    @Transactional(readOnly = true)
    public List<GroupResponse> getGroupsForUser(UUID userId) {
        userService.getUserEntity(userId);
        return groupRepository.findGroupsByUserId(userId).stream()
                .map(this::toGroupResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<GroupMemberResponse> getGroupMembers(UUID groupId) {
        getGroupEntity(groupId);
        return memberRepository.findByGroupIdWithUser(groupId).stream()
                .map(this::toMemberResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<GroupMemberResponse> getGroupMembersForMember(UUID groupId, UUID actorUserId) {
        requireMembershipForAccess(groupId, actorUserId);
        return getGroupMembers(groupId);
    }

    @Transactional(readOnly = true)
    public ExpenseGroup getGroupEntity(UUID groupId) {
        return groupRepository.findById(groupId)
                .orElseThrow(() -> new ResourceNotFoundException("Group not found: " + groupId));
    }

    @Transactional(readOnly = true)
    public void requireMembership(UUID groupId, UUID userId, String errorMessage) {
        if (!memberRepository.existsByGroupIdAndUserId(groupId, userId)) {
            throw new BusinessRuleException(errorMessage);
        }
    }

    @Transactional(readOnly = true)
    public void requireMembershipForAccess(UUID groupId, UUID userId) {
        if (!memberRepository.existsByGroupIdAndUserId(groupId, userId)) {
            throw new AccessDeniedException("You do not have access to this group");
        }
    }

    @Transactional(readOnly = true)
    public void requireAdminOrOwner(UUID groupId, UUID userId) {
        GroupMember membership = memberRepository.findByGroupIdAndUserId(groupId, userId)
                .orElseThrow(() -> new AccessDeniedException("You do not have access to this group"));
        if (membership.getRole() != GroupRole.OWNER && membership.getRole() != GroupRole.ADMIN) {
            throw new AccessDeniedException("Group owner or administrator privileges required");
        }
    }

    @Transactional(readOnly = true)
    public boolean isAdminOrOwner(UUID groupId, UUID userId) {
        return memberRepository.findByGroupIdAndUserId(groupId, userId)
                .map(gm -> gm.getRole() == GroupRole.OWNER || gm.getRole() == GroupRole.ADMIN)
                .orElse(false);
    }

    private GroupResponse toGroupResponse(ExpenseGroup group) {
        return new GroupResponse(
                group.getId(),
                group.getName(),
                group.getDescription(),
                group.getCategory(),
                group.getCreatedBy().getId(),
                group.getCreatedBy().getFullName(),
                group.getCreatedAt()
        );
    }

    private GroupMemberResponse toMemberResponse(GroupMember gm) {
        return new GroupMemberResponse(
                gm.getId(),
                gm.getGroup().getId(),
                gm.getUser().getId(),
                gm.getUser().getFullName(),
                gm.getUser().getEmail(),
                gm.getRole(),
                gm.getJoinedAt()
        );
    }
}
