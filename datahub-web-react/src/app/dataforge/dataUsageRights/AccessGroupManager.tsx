import { CheckCircleFilled, CloseOutlined, QuestionCircleOutlined, TeamOutlined , InfoCircleFilled, WarningFilled } from '@ant-design/icons';
import { useApolloClient } from '@apollo/client';
import { Button, Divider, Form, Modal, Space, Spin, Tooltip, Typography, message, notification } from 'antd';
import { ColumnType } from 'antd/es/table';
import moment from 'moment';
import { useEffect, useState, useMemo } from 'react';
import styled from 'styled-components/macro';
import { useCreateHcdpIdentityMutation, useUpdateHcdpIdentityMutation } from '../../../graphql/hcdpIdentity.generated';
import { useAggregateAcrossEntitiesQuery } from '../../../graphql/search.generated';
import ApprovedIcon from '../../../images/ApprovedIcon.svg';
import DeniedIcon from '../../../images/DeniedIcon.svg';
import Exclamation from '../../../images/Icon.png';
import PendingIcon from '../../../images/PendingIcon.svg';
import RemoveIcon from '../../../images/remove.svg';
import { EntityType, MemberStatus, OwnershipType } from '../../../types.generated';
import { StyledTable } from '../../entity/shared/components/styled/StyledTable';
import ShareButton from '../../shared/share/ShareButton';
import { NewStyledButton } from '../../shared/styleUtils';
import { UserPreview } from '../components/UserPreview';
import { groupLinkedResources, isMemberActive, serviceAccountTypes, toTitleCase, toTitleCaseForSubpkg } from '../shared';
import { useGetAideAccount } from '../useGetAideAccount';
import { useGetIdentityUrns } from '../useGetUserIdentity';
import { UserSelection, submit, validateAdmins, validateDag } from './DataAccessGroupRegistrationPage';
import './DataUsageRightsPage.less';
import { LinkedResourceRec, LinkedResourcesSelector } from './LinkedResourcesSelector';
import { ValidationBox } from './ValidationsBox';
import { getCountryName, HcdpIdentity, queryResultToHcdpIdentity } from './HcdpIdentityContext';
import { useGetGlobalSettingsInfoQuery } from '../../../graphql/app.generated';

const HelpIcon = styled(QuestionCircleOutlined)`
    padding-left: 5px;
    vertical-align: middle;
    margin-top: -3px;
`;

const EntityTitle = styled(Typography.Title)`
    margin-right: 10px;
    // width: 70%;
    color: #000000d9 !important;
    font-weight: 600 !important;
    font-family: "Enterprise Sans VF" !important;
    &&& {
        margin-bottom: 0;
        word-break: break-all;
    }

    .ant-typography-edit {
        font-size: 16px;
        margin-left: 10px;
    }
`;
export enum AccessGroupManagerMode {
    InitialSetup = 'INITIAL_SETUP',
    UserMaintenance = 'USER_MAINTENANCE',
    ReadOnly = 'READ_ONLY',
}

export enum AccessRole {
    Admin = 'ADMIN',
    Viewer = 'VIEWER',
    None = 'NONE',
    All = 'ALL',
}

export enum AccessStatus {
    New = 'NEW',
    Pending = 'PENDING',
    Approved = 'APPROVED',
    Rejected = 'REJECTED',
    PendingRemoval = 'PENDING_REMOVAL',
    PendingInactivityRemoval = 'PENDING_INACTIVITY_REMOVAL',
    Removed = 'REMOVED',
    Inactive = 'INACTIVE',
}

type AccessGroupManagerProps = {
    dataAccessGroupName?: string;
    dataAccessGroupId?: string;
    resourceGroupId?: string;
    aideId?: string;
    applicationName?: string;
    resourceGroupAlias?: string;
    hcdpIdentityData?: any;
    loading?: boolean;
    mode?: AccessGroupManagerMode;
    onCancel?: () => any;
    onSubmit?: () => any;
    existingSubscriptions?: any;
    profilePage?: boolean;
    approvalPage?: boolean;
    subscriptionForm?: boolean;
    inlineEdit?: boolean;
    properties?: any;
};

type AccessGroupsListProps = {
    data: any;
    loading?: boolean;
    user: any;
    showAction?: boolean;
    className: string;
    pageSize: number;
    blockNonUserIdProvisioning?: boolean;
    onActionCallback?: (rec: any) => any;
};

// Check if the user being added is a service account
export const isServiceAccount = (newUser) => {
    const accountType = newUser?.properties?.customProperties?.filter(
        (prop) => prop.key === 'uht-IdentityManagement-AccountType',
    );
    if (accountType?.length > 0) {
        return serviceAccountTypes.includes(accountType[0].value);
    }
    return false;
};

export const isEmailValidForUser = (userEmail) => {
    const emailPattern = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;
    return emailPattern.test(userEmail);
};

export const addRole = (newUser, selectedRole) => {
    return {
        user: createUserProps(newUser),
        status: AccessStatus.New,
        statusDate: moment().format('MM/DD/YY'),
        role: selectedRole,
        isServiceAccount: isServiceAccount(newUser),
        country: getCountryName(newUser?.info?.countryCode),
        department: newUser?.info?.departmentName,
    };
};

export const createUserProps = (newUser) => {
    return {
        associatedUrn: newUser?.urn,
        type: OwnershipType.Dataowner,
        __typename: 'Owner',
        owner: {
            owner: {
                __typename: 'CorpUser',
                type: EntityType.CorpUser,
                urn: newUser?.urn,
                username: newUser?.username,
                properties: {
                    displayName: newUser?.info?.displayName,
                    firstName: newUser?.info?.firstName,
                    lastName: newUser?.info?.lastName,
                    active: true,
                },
            },
        },
    };
};

// Check if the user being added is a contractor
export const isContractor = (newUser) => {
    const employeeType = newUser?.properties?.customProperties?.filter((prop) => prop.key === 'employeeType');
    if (employeeType?.length > 0) {
        return employeeType[0].value === 'C';
    }
    return false;
};

export const HelpdeskInstructions = (): JSX.Element => {
    const helpdesk_instructions = 'https://helpdesk.uhg.com/hc?sys_kb_id=1ea5aee6db059d5028e7231c1396194e&id=kb_article_view&sysparm_rank=3&sysparm_tsqueryId=1958daf21b86a9987ace6208624bcb79';
    return (
        <Button type="link" href={`${helpdesk_instructions}`} target="_blank" rel="noreferrer" className="btn-link">
            instructions
        </Button>
    );
}

export const ServiceAccountMessage = (): JSX.Element => {
    return (
        <p className="user-input-error">
            <b>Note:</b> An email address is required to assign a viewer role to this service account. Follow these<HelpdeskInstructions />to create an email & re-add this service account in 24 hours.
        </p>
    );
};

export const RestrictedDomainMessage = (): JSX.Element => {
    return (
        <p className="user-input-error">
            <b>Note:</b> A valid email address is required to assign a viewer role to this service account. The associated email address contains unsupported domain "ms.ds.uhc.com". Follow these<HelpdeskInstructions />to create a valid email and re-add this service account in 24 hours.
        </p>
    );
};

export const EmployeeAccountMessage = (): JSX.Element => {
    return (
        <p className="user-input-error">
            <b>Note:</b> A valid email address is necessary to assign this user a role within the access group. Reach out to
            <Button
                type="link"
                href="https://docs.hcp.uhg.com/account-manager/security-&-compliance"
                target="_blank"
                rel="noreferrer"
                className="user-input-error"
            >
                Data Catalog Support
            </Button>
            for guidance.
        </p>
    );
};

// common component to list members in main page and DAG modal
export const AccessGroupList = ({
    data,
    loading,
    user,
    showAction,
    className,
    pageSize,
    blockNonUserIdProvisioning,
    onActionCallback,
}: AccessGroupsListProps): JSX.Element => {

    // Check if the user can be removed.
    const canRemoveUser = (record) => {
        // check if the user has the policy that enables removal of members or removal of admins
        const isViewerRemovalPolicyEnabled =
            (user && user?.platformPrivileges?.enableRemoveDataAccessGroupMembers) || false;
        const isAdminRemovalPolicyEnabled =
            (user && user?.platformPrivileges?.enableAdminRemovalFromDataAccessGroup) || false;
        return (
            // can remove if NEW or Approved Viewer or Approved Admin
            record?.status === AccessStatus.New ||
            (isViewerRemovalPolicyEnabled &&
                record?.role === AccessRole.Viewer &&
                record?.status === AccessStatus.Approved) ||
            (isAdminRemovalPolicyEnabled &&
                record?.role === AccessRole.Admin &&
                record?.status === AccessStatus.Approved)
        );
    };

    const onAction = (record) => {
        onActionCallback?.(record);
    };

    const uniqueRoles = data && data?.filter((e, i) => data?.findIndex((a) => a?.role === e?.role) === i);
    const uniqueStatuses = data && data?.filter((e, i) => data?.findIndex((a) => a?.status === e?.status) === i);
    
    const columns: ColumnType<any>[] = [
        {
            title: 'User Name',
            dataIndex: 'user',
            render: (_, record) => (
                <UserPreview user={record?.user?.owner?.owner} />
            ),
            sorter: (a, b) => a.user?.owner?.owner?.username?.localeCompare(b.user?.owner?.owner?.username),
        },
        {
            title: 'MS ID',
            dataIndex: 'msid',
            render: (_, record) => (
                <div>
                    {record?.user?.owner?.owner?.username}
                </div>
            ),
            sorter: (a, b) => a.user?.owner?.owner?.username?.localeCompare(b.user?.owner?.owner?.username),
        },
        {
            title: 'Access group status',
            dataIndex: 'status',
            sorter: (a, b) => a.status.localeCompare(b.status),
            defaultFilteredValue: [], // show all by default
            filters:
                uniqueStatuses &&
                uniqueStatuses?.map((rec) => ({
                    text: toTitleCaseForSubpkg(rec?.status?.toString().replaceAll('_', ' ').toLowerCase()),
                    value: rec?.status,
                })),
            onFilter: (value: any, record) => record?.status === value,
            render: (_, record) => {
                let showStatusMessageIcon = false; // Declare the variable and set it to true by default
            
                if (record?.statusMessage) {
                    showStatusMessageIcon = true; // Update the variable if the condition is met
                }
            
                return (
                    <p style={{ marginTop: '15px' }}>
                        {showStatusMessageIcon && (
                            <Tooltip title={record?.statusMessage}>
                                <WarningFilled
                                    className="alert-icon"
                                    style={{
                                        fontSize: '15px',
                                        marginRight: '8px',
                                        color: 'rgb(228 0 0)',
                                    }}
                                />
                            </Tooltip>
                        )}
            
                        {record?.status === AccessStatus.Approved && !showStatusMessageIcon && (
                            <>
                                <img src={ApprovedIcon} alt="Manage Users" style={{ display: 'inline' }} />
                                &nbsp;&nbsp;
                            </>
                        )}
                        {record?.status === AccessStatus.Pending && !showStatusMessageIcon && (
                            <>
                                <img src={PendingIcon} alt="Manage Users" style={{ display: 'inline' }} />
                                &nbsp;&nbsp;&nbsp;
                            </>
                        )}
                        {(record?.status === AccessStatus.Removed || record?.status === AccessStatus.Inactive) &&
                            !showStatusMessageIcon && (
                                <>
                                    <img src={DeniedIcon} alt="Manage Users" style={{ display: 'inline' }} />
                                    &nbsp;&nbsp;
                                </>
                            )}
                        {(record?.status === AccessStatus.PendingRemoval ||
                            record?.status === AccessStatus.PendingInactivityRemoval) &&
                            !showStatusMessageIcon && (
                                <>
                                    <img src={PendingIcon} alt="Manage Users" style={{ display: 'inline' }} />
                                    &nbsp;&nbsp;
                                </>
                            )}
                        {record?.status === AccessStatus.New && <>NEW</>}
                        {record?.status !== AccessStatus.New && (
                            <>{toTitleCaseForSubpkg(record?.status?.toString().replaceAll('_', ' ').toLowerCase())}</>
                        )}
                    </p>
                );
            },
        },
        {
            title: 'Status date',
            dataIndex: 'statusDate',
            render: (_, record) => <>{record?.statusDate ? moment(record?.statusDate).format('MM/DD/YYYY') : '-'}</>,
            sorter: (a, b) => moment(a?.statusDate)?.unix() - moment(b?.statusDate)?.unix(),
        },

        {
            title: 'Country',
            dataIndex: 'country',
            sorter: (a, b) => a?.country?.localeCompare(b?.country),
        },

        {
            title: 'Department',
            dataIndex: 'department',
            sorter: (a, b) => a?.department?.localeCompare(b?.department),
            render: (_, record) => <Tooltip title={record?.department}>{record?.department}</Tooltip>,
        },
        {
            title: <>
                Role
                <Tooltip
                    title={
                        <>
                            <p>
                                <b>Admin Role:</b>
                                <br />
                                Can create, view & manage subscriptions & data access group users. This role does not grant data access.
                            </p>
                            <p>
                                <b>Viewer Role:</b>
                                <br />
                                Can view subscriptions & Access Group. This role grants data access.
                            </p>
                        </>
                    }
                >
                    <HelpIcon />
                </Tooltip>
            </>,
            dataIndex: 'role',
            filtered: false,
            filters:
                uniqueRoles &&
                uniqueRoles?.map((rec) => ({
                    text: toTitleCase(rec?.role?.toString().toLowerCase()),
                    value: rec?.role,
                })),
            onFilter: (value: any, record) => record?.role.includes(value),
            render: (_, record) => (
                <div style={{ justifyContent: "center" }}>
                    {toTitleCase(record?.role?.toString().toLowerCase())}
                    {record?.user?.owner?.owner?.username === user && record?.role === AccessRole.Admin && (
                        <>&nbsp;(YOU)</>
                    )}
                    {blockNonUserIdProvisioning && record?.isServiceAccount && record?.status != AccessStatus.Inactive && (
                        <Tooltip placement="top" title="Non-User IDs may not get access to some subscriptions.">
                            <InfoCircleFilled className='alert-icon' style={{ color: '#FAAD14', fontSize: "20px", paddingLeft: "5px" }} />
                        </Tooltip>
                    )}
                </div>
            ),
        },
        ...(showAction
            ? [
                {
                    title: 'Action',
                    dataIndex: 'X',
                    render: (_, record) =>
                        // Display the remove icon, if the user is allowed to be removed.
                        canRemoveUser(record) && (
                            <Button type="link" onClick={() => onAction(record)} className="btn-link" id="ag-members-tab-remove-user-action-btn">
                                <img src={RemoveIcon} alt="Remove" className="remove-image" />
                            </Button>
                        ),
                },
            ]
            : []),
    ];

    return (
        <StyledTable
            loading={loading}
            columns={columns}
            className={className}
            dataSource={[...data]}
            size="large"
            pagination={{
                simple: true,
                position: ['bottomRight'],
                size: 'default',
                showSizeChanger: false,
                pageSize,
            }}
        />
    );
};

export const getHcdpIdentityMembers = (members) => {
    return members
        ?.filter((member) => member?.status === AccessStatus.New || member?.status === AccessStatus.PendingRemoval)
        .map((member) => ({
            user: member?.user?.associatedUrn,
            role: member?.role,
            status: member?.status !== AccessStatus.PendingRemoval ? MemberStatus.Pending : AccessStatus.PendingRemoval,
        }));
};

export const AccessGroupManager = ({ properties }: { properties?: any }): JSX.Element => {
    const {
        dataAccessGroupName,
        dataAccessGroupId,
        resourceGroupId,
        hideAdd,
        aideId = '',
        applicationName = '',
        resourceGroupAlias,
        hcdpIdentityData,
        loading,
        mode,
        onCancel,
        onSubmit,
        existingSubscriptions,
        profilePage,
        approvalPage,
        subscriptionForm,
        inlineEdit
    } = properties;
    const [userData, setUserData] = useState<any>(null);
    const [saving, setSaving] = useState(false);
    const [changesExist, setChangesExist] = useState(false);
    const [confirmationModalVisible, setConfirmationModalVisible] = useState(false);
    const [exitModalVisible, setExitModalVisible] = useState(false);
    const [aideCompliant, setAideCompliance] = useState(true);
    const [form] = Form.useForm();
    const [createHcdpIdentity] = useCreateHcdpIdentityMutation();
    const [updateHcdpIdentity] = useUpdateHcdpIdentityMutation();
    const hcdpIdentityUrn = 'urn:li:hcdpIdentity:'.concat(dataAccessGroupId || '');
    const [allowedRole, setAllowedRole] = useState<AccessRole>(AccessRole.None);
    const client = useApolloClient();

    const handleCompletetionNotificationClose = () => {
        notification.destroy();
        onSubmit?.()
    }

    const [enableLinkedResources, setEnableLinkedResources] = useState(false);

    const {
        loading: loadingList,
        data: globalValue,
        error: errorList,
    } = useGetGlobalSettingsInfoQuery();

    useEffect(() => {
        if (!loadingList && !errorList) {
            setEnableLinkedResources(globalValue?.globalSettingsInfo?.enableLinkedResources || false)
        }
    }, [globalValue, loadingList, errorList]);


    const openCompletionNotification = () => {
        const key = `open${Date.now()}`;
        const btn = (
            <Space>
                <NewStyledButton
                    isPrimary
                    baseColor="#0066F5"
                    id="access-group-manager-notification-ok-button"
                    onClick={handleCompletetionNotificationClose}
                >
                    OK
                </NewStyledButton>
            </Space>
        );

        notification.open({
            message:
                <h1 className="notification-title">
                    <CheckCircleFilled style={{ color: "#52C41A" }} />
                    {mode === AccessGroupManagerMode.InitialSetup ? 'Access Group Created!' : 'Access Group Updated!'}
                </h1>,
            description:
                <p className="notification-content">
                    Data Access Group <b>{dataAccessGroupName}</b> has been {mode === AccessGroupManagerMode.InitialSetup ? 'created' : 'updated'}.
                    <br />
                    A secure request to review the members of the group has been submitted.
                </p>,
            btn,
            key,
            placement: 'top',
            style: {
                width: 600,
                borderRadius: '8px',
            },
            duration: null,
            closeIcon: <CloseOutlined style={{ width: "24px", height: "24px" }} />,
            onClose: handleCompletetionNotificationClose,
        });
    };

    const { glossaryData, isAideCompliant, loadingAide, aideError } = useGetAideAccount(
        aideId || '',
        !aideId,
    );

    useEffect(() => {
        if (!loadingAide && !aideError) {
            setAideCompliance(isAideCompliant);
        }
    }, [loadingAide, aideError, glossaryData, isAideCompliant]);

    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    const createUserProps = (newUser) => {
        return {
            associatedUrn: newUser?.urn,
            type: OwnershipType.Dataowner,
            __typename: 'Owner',
            owner: {
                owner: {
                    __typename: 'CorpUser',
                    type: EntityType.CorpUser,
                    urn: newUser?.urn,
                    username: newUser?.username,
                    properties: {
                        displayName: newUser?.info?.displayName,
                        firstName: newUser?.info?.firstName,
                        lastName: newUser?.info?.lastName,
                        active: true,
                    },
                },
            },
        };
    };

    // TO DO: For create case the dataAccessGroupName needs to be sent from create dialogue.
    const createAccessGroupAddUsers = async (approvers, members?) => {
        await createHcdpIdentity({
            variables: {
                input: {
                    resourceGroupId,
                    dataAccessGroupName,
                    members,
                    linkedResources: groupLinkedResources(linkedResources)
                },
            },
        });
        openCompletionNotification();
    };

    const updateAccessGroupUsers = async (members?) => {
        await updateHcdpIdentity({
            variables: {
                urn: hcdpIdentityUrn,
                input: {
                    members,
                    linkedResources: groupLinkedResources(linkedResources)
                },
            },
        });
        openCompletionNotification();
    };

    const onClose = () => {
        if (changesExist) {
            setExitModalVisible(true);
            return undefined;
        }
        return onCancel?.();
    };


    const formItemLayout = {
        labelCol: { span: 20 },
        wrapperCol: { span: 12 },
    };

    const finishSetup = () => {
        const admins = validateAdmins(userData);
        if (!admins) {
            message.error('Minimum of 2 Admins are required to create an Access Group.');
            return;
        }
        setConfirmationModalVisible(true);
    };

    const ExitModal = (): JSX.Element => {
        return (
            <Modal
                visible={exitModalVisible}
                keyboard
                closable
                onCancel={() => setExitModalVisible(false)}
                okButtonProps={{ hidden: true }}
                cancelButtonProps={{ hidden: true }}
                destroyOnClose
                width="550px"
                footer={null}
            >
                <h1 className="modal-title">
                    <>
                        <img src={Exclamation} alt="Error" style={{ display: 'inline' }} />
                        &nbsp;&nbsp;
                    </>
                    Exit Confirmation
                </h1>
                <p className="modal-content">You have unsaved changes, are you sure you want to leave?</p>
                <div className="modal-button-section">
                    <Space size="small">
                        <NewStyledButton
                            isPrimary={false}
                            baseColor="#0066F5"
                            onClick={() => setExitModalVisible(false)}
                            id='access-group-setup-exit-cancel'
                        >
                            No, go back
                        </NewStyledButton>
                        <NewStyledButton
                            isPrimary
                            baseColor="#0066F5"
                            onClick={() => {
                                setExitModalVisible(false);
                                onCancel?.();
                            }}
                            id='access-group-setup-exit-confirm'
                        >
                            Yes, Exit
                        </NewStyledButton>
                    </Space>
                </div>
            </Modal>
        );
    };

    const ConfirmationModal = (): JSX.Element => {
        const title =
            mode === AccessGroupManagerMode.InitialSetup ? 'Initial setup confirmation' : 'Access group update';
        const buttonText = mode === AccessGroupManagerMode.InitialSetup ? 'Yes, finish setup' : 'Yes, confirm changes';
        return (
            <Modal
                visible={confirmationModalVisible}
                keyboard
                closable
                onCancel={() => setConfirmationModalVisible(false)}
                okButtonProps={{ hidden: true }}
                cancelButtonProps={{ hidden: true }}
                width="550px"
                footer={null}
            >
                <h1 className="modal-title">
                    {mode === AccessGroupManagerMode.InitialSetup && (
                        <>
                            <img src={Exclamation} alt="Error" style={{ display: 'inline' }} />
                            &nbsp;&nbsp;
                        </>
                    )}
                    {title}
                </h1>
                <p className="modal-content">
                    {mode === AccessGroupManagerMode.InitialSetup && (
                        <>Are you sure you want to create this Data Access group?</>
                    )}
                    {mode === AccessGroupManagerMode.UserMaintenance && (
                        <>
                            Are you sure you want to update this Data Access Group membership?
                            <br />
                            <br />
                            Removal of a viewer will revoke the user&apos;s access to all subscriptions for this Data
                            Access Group.
                            <br />
                            <br />
                            Removing an admin will inhibit the user&apos;s ability to manage users and subscriptions on
                            behalf of this Data Access Group.
                            <br />
                            <br />
                            Make sure appropriate change control mitigation actions are implemented.
                        </>
                    )}
                </p>
                <div className="modal-button-section">
                    <Space size="small">
                        <NewStyledButton
                            isPrimary={false}
                            baseColor="#0066F5"
                            onClick={() => setConfirmationModalVisible(false)}
                            id='access-group-setup-submit-cancel'
                        >
                            No, go back
                        </NewStyledButton>
                        <NewStyledButton
                            isPrimary
                            baseColor="#0066F5"
                            onClick={() => {
                                submit({
                                    mode,
                                    client,
                                    userData,
                                    dataAccessGroupName,
                                    setSaving,
                                    createAccessGroup: createAccessGroupAddUsers,
                                    updateAccessGroup: updateAccessGroupUsers,
                                });
                                setConfirmationModalVisible(false);
                            }}
                            id='access-group-setup-submit-confirm'
                        >
                            {buttonText}
                        </NewStyledButton>
                    </Space>
                </div>
            </Modal>
        );
    };

    const [linkedResources, setLinkedResources] = useState<LinkedResourceRec[]>([]);
    const {
        identity: identityUrns,
        loading: loadingIdentityUrns,
        error: errorIdentityUrns,
    } = useGetIdentityUrns();

    const identitiesForSubsciptionAggregation = identityUrns?.map((id) => id?.urn);
    const {
        loading: subscriptionsDataLoading,
        data: subscriptionsData,
        error: subscriptionsDataError,
    } = useAggregateAcrossEntitiesQuery({
        variables: {
            input: {
                types: [EntityType.DfSubscription],
                query: "",
                orFilters: [{
                    and: [{
                        field: 'identity',
                        values: identitiesForSubsciptionAggregation,
                    },
                    {
                        field: 'subscriptionStatus',
                        values: ['ACTIVE'],
                    },
                    {
                        field: 'provisioningStatus',
                        values: ['SUCCESS'],
                    }
                    ],
                }],
                facets: ['identity'],
            },
        },
    });

    const BoxContent = ({ heading, content }) => (
        <>
            <p className="box-heading">{heading}</p>
            <div className={inlineEdit ? 'box-content-inline-edit' : 'box-content'}>
                <p dangerouslySetInnerHTML={{ __html: content }} />
            </div>
            <Divider />
        </>
    );

    const SideBar = () => {
        const subCount = subscriptionsData?.aggregateAcrossEntities?.facets
            ?.find((facet) => facet.field === 'identity')
            ?.aggregations?.find((aggregation) => aggregation.value === `urn:li:hcdpIdentity:${  hcdpIdentityData?.dataAccessGroupId}`)
            ?.count

        const activeMembersCount = hcdpIdentityData?.members
            ?.filter((member) => isMemberActive(member))?.length || 0;

        return (
            <Form
                className="input-section"
                form={form}
                layout="vertical"
                {...formItemLayout}
                initialValues={{ identityUser: '' }}
            >
                <div className="form-container" >
                    <BoxContent heading="Application ID" content={aideId} />
                    <BoxContent heading="Resource Group" content={resourceGroupAlias} />
                    <BoxContent heading="Active Members" content={activeMembersCount} />
                    <BoxContent heading="Subscriptions" content={subCount} />
                    <BoxContent heading="Admin Role:" content="Can create, view & manage subscriptions & Access Group users. <br/> This role does not grant data access." />
                    <BoxContent heading="Viewer Role:" content="Can view subscriptions & Access Group users. <br/> This role grant data access." />
                </div>
            </Form>
        );
    };

    return (
        <div style={{ width: "100%", border: "black 1px" }}>
            <Spin spinning={loading || saving}>
                <div style={{ padding: '10px' }}>
                    {/* Header Info */}
                    <div
                        style={{
                            display: 'flex',
                            justifyContent: 'space-between'
                        }}
                        hidden={profilePage || approvalPage}
                    >
                        <div >
                            <TeamOutlined style={{ fontSize: '18px', padding: '1px' }} />
                            <span style={{ fontWeight: 'bold', fontSize: '12px', paddingLeft: '4px' }}>Data Access Group</span>
                            <EntityTitle style={{ margin: '4px 0' }} level={3}>
                                {dataAccessGroupName}
                            </EntityTitle>
                        </div>
                        <div style={{ display: 'flex' }}>
                            <ShareButton entityType={EntityType.HcdpIdentity} urn={hcdpIdentityUrn} name={dataAccessGroupName} />
                            <NewStyledButton
                                isPrimary={false}
                                baseColor="#0066F5"
                                style={{ height: '32px', display: 'inline', marginLeft: '10px' }}
                                onClick={onClose}
                                id='access-group-setup-close'
                            >
                                {allowedRole !== AccessRole.None && <> Cancel </>}
                                {allowedRole === AccessRole.None && <> Close </>}
                            </NewStyledButton>
                            {allowedRole !== AccessRole.None && (
                                <NewStyledButton
                                    isPrimary
                                    baseColor="#0066F5"
                                    style={{ height: '32px', display: 'inline', marginLeft: '10px' }}
                                    onClick={finishSetup}
                                    disabled={!changesExist || !aideCompliant}
                                    id='access-group-setup-submit'
                                >
                                    {mode === AccessGroupManagerMode.InitialSetup && <> Finish Setup </>}
                                    {mode === AccessGroupManagerMode.UserMaintenance && <> Submit Changes </>}
                                </NewStyledButton>
                            )}
                        </div>
                    </div>
                    <div
                        style={{
                            width: '100%',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignSelf: 'stretch',
                        }}
                        hidden={!(profilePage || approvalPage)}
                    >
                        <table>
                            <tr>
                                <td style={{ paddingRight: '20px', borderRight: '1px solid #E6E6E6' }}>
                                    {dataAccessGroupName}
                                </td>
                                <td style={{ paddingLeft: '20px' }}>
                                    {`${userData?.length} members`} 
                                </td>
                            </tr>
                        </table>
                    </div>
                    <div className='dag-error-section'>
                        {!aideCompliant && <ValidationBox id="aide-non-compliant" />}
                    </div>
                    {!(profilePage || approvalPage) ? <Divider /> : <></>}
                    <UserSelection
                        properties={properties}
                        setUserChanges={setChangesExist}
                        userData={userData}
                        setUserData={setUserData}
                        aideCompliant={aideCompliant}
                        setAllowedRole={setAllowedRole}
                        allowedRole={allowedRole}
                        hideAddMember={hideAdd}
                    />
                    {
                        enableLinkedResources && <>
                            <Divider />
                            <EntityTitle level={4} hidden={(profilePage || approvalPage)}>
                                Linked Resources
                            </EntityTitle>
                            <LinkedResourcesSelector
                                hideAddResource={hideAdd}
                                userData={userData}
                                allowedRole={allowedRole}
                                linkedResources={linkedResources}
                                setLinkedResources={setLinkedResources}
                                dataAccessGroupId={dataAccessGroupId}
                                setLinkedResourcesChanges={setChangesExist}
                                aideCompliant={aideCompliant}
                            />
                        </>
                    }
                </div>
            </Spin>
            <div style={{ borderLeft: '1px solid #CCCCCC', paddingLeft: "20px", marginTop: "20px", marginRight: "20px" }} hidden={profilePage || approvalPage}>
                <SideBar />
            </div>
            <ConfirmationModal />
            <ExitModal />
        </div>
    );
};
