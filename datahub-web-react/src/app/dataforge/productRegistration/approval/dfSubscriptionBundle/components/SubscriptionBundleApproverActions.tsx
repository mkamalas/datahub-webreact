import { MoreOutlined } from '@ant-design/icons';
import { useApolloClient } from '@apollo/client';
import { SelectedChildren } from '@src/app/dataforge/components/SelectedChildren';
import { ProductApprovalActionModal } from '@src/app/dataforge/pages/ProductApprovalActionModal';
import EntityContext, { useEntityData } from '@src/app/entity/shared/EntityContext';
import { ApproveModal, NewStyledButton } from '@src/app/shared/styleUtils';
import { useGetAuthenticatedUser } from '@src/app/useGetAuthenticatedUser';
import { useGetAllChildUsersAndGroupsQuery } from '@src/graphql/dataproduct.generated';
import { GetApprovalProgressDocument } from '@src/graphql/getApprovalProgress.generated';
import { useGetMultipleApproverGroupsQuery } from '@src/graphql/getMultipleApproverGroups.generated';
import {
    useApplyDecisionMutation,
    useChangeRequestUpdateMutation,
    useRevokeApproversMutation,
} from '@src/graphql/mutations.generated';
import { GetSearchResultsDocument } from '@src/graphql/search.generated';
import {
    ApproverDecision,
    DfSubscriptionBundle,
    EntityType,
    FilterOperator,
    Task,
    TaskGroupType,
    TaskStatus,
} from '@src/types.generated';
import { Button, Dropdown, MenuProps, message, Spin } from 'antd';
import { useContext, useEffect, useState } from 'react';
import requestChange from '../../../../../../images/requestAChange.svg';
import { findTaskGroup } from '../../../../shared';

const getCommonMenuItemStyling = (): React.CSSProperties => ({
    display: 'flex',
    fontSize: '16px',
    alignItems: 'center',
    fontFamily: 'Enterprise Sans VF',
    padding: '8px 16px',
});

type TaskGroupAndRoles = {
    task: string;
    roleDetail: string;
    parentTaskGroup: string;
    relatedEntityUrn: string;
};

const SubscriptionBundleApproverActions = ({ record, properties }: { record?: any, properties?: any }) => {
    const { urn, entityData } = useEntityData();
    const client = useApolloClient();

    const user = useGetAuthenticatedUser();
    const userUrn = user?.corpUser?.urn;

    // This is the task group urn of the subscription on which the action is being performed
    const taskGroupUrn = record?.taskGroupUrn || '';

    const bundleTaskGroupUrn = record?.bundleTaskGroupUrn;

    const subscriptionUrn = record?.parentUrn || '';

    // This is the subscription on which the action is being performed
    const matchingSubscription = (entityData as DfSubscriptionBundle)?.info?.associatedSubscriptions?.find(
        (subscription) => {
            return subscription?.approvals?.taskGroups?.some((taskGroup) => taskGroup?.urn === taskGroupUrn);
        },
    );

    const getRootTaskGroupStatus = () => {
        const taskGroup = findTaskGroup((entityData as DfSubscriptionBundle)?.taskGroups, bundleTaskGroupUrn);
        return taskGroup?.info?.decision;
    };
    const rootTaskGroupStatus = getRootTaskGroupStatus();

    const [changeRequestUpdate] = useChangeRequestUpdateMutation();

    const { routeToTab } = useContext(EntityContext);

    // const firstSubscription = (entityData as DfSubscriptionBundle)?.info?.associatedSubscriptions?.[0];

    const currentTaskGroup = matchingSubscription?.approvals?.taskGroups?.find((tg) => tg?.urn === taskGroupUrn);

    // filtering approver groups (here taskDetail) for the logged in user
    const ownerFilter = (taskDetailValue: string, latestRootTG: string, loggedInUser: string) => {
        return {
            and: [
                {
                    field: 'parentUrn',
                    values: [subscriptionUrn],
                },
                {
                    field: 'rootTaskGroupUrn',
                    values: [latestRootTG]
                },
                {
                    field: 'taskStatus',
                    values: ['PENDING'],
                },
                {
                    field: 'owners',
                    values: [loggedInUser],
                },
                {
                    field: 'taskDetails',
                    values: [taskDetailValue.toString()],
                    condition: FilterOperator.Contain,
                },
            ],
        };
    };

    const { refetch: refetchGroups } = useGetMultipleApproverGroupsQuery({
        variables: {
            input: {
                type: EntityType.Task,
                query: '*',
                start: 0,
                count: 1000,
            },
        },
        skip: true,
    });
    const [taskGroupAndRolesMapper, setTaskGroupAndRolesMapper] = useState({});
    useEffect(() => {
        if (userUrn && taskGroupUrn) {
            refetchGroups({
                input: {
                    type: EntityType.Task,
                    query: '*',
                    orFilters: [
                        ownerFilter('Package', bundleTaskGroupUrn, userUrn || ''),
                        ownerFilter('Tier 1', bundleTaskGroupUrn, userUrn || ''),
                    ],
                    start: 0,
                    count: 1000,
                },
            }).then((response) => {
                const allRoles = response?.data?.search?.searchResults;
                // Array containing all tasks
                const localArray: TaskGroupAndRoles[] = [];
                allRoles?.forEach((it) => {
                    const curRole = {
                        task: it?.entity?.urn,
                        roleDetail: (it?.entity as Task)?.info?.details,
                        parentTaskGroup: (it?.entity as Task)?.info?.parentTaskGroup?.urn,
                        relatedEntityUrn: (it?.entity as Task)?.info?.parentTaskGroup?.info?.relatedEntity?.urn,
                    };
                    localArray.push(curRole as TaskGroupAndRoles);
                });

                // Grouping array items by tier, and package
                const groupedByRoleDetails = localArray.reduce((result, currentItem: TaskGroupAndRoles) => {
                    const { roleDetail } = currentItem;
                    let groupKey: string;

                    if (roleDetail.includes('Package')) {
                        groupKey = 'Package Owners';
                    } else if (roleDetail.includes('Tier')) {
                        groupKey = 'Tier 1 Governance';
                    } else {
                        groupKey = 'Other Groups';
                    }

                    if (!result[groupKey]) {
                        result[groupKey] = [];
                    }
                    result[groupKey].push(currentItem);
                    return result;
                }, {});
                setTaskGroupAndRolesMapper(groupedByRoleDetails);
            });
        }
    }, [userUrn, bundleTaskGroupUrn]);

    const checkChangeRequest = async () => {
        const { data } = await client.query({
            query: GetSearchResultsDocument,
            variables: {
                input: {
                    type: EntityType.Task,
                    query: '',
                    orFilters: [
                        {
                            and: [
                                {
                                    field: 'parentUrn',
                                    values: [urn || ''],
                                },
                                {
                                    field: 'type',
                                    values: ['INFORMATION_REQUEST'],
                                },
                                {
                                    field: 'requestors',
                                    values: [userUrn],
                                },
                                {
                                    field: 'taskStatus',
                                    values: ['PENDING'],
                                },
                                {
                                    field: 'rootTaskGroupUrn',
                                    values: [bundleTaskGroupUrn || ''],
                                },
                            ],
                        },
                    ],
                    start: 0,
                    count: 100,
                },
            },
        });
        return data;
    };

    const { data: allChildAndUsersResultForRemove, loading: userAndGroupLoadingForRemove } =
        useGetAllChildUsersAndGroupsQuery({
            variables: {
                input: {
                    delegate: false,
                    userUrn: userUrn || '',
                    rootTaskGroupUrn: bundleTaskGroupUrn || '',
                    parentUrn: subscriptionUrn || ''
                },
            },
            skip: !userUrn || !taskGroupUrn || !bundleTaskGroupUrn,
        });

    const { data: allChildAndUsersResultForRevoke, loading: userAndGroupLoadingForRevoke } =
        useGetAllChildUsersAndGroupsQuery({
            variables: {
                input: {
                    delegate: true,
                    userUrn: userUrn || '',
                    rootTaskGroupUrn: bundleTaskGroupUrn || '',
                    parentUrn: subscriptionUrn || ''
                },
            },
            skip: !userUrn || !taskGroupUrn || !bundleTaskGroupUrn,
        });

    function GetModifiedApproverRole(): string {
        return Array.from(
            new Set(
                matchingSubscription?.approvalProperties?.ApproverRole?.split(', ').map((role) => {
                    if (role.startsWith('Tier 1 Additional')) {
                        return 'Tier 1 Additional';
                    }
                    if (role.startsWith('Tier 1 Delegated')) {
                        return 'Tier 1 Delegated';
                    }
                    if (role.startsWith('Package Additional')) {
                        return 'Package Additional';
                    }
                    return role;
                }),
            ),
        ).join(', ');
    }

    function GetApproverRole(): string {
        return !matchingSubscription?.approvalProperties?.ApproverRole ||
            matchingSubscription?.approvalProperties?.ApproverRole === 'Data Admin' ||
            matchingSubscription?.approvalProperties?.ApproverRole === 'Product Owner'
            ? ''
            : GetModifiedApproverRole();
    }

    function GetDataAdminCase(): boolean {
        return (
            matchingSubscription?.approvalProperties?.ApproverRole?.includes('Data Admin') && !matchingSubscription?.approvalProperties?.ApproverRole?.includes(',')
        );
    }

    useEffect(() => {
        const newRemoveRecords = [] as string[];
        allChildAndUsersResultForRemove?.getAllChildUsersAndGroups?.childDetails?.forEach((record) => {
            if (record != null) {
                const currentRec = JSON.stringify({
                    subject: record?.subject,
                    relatedUrn: record?.relatedUrn,
                    relatedUrnDisplayName: record?.relatedUrnDisplayName,
                    taskGroupUrn: record?.taskGroupUrn,
                });
                if (!newRemoveRecords.includes(currentRec)) {
                    newRemoveRecords.push(currentRec);
                }
            }
        });
        setRemoveRecords(newRemoveRecords);

        const newRevokeRecords = [] as string[];
        allChildAndUsersResultForRevoke?.getAllChildUsersAndGroups?.childDetails?.forEach((record) => {
            if (record != null) {
                const currentRec = JSON.stringify({
                    subject: record?.subject,
                    relatedUrn: record?.relatedUrn,
                    relatedUrnDisplayName: record?.relatedUrnDisplayName,
                    taskGroupUrn: record?.taskGroupUrn,
                });
                if (!newRevokeRecords.includes(currentRec)) {
                    newRevokeRecords.push(currentRec);
                }
            }
        });
        setRevokeRecords(newRevokeRecords);
    }, [allChildAndUsersResultForRemove, allChildAndUsersResultForRevoke]);

    const disableDelegation = (approvalProperties) => {
        const rolesToCheck = approvalProperties?.ApproverRole?.split(',')
            .map((role) => role.trim())
            .filter((role) => role !== 'Product Owner');
        const disableDelegation = rolesToCheck?.every((roleFromInput) => {
            const subjectArray = Array.from(approvalDetailsRoleMap.keys());
            const matchingRole = subjectArray.find((key) => key?.includes(roleFromInput)) || '';
            return (
                approvalDetailsRoleMap.get(matchingRole)?.[0]?.approvedCount > 0 &&
                approvalDetailsRoleMap.get(matchingRole)?.[0]?.conditionType === 'AND'
            );
        });
        return disableDelegation;
    };

    function HideButton(buttonId): boolean | undefined {
        const revokeCancelCase =
            matchingSubscription?.dfSubscriptionMVP?.status === 'REVOKED' ||
            matchingSubscription?.dfSubscriptionMVP?.status === 'CANCELLED';
        let immutableSubscriptionCase = false;

        const taskGroup = matchingSubscription?.approvals?.taskGroups?.find((tg) => tg?.urn === taskGroupUrn);
        immutableSubscriptionCase = taskGroup?.info?.decision === 'DENIED' 
                                    || taskGroup?.info?.decision === 'APPROVED' 
                                    || taskGroup?.info?.decision === 'CANCELLED';

        const nonApproverCase = !matchingSubscription?.approvalProperties?.ApproverRole;
        const dataAdminCase = GetDataAdminCase();

        const commonHideCase = immutableSubscriptionCase
                                || nonApproverCase || dataAdminCase || revokeCancelCase;

        const hasTierRole = matchingSubscription?.approvalProperties?.ApproverRole?.includes('Tier');

        switch (buttonId) {
            case 'request-button': {
                return (
                    commonHideCase ||
                    matchingSubscription?.approvalProperties?.ApprovalStatus === 'APPROVED' ||
                    matchingSubscription?.approvalProperties?.ApprovalStatus === 'DENIED'
                );
            }
            case 'approve-button': {
                return (
                    commonHideCase ||
                    matchingSubscription?.approvalProperties?.ApprovalStatus === 'APPROVED' ||
                    matchingSubscription?.approvalProperties?.ApprovalStatus === 'PARENT_APPROVED' ||
                    matchingSubscription?.approvalProperties?.ApprovalStatus === 'DELEGATED'
                );
            }
            case 'revoke-button': {
                return (
                    nonApproverCase || dataAdminCase || revokeCancelCase ||
                    rootTaskGroupStatus !== 'PENDING_APPROVAL' ||
                    matchingSubscription?.approvalProperties?.ApprovalStatus !== 'APPROVED'
                );
            }
            case 'deny-button': {
                return (
                    commonHideCase ||
                    matchingSubscription?.approvalProperties?.ApprovalStatus === 'APPROVED' ||
                    matchingSubscription?.approvalProperties?.ApprovalStatus === 'PARENT_APPROVED' ||
                    matchingSubscription?.approvalProperties?.ApprovalStatus === 'DELEGATED'
                );
            }
            case 'delegate-button': {
                const siblingApprovalReceived = disableDelegation(matchingSubscription?.approvalProperties);
                return (
                    commonHideCase ||
                    !hasTierRole ||
                    Object.keys(taskGroupAndRolesMapper).length === 0 ||
                    siblingApprovalReceived
                );
            }
            case 'adhoc-approvers-button': {
                return commonHideCase || !hasTierRole || Object.keys(taskGroupAndRolesMapper).length === 0;
            }
            case 'revoke-delegate-button': {
                return commonHideCase || !(revokeRecords?.length !== 0 && !userAndGroupLoadingForRevoke);
            }
            case 'remove-button': {
                return commonHideCase || !(removeRecords?.length !== 0 && !userAndGroupLoadingForRemove);
            }
            case 'orange-banner': {
                return nonApproverCase || dataAdminCase;
            }
            case 'dropdown': {
                return (
                    HideButton('request-button') &&
                    HideButton('delegate-button') &&
                    HideButton('adhoc-approvers-button') &&
                    HideButton('revoke-delegate-button') &&
                    HideButton('remove-button') &&
                    HideButton('revoke-button')
                );
            }
            default:
                break;
        }
    }

    useEffect(() => {
        setApplyDecisionInProgress(properties?.applyDecisionInProgress);
    }, [properties?.applyDecisionInProgress]);

    const [showNewChangeRequest, setShowNewChangeRequest] = useState(false);
    const [applyDecisionInProgress, setApplyDecisionInProgress] = useState(properties?.applyDecisionInProgress);
    const [successVisible, setSuccessVisible] = useState(false);
    const [saving, setSaving] = useState(false);
    const [okDecision, setOnOkDecision] = useState({} as ApproverDecision);
    const [approvalProperties, setApprovalProperties] = useState({} as any);
    const [applyDecisionMutation] = useApplyDecisionMutation();
    const [changeRequestData, setChangeRequestData] = useState({} as any);
    const [revokeApprovers] = useRevokeApproversMutation();
    const [revokeModalVisible, setRevokeModalVisible] = useState(false);
    const [revokeRemoveList, setRevokeRemoveList] = useState([] as any);
    const [revokeRemoveReason, setRevokeRemoveReason] = useState('');
    const [removeRecords, setRemoveRecords] = useState([] as string[]);
    const [revokeRecords, setRevokeRecords] = useState([] as string[]);
    const [approvalDetailsRoleMap, setApprovalDetailsRoleMap] = useState(new Map() as Map<string, any>);
    const [allChildrenResult, setAllChildrenResult] = useState([] as string[]);

    function onButtonClick(visibility, decision, data) {
        setSuccessVisible(visibility);
        setOnOkDecision(decision);
        setChangeRequestData(data);
    }

    const actionsMenuItems: MenuProps['items'] = [
        {
            key: 'submit-information-request',
            onClick: () => {
                // route to changeRequest tab in entityTabs
                routeToTab({ tabName: 'changeRequests', method: 'replace' });
                setShowNewChangeRequest(true);
            },
            style: getCommonMenuItemStyling(),
            disabled: applyDecisionInProgress,
            icon: (
                <img
                    src={requestChange}
                    alt="caretUp"
                    style={{ display: 'inline-block', height: '18px', width: '18px', marginRight: '8px' }}
                />
            ),
            label: <>Submit information request</>,
            visible: !HideButton('request-button'),
        },
        {
            key: 'delegate-approval',
            onClick: () => onButtonClick(true, ApproverDecision.Delegated, null),
            disabled: applyDecisionInProgress,
            label: <>Delegate approval</>,
            style: getCommonMenuItemStyling(),
            visible: !HideButton('delegate-button'),
        },
        {
            key: 'revoke-approval-delegation',
            onClick: () => onButtonClick(true, ApproverDecision.RevokeDelegated, null),
            disabled: applyDecisionInProgress,
            label: <>Revoke approval delegation</>,
            style: getCommonMenuItemStyling(),
            visible: !HideButton('revoke-delegate-button'),
        },
        {
            key: 'add-additional-adhoc-approvers',
            onClick: () => onButtonClick(true, ApproverDecision.AddAdhocApprovers, null),
            disabled: applyDecisionInProgress,
            label: <>Add additional approver</>,
            style: getCommonMenuItemStyling(),
            visible: !HideButton('adhoc-approvers-button'),
        },
        {
            key: 'remove-additional-adhoc-approvers',
            onClick: () => onButtonClick(true, ApproverDecision.RemoveAdhocApprovers, null),
            disabled: applyDecisionInProgress,
            label: <>Remove additional approvers</>,
            style: getCommonMenuItemStyling(),
            visible: !HideButton('remove-button'),
        },
        {
            key: 'revoke-approval',
            onClick: () => onButtonClick(true, ApproverDecision.Revoked, null),
            disabled: applyDecisionInProgress,
            label: <>Revoke approval</>,
            style: getCommonMenuItemStyling(),
            visible: !HideButton('revoke-button'),
        },
    ].filter((item) => item.visible);

    const approvalProgressCall = async (resourceTaskGroup, record) => {
        const { data } = await client.query({
            query: GetApprovalProgressDocument,
            variables: {
                rootTaskGroupUrn: resourceTaskGroup || '',
                parentTaskGroupUrn: record || '',
                parentUrn: subscriptionUrn || '',
            },
        });
        return data;
    };

    function recurssion(child, allChildList) {
        if (child.length === 0) {
            // base condition
            return undefined;
        }

        child?.forEach((recApp) => {
            if (!allChildList.includes(recApp?.approverGroup?.entity?.urn)) {
                allChildList.push(recApp?.approverGroup?.entity?.urn);
            }

            return recurssion(recApp?.children, allChildList); // function calling itself with new input value.
        });
    }

    const continueSearch = async (resourceTaskGroup: string, revokeRemoveUsers: string[], reason) => {
        let processedList = [] as any;
        const revokeRemoveUsersList: string[] = [];
        if (resourceTaskGroup.length > 0) {
            for (const item of revokeRemoveUsers) {
                const data = await approvalProgressCall(resourceTaskGroup, JSON.parse(item)?.taskGroupUrn);
                processedList = await processApprovalProgressRecord(data, processedList);
                revokeRemoveUsersList.push(JSON.parse(item)?.relatedUrn);
            }
            // Filter out processedList to contain those urns which are not
            // selected by user and would be affected by removing/revoking
            processedList = processedList.filter((urn) => !revokeRemoveUsersList.includes(urn));
            setAllChildrenResult(processedList);
            setRevokeRemoveList(revokeRemoveUsers);
            setRevokeRemoveReason(reason);
            setSuccessVisible(false);
            setRevokeModalVisible(true);
        }
    };

    const processApprovalProgressRecord = async (data, childList) => {
        data?.getApprovalProgress?.forEach((app) => {
            if (app?.approverGroup?.entity?.urn && !childList.includes(app?.approverGroup?.entity?.urn)) {
                childList.push(app?.approverGroup?.entity?.urn);
            }

            recurssion(app?.children, childList);
        });
        return childList;
    };

    const changeRequest = async () => {
        for (let i = 0; i < changeRequestData?.search?.searchResults.length; i++) {
            const reqUrn = changeRequestData?.search?.searchResults[i]?.entity?.urn || '';

            await changeRequestUpdate({
                variables: {
                    urn: reqUrn,
                    associatedUrn: urn || '',
                    requestStatus: TaskStatus.Completed,
                    commentText: 'Automatically Closing due to Subscription Approval request',
                    actorRole: matchingSubscription?.approvalProperties?.ApproverRole || '',
                },
            }).catch((e) => {
                message.destroy();
                message.error({
                    content: `Failed to update subscription approval: \n ${e.message || ''}`,
                    duration: 3,
                });
            });
        }
    };

    // For approving and denying subscriptions
    const applyDecision = async (decision, comment?) => {
        await applyDecisionMutation({
            variables: {
                input: {
                    entityUrn: subscriptionUrn,
                    decision: decision === ApproverDecision.Pending ? ApproverDecision.Approved : decision,
                    comment: comment || '',
                    rootTaskGroupUrn: bundleTaskGroupUrn || '',
                },
            },
        })
            .catch((e) => {
                message.destroy();
                message.error({
                    content: `Failed to update subscription approval: \n ${e.message || ''}`,
                    duration: 3,
                });
            })
            .then((response) => {
                setSaving(false);
                message
                    .success({
                        content: `Successfully Updated!`,
                        duration: 3,
                    })
                    .then(() => {
                        history.go(0);
                    });
            });
    };

    const onChangeRequest = async (decision: any, reason: any) => {
        setSuccessVisible(false);
        if (decision === ApproverDecision.Pending) {
            await changeRequest().then(() => applyDecision(decision, reason));
        } else {
            await applyDecision(decision, reason);
        }
    };
    function backButtonClick() {
        setRevokeModalVisible(false);
        setSuccessVisible(true);
    }

    const revokeApproversCall = async (
        entityUrn: string,
        rootTaskGroupUrn: string,
        isDelegate: boolean,
        approverList: string[],
        comment: string,
    ) => {
        revokeApprovers({
            variables: {
                input: {
                    entityUrn,
                    rootTaskGroupUrn,
                    isDelegate,
                    approverList,
                    comment,
                },
            },
        })
            .then(() => {
                message
                    .success({
                        content: isDelegate ? `Successfully Revoked!` : `Successfully Removed!`,
                        duration: 3,
                    })
                    .then(() => history.go(0));
            })
            .catch((e) => {
                message.destroy();
                message.error({ content: `Failed to remove/revoke approvers: \n ${e.message || ''}`, duration: 3 });
            });
    };

    function HandleRevokeRemove(decision) {
        const approverRoleList = revokeRemoveList.map((revokeRemoveUser) => {
            return `${JSON.parse(revokeRemoveUser)?.subject} - ${JSON.parse(revokeRemoveUser)?.relatedUrn}`;
        });
        if (decision === ApproverDecision.RevokeDelegated)
            revokeApproversCall(subscriptionUrn, bundleTaskGroupUrn, true, approverRoleList, revokeRemoveReason);
        else revokeApproversCall(subscriptionUrn, bundleTaskGroupUrn, false, approverRoleList, revokeRemoveReason);
        setRevokeModalVisible(false);
        setSuccessVisible(false);
    }

    const selectedRevokeRemoveList = revokeRemoveList?.map((revokeRemoveUser, idx) => {
        return (
            <>
                <li>
                    {idx + 1}.{' '}
                    {`${JSON.parse(revokeRemoveUser)?.relatedUrnDisplayName} (Added by ${
                        JSON.parse(revokeRemoveUser)?.subject
                    })`}
                </li>
            </>
        );
    });

    function CreateSuccessModel({
        visible,
        decision,
        approvalType,
    }: {
        visible: boolean;
        decision: ApproverDecision;
        approvalType: string;
    }) {
        let action = '';
        let modelOkText = '';
        if (decision === ApproverDecision.Denied) {
            if (approvalType === TaskGroupType.SubscriptionReview) {
                action = 'revoke_subscription_review';
                modelOkText = 'Revoke';
            } else {
                action = 'reject';
                modelOkText = 'Deny';
            }
        } else if (decision === ApproverDecision.Revoked) {
            action = 'revoke';
            modelOkText = 'Revoke';
        } else if (decision === ApproverDecision.Approved) {
            action = 'approve';
            modelOkText = 'Approve';
        } else if (decision === ApproverDecision.Pending) {
            action = 'pending_information_request';
            modelOkText = 'Mark “Resolved” and approve Subscription';
        } else if (decision === ApproverDecision.Delegated) {
            action = 'delegate';
            modelOkText = 'Delegate';
        } else if (decision === ApproverDecision.RevokeDelegated) {
            action = 'revokeDelegate';
            modelOkText = 'Continue';
        } else if (decision === ApproverDecision.AddAdhocApprovers) {
            action = 'additionalApprovers';
            modelOkText = 'Add';
        } else if (decision === ApproverDecision.RemoveAdhocApprovers) {
            action = 'removeAdditionalApprovers';
            modelOkText = 'Continue';
        }

        return (
            <>
                <ProductApprovalActionModal
                    actionType={action}
                    modalVisible={visible}
                    onModalCancel={() => {
                        setSuccessVisible(false);
                    }}
                    modalCancelText="Cancel"
                    modalOkText={modelOkText}
                    revokeRemoveRecords={action === 'revokeDelegate' ? revokeRecords : removeRecords}
                    decision={decision}
                    resourceTaskGroup={bundleTaskGroupUrn}
                    continueSearch={continueSearch}
                    onChangeRequest={onChangeRequest}
                    multipleRoles={Object.keys(taskGroupAndRolesMapper).length > 1}
                    rolesList={taskGroupAndRolesMapper}
                />
                <ApproveModal
                    title={
                        decision === ApproverDecision.RevokeDelegated
                            ? 'Revoke delegations'
                            : 'Remove additional approvers'
                    }
                    onCancel={() => setRevokeModalVisible(false)}
                    footer={[
                        <NewStyledButton
                            isPrimary={false}
                            baseColor="#0066F5"
                            onClick={backButtonClick}
                            id="approval-action-revoke-remove-modal-back"
                        >
                            Back
                        </NewStyledButton>,
                        <NewStyledButton
                            isPrimary
                            baseColor="#0066F5"
                            onClick={() => HandleRevokeRemove(decision)}
                            id="approval-action-revoke-remove-modal-confirm"
                        >
                            {decision === ApproverDecision.RevokeDelegated ? 'Revoke' : 'Remove'}
                        </NewStyledButton>,
                    ]}
                    open={revokeModalVisible}
                    width="700px"
                >
                    <>
                        <div className="modal-text">
                            {decision === ApproverDecision.RevokeDelegated
                                ? 'The user or group listed below will be removed from the approval workflow. Their decision will no longer be required.'
                                : 'The user or group below will be removed from the approval workflow.'}
                            <br />
                            <ol>{selectedRevokeRemoveList}</ol>
                        </div>
                        {allChildrenResult && allChildrenResult.length > 0 && (
                            <div className="modal-text">
                                Additionally, the user or group listed below also will removed. The user or group
                                selected for removal added and/or delegated to this user/group within the approval
                                workflow.
                                <br />
                                <ul>
                                    <SelectedChildren allresults={allChildrenResult} />
                                </ul>
                            </div>
                        )}
                        <br />
                    </>
                </ApproveModal>
            </>
        );
    }

    return (
        <>
            <div>
                <Spin spinning={saving}>
                    <CreateSuccessModel
                        visible={successVisible}
                        decision={okDecision}
                        approvalType={matchingSubscription?.approvalProperties?.approvalType}
                    />
                </Spin>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
                <NewStyledButton
                    isPrimary
                    baseColor="#0066F5"
                    hidden={HideButton('approve-button')}
                    disabled={applyDecisionInProgress}
                    onClick={async () => {
                        const data = await checkChangeRequest();
                        if (data?.search?.searchResults.length > 0) {
                            onButtonClick(true, ApproverDecision.Pending, data);
                        } else {
                            onButtonClick(true, ApproverDecision.Approved, data);
                        }
                    }}
                >
                    Approve
                </NewStyledButton>
                <NewStyledButton
                    isPrimary={false}
                    baseColor="#CF1322"
                    hidden={HideButton('deny-button')}
                    disabled={applyDecisionInProgress}
                    onClick={() => onButtonClick(true, ApproverDecision.Denied, null)}
                >
                    {matchingSubscription?.approvalProperties?.approvalType === TaskGroupType.SubscriptionReview ? 'Revoke' : 'Deny'}
                </NewStyledButton>
                {actionsMenuItems.length > 0 && (
                    <Dropdown menu={{ items: actionsMenuItems }}>
                        <Button type="link" hidden={HideButton('dropdown')}>
                            <MoreOutlined style={{ color: 'black', fontSize: '24px', paddingTop: '10px' }} />
                        </Button>
                    </Dropdown>
                )}
            </div>
        </>
    );
};

export default SubscriptionBundleApproverActions;
