import { CheckCircleFilled, CloseOutlined, EditOutlined } from '@ant-design/icons';
import { useApolloClient } from '@apollo/client';
import { Button, Checkbox, Divider, Form, Image, Input, Modal, Space, Tabs, Typography, message, notification } from 'antd';
import moment from 'moment';
import { useEffect, useMemo, useState } from 'react';
import { useHistory } from 'react-router-dom';
import styled from 'styled-components';
import { LinkedResourceRec, LinkedResourcesSelector } from './LinkedResourcesSelector';
import { useGetGlobalSettingsInfoQuery } from '../../../graphql/app.generated';
import { useCreateHcdpIdentityMutation } from '../../../graphql/hcdpIdentity.generated';
import { GetSearchResultsDocument, useGetSearchResultsQuery } from '../../../graphql/search.generated';
import Exclamation from '../../../images/Icon.png';
import questionMark from '../../../images/wrapper.svg';
import { DataPlatformInstanceFabric, EntityType } from '../../../types.generated';
import { MyDataDescription, NewStyledButton, ResourceDisclaimer, SearchIcon, StyledSearchBar } from '../../shared/styleUtils';
import { useGetAuthenticatedUser } from '../../useGetAuthenticatedUser';
import { AppGroupsSelect } from '../components/AppGroup';
import { CustomFormElementTitle } from '../components/CustomFormElementTitle';
import { OwnerSelect } from '../components/Owners';
import { ExitProductModal } from '../productRegistration/ExitProductModal';
import { InstructionsModal } from '../productRegistration/InstructionsModal';
import { checkisDomainValid, getDagInputRules, groupLinkedResources, isMemberActive } from '../shared';
import { useGetAideAccount } from '../useGetAideAccount';
import { AccessGroupList, AccessGroupManagerMode, AccessRole, AccessStatus, EmployeeAccountMessage, RestrictedDomainMessage, ServiceAccountMessage, addRole, createUserProps, getHcdpIdentityMembers, isContractor, isEmailValidForUser, isServiceAccount } from './AccessGroupManager';
import "./AccessGroupManager.less";
import { formInputRules, useFieldEditor } from './DataUsageRightsContext';
import { HcdpIdentity, getCountryName, queryResultToHcdpIdentity } from './HcdpIdentityContext';
import { ResourceGroup } from './ResourceGroup';
import { ValidationBox } from './ValidationsBox';
import { MembersSelectorModal } from './MembersSelectorModal';

const StyledCancelButton = styled(Button)`
    background-color: white;
    color: #0066f5;
    border: 1px solid #0066f5;
    box-shadow: 0px 2px 0px 0px #0000000a;
    border-radius: 360px;`

const StyledAddButton = styled(Button)`
    background-color: #0066f5;
    color: white;
    border: 1px solid #0066f5;
    box-shadow: 0px 2px 0px 0px #0000000a;
    border-radius: 360px;
`;

const LogoImage = styled(Image)`
display: inline-block;
height: 10px;
margin-left: 20px;
width: 14px;
height: 14px;
`;
const InstructionsLink = styled.span`
color: #0066F5;
text-align: center;
font-family: "Enterprise Sans VF";
font-size: 14px;
font-style: normal;
font-weight: 700;
line-height: 50px;
padding-left: 12px;
`;

export const isDuplicateDag = async (client, dataAccessGroupName, urn): Promise<boolean> => {
    const andFilter: { field: string; values: any[]; negated?: boolean; }[] = [{
        field: 'dataAccessGroupName',
        values: [dataAccessGroupName],
    }];
    if (urn !== "new") {
        andFilter.push({
            field: 'urn',
            values: [urn],
            negated: true
        });
    }
    const { data } = await client.query({
        query: GetSearchResultsDocument,
        variables: {
            input: {
                type: EntityType.HcdpIdentity,
                query: '',
                orFilters: [{
                    and: andFilter
                }],
                start: 0,
                count: 1,
            },
        },
    });
    return data && data.search && data.search.total > 0;
};

export const validateAdmins = (userList) => {
    const accessGroupList = userList;
    const filteredAdmins = accessGroupList?.filter(
        (obj) =>
            obj?.role?.includes(AccessRole.Admin) &&
            (obj?.status === AccessStatus.Pending ||
                obj?.status === AccessStatus.Approved ||
                obj?.status === AccessStatus.New),
    );
    // minimum of 2 admins are required to create an access group
    if (filteredAdmins && filteredAdmins?.length < 2) {
        return undefined;
    }
    return filteredAdmins;
};

export const validateDag = async (client, userData, dataAccessGroupName) => {
    const errors: string[] = [];

    const isDuplicate = await isDuplicateDag(client, dataAccessGroupName, "new").then((duplicate) => duplicate);
    if (isDuplicate) {
        errors.push('Access Group Name already exists. Please enter a unique name.');
    }

    const admins = validateAdmins(userData);
    if (!admins) {
        errors.push('Minimum of 2 Admins are required to create an Access Group.');
    }

    return { admins, errors };
}

export const ConfirmationModal = ({ mode, confirmationModalVisible, setConfirmationModalVisible, submit }): JSX.Element => {
    const title =
        mode === AccessGroupManagerMode.InitialSetup ? 'Initial setup confirmation' : 'Access group update confirmation';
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
                {
                    mode === AccessGroupManagerMode.InitialSetup ?
                        <>Are you sure you want to create this Data Access group?</> :
                        <>Are you sure you want to submit the changes?</>
                }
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
                            submit();
                            setConfirmationModalVisible(false);
                        }}
                        id='access-group-setup-submit-confirm'
                    >
                        {buttonText}
                    </NewStyledButton>
                </Space>
            </div>
        </Modal >
    );
};

export const submit = async (
    {
        mode,
        client,
        userData,
        dataAccessGroupName,
        setSaving,
        createAccessGroup,
        updateAccessGroup,
        resources,
    }: {
        mode: AccessGroupManagerMode,
        client: any,
        userData: any,
        dataAccessGroupName?: string,
        setSaving: any,
        createAccessGroup?: any
        updateAccessGroup?: any
        resources?: any
    }
) => {
    try {
        let approvers: [] = [];
        if (mode === AccessGroupManagerMode.InitialSetup) {
            const { admins, errors } = await validateDag(client, userData, dataAccessGroupName);
            if ((await errors).length > 0) {
                const errorHtml = (await errors).join(`<br />`);
                message.error({ content: <p dangerouslySetInnerHTML={{ __html: errorHtml }} /> });
                return;
            }
            approvers = admins?.map((admin) => `${admin?.user?.associatedUrn}`);
        } else {
            const admins = validateAdmins(userData);
            if (!admins) {
                message.error('Minimum of 2 Admins are required to create an Access Group.');
                return;
            }
        }
        const members = getHcdpIdentityMembers(userData);
        setSaving(true);

        const filteredResources = resources?.filter((resource) => {
            return resource.linkedResource !== '' && resource.platform !== '' && resource.platformInstance !== '';
        });
        resources = filteredResources
        
        if (mode === AccessGroupManagerMode.InitialSetup) {
            await createAccessGroup(members, resources);
        }

        if (mode === AccessGroupManagerMode.UserMaintenance) {
            await updateAccessGroup(members, resources);
        }
        setSaving(false);
    } catch (e: any) {
        setSaving(false);
        message.destroy();
        message.error({ content: `Update Failed! \n ${e.message || ''}`, duration: 3 });
    }
};

export const openCompletionNotification = ({ mode, changeType = 'members', handleCompletetionNotificationClose, dataAccessGroupName }) => {
    const key = `open${Date.now()}`;
    const btn = (
        <Space>
            <NewStyledButton
                isPrimary
                baseColor="#0066F5"
                id="notification-ok-button"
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
                {
                    changeType == 'resources' ? <>Access group has been updated with new resources.</> : <>A secure request to review the members of the group has been submitted.</>
                }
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

export const DataAccessGroupRegistrationPage = () => {
    const [activeTabKey, setActiveTabKey] = useState('aboutAccessGroup');
    const [showExitModal, setShowExitModal] = useState(false);
    const [showInstructions, setShowInstructions] = useState(false);
    const [selectedAskId, setSelectedAskId] = useState('');
    const [applicationName, setApplicationName] = useState('');
    const [currentResourceGroup, setCurrentResourceGroup] = useState("");
    const [isDagNameBoxDisabled, setIsDagNameBoxDisabled] = useState(true);
    const [selectedDagName, setSelectedDagName] = useState('');
    const [isResourceGroupAdminOrContributor, setIsResourceGroupAdminOrContributor] = useState(false);
    const [allowedRole, setAllowedRole] = useState<AccessRole>(AccessRole.None);
    const [linkedResources, setLinkedResources] = useState<LinkedResourceRec[]>([]);
    const [linkedResourcesChanges, setLinkedResourcesChanges] = useState<boolean>(false);
    const [confirmationModalVisible, setConfirmationModalVisible] = useState(false);

    const user = useGetAuthenticatedUser();
    const client = useApolloClient();
    const [form] = Form.useForm();
    const [enableMultipleDAGs, setEnableMultipleDAGs] = useState(false);
    const [enableLinkedResources, setEnableLinkedResources] = useState(false);

    const history = useHistory();
    const {
        loading: loadingList,
        data: globalValue,
        error: errorist,
    } = useGetGlobalSettingsInfoQuery();

    useEffect(() => {
        if (!loadingList && !errorist) {
            setEnableLinkedResources(globalValue?.globalSettingsInfo?.enableLinkedResources || false)
            setEnableMultipleDAGs(globalValue?.globalSettingsInfo?.enableMultipleDAGs || false)
        }
    }, [globalValue, loadingList, errorist]);

    const mode = AccessGroupManagerMode.InitialSetup;

    const [userData, setUserData] = useState<any>(null);
    const [saving, setSaving] = useState(false);
    const [userChangesExist, setUserChanges] = useState(false);
    const [createHcdpIdentity] = useCreateHcdpIdentityMutation();
    const [dagExistsWithName, setDagExistsWithName] = useState(false);

    const applicationIdChange = (value) => {
        setSelectedAskId(JSON.parse(value).name)
        setApplicationName(JSON.parse(value).description || '')
        setCurrentResourceGroup("{}")
    }

    const [selectedResourceGroupAlias, setSelectedResourceGroupAlias] = useState('');
    const resourceGroupIdChange = (value) => {
        setCurrentResourceGroup(value);
        setSelectedResourceGroupAlias(JSON.parse(value).resourceGroupAlias);
        if (enableMultipleDAGs) {
            setIsDagNameBoxDisabled(false);
        } else {
            setIsDagNameBoxDisabled(true);
            setSelectedDagName(JSON.parse(value).name);
        }
    }

    const props = {
        dataAccessGroupName: selectedDagName || '',
        dataAccessGroupId: "",
        resourceGroupId: currentResourceGroup || '',
        aideId: selectedAskId || '',
        applicationName: applicationName || '',
        resourceGroupAlias: selectedResourceGroupAlias || '',
        hcdpIdentityData: null,
        mode,
        loading: false,
        existingSubscriptions: null
    }

    const [aideCompliant, setAideCompliance] = useState(true);
    const { glossaryData, isAideCompliant, loadingAide, aideError } = useGetAideAccount(
        selectedAskId || '',
        !selectedAskId,
    );

    useEffect(() => {
        if (!loadingAide && !aideError) {
            setAideCompliance(isAideCompliant);
        }
    }, [loadingAide, aideError, glossaryData, isAideCompliant]);

    const finishSetup = () => {
        const admins = validateAdmins(userData);
        if (!admins) {
            message.error('Minimum of 2 Admins are required to create an Access Group.');
            return;
        }
        setConfirmationModalVisible(true);
    };

    const handleCompletetionNotificationClose = (createdUrn) => {
        notification.destroy();
        // history.push(`/data-forge/datasets`);

        // redirect to the newly created DAG profile page
        history.push(`/hcdpIdentity/${createdUrn}`);
    }

    const {
        data: dagWithNameSearchData,
    } = useGetSearchResultsQuery({
        variables: {
            input: {
                type: EntityType.HcdpIdentity,
                query: '',
                orFilters: [{
                    and: [{
                        field: 'dataAccessGroupName',
                        values: [selectedDagName],
                    }]
                }],
                start: 0,
                count: 0,
            },
        },
        skip: !selectedDagName,
    });

    useEffect(() => {
        if (!dagWithNameSearchData) {
            return
        }

        if (dagWithNameSearchData && dagWithNameSearchData?.search && dagWithNameSearchData?.search?.total > 0) {
            setDagExistsWithName(true)
        } else {
            setDagExistsWithName(false)
        }
    }, [dagWithNameSearchData])

    const onClose = () => {
        if (userChangesExist) {
            setShowExitModal(false);
            return undefined;
        }
        return history.push(`/data-forge/datasets`);
    };

    const createAccessGroup = async (members?, resources?) => {
        const res = await createHcdpIdentity({
            variables: {
                input: {
                    resourceGroupId: JSON.parse(props?.resourceGroupId)?.name || '',
                    dataAccessGroupName: props.dataAccessGroupName,
                    members,
                    linkedResources: groupLinkedResources(resources),
                },
            },
        });
        openCompletionNotification({
            mode,
            handleCompletetionNotificationClose: () => handleCompletetionNotificationClose(res?.data?.createHcdpIdentity),
            dataAccessGroupName: props.dataAccessGroupName
        });
    };

    const Instructions = () => {
        return (
            <div>
                <Space>
                    <LogoImage preview={false} src={questionMark} />
                    <button type="button" onClick={() => setShowInstructions(true)}>
                        <InstructionsLink>Instructions</InstructionsLink>
                    </button>
                </Space>
                <InstructionsModal
                    modalTitle="Instructions"
                    modalOkText="OK"
                    modalVisible={showInstructions}
                    setModalVisible={setShowInstructions}
                    entityType="DataAccessGroup"
                />
            </div>
        );
    };

    const [showResourceGroupDropdown, setShowResourceGroupDropdown] = useState(false);
    const getParentCall = (data) => {
        setShowResourceGroupDropdown(data);
    };

    const appName = applicationName?.length > 0 ? applicationName.concat(' (').concat(props.aideId).concat(')') : props.aideId;
    return (
        <div style={{ paddingRight: "30px", paddingBottom: "30px" }}>
            <ExitProductModal
                visible={showExitModal}
                onClose={onClose}
            />
            <div className='dataAssetHeading'>
                <p className='dataAssetTitle'>Access Group Registration Form</p>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                    <NewStyledButton
                        isPrimary={false}
                        baseColor="#0066F5"
                        className="exit-btn"
                        onClick={() => setShowExitModal(true)}
                        style={{ width: '100px', height: '40px' }}
                    >
                        Exit Form
                    </NewStyledButton>
                    <NewStyledButton
                        disabled={!aideCompliant}
                        isPrimary
                        baseColor="#0066F5"
                        type="primary"
                        htmlType="submit"
                        onClick={finishSetup}
                        className='submit-button'
                        id='register-new-dag'
                        style={{ width: '100px', height: '40px', margin: '0', padding: '0' }}
                    >
                        Submit
                    </NewStyledButton>
                </div>
            </div>
            <Divider className="DividerLarge" />
            <div style={{ display: 'flex' }}>
                <Instructions />
                <Tabs
                    style={{ marginRight: '20px' }}
                    type="line"
                    activeKey={activeTabKey}
                    tabPosition="left"
                    className="data-access-group-tabs"
                />
                <Form form={form} layout="vertical" style={{ width: '100%' }}>
                    <Form.Item
                        style={{ width: '360px' }}
                        name="askID"
                        label={<CustomFormElementTitle title="Application ID" tooltip='Select an Application' isRequired />}
                        rules={formInputRules.askID}
                    >
                        <AppGroupsSelect
                            currentUser={user?.corpUser.urn || ''}
                            originalValue={useFieldEditor('askID').original}
                            onChange={applicationIdChange}
                            disabled={false}
                            placeholderValue="Please Select"
                            onLoadingComplete={getParentCall}
                        />
                    </Form.Item>
                    <Form.Item
                        style={{ width: '360px' }}
                        name="resourceGroup"
                        label={<CustomFormElementTitle title="Resource Group" tooltip='Select a Resource Group' isRequired />}
                        rules={formInputRules.resourceGroup}
                    >
                        <ResourceGroup
                            curAskId={selectedAskId}
                            currentResourceGroup={currentResourceGroup}
                            readOnly={!aideCompliant}
                            onChange={resourceGroupIdChange}
                            setIsResourceGroupAdminOrContributor={setIsResourceGroupAdminOrContributor}
                            placeholderValue="Please Select a Resource Group"
                            visible={showResourceGroupDropdown}
                        />
                    </Form.Item>
                    <Form.Item
                        style={{ width: '360px' }}
                        name="dataAccessGroupName"
                        label={<CustomFormElementTitle title="Access Group Name" tooltip='Access Group names are permanent and used in downstream systems such as SDRP, Kafka and Secure.' isRequired />}
                        rules={getDagInputRules.dagName}
                    >
                        <Input
                            style={{ borderRadius: '4px', border: '1px solid #1B2F41', height: '43px' }}
                            disabled={isDagNameBoxDisabled}
                            onChange={(e) => setSelectedDagName(e.target.value)}
                            size="large"
                            placeholder={isDagNameBoxDisabled && selectedDagName ? selectedDagName : ''}
                            readOnly={!aideCompliant}
                        />
                    </Form.Item>
                    <Divider className="DividerLarge" />
                    <Form.Item
                        name="accessGroup"
                        label={<CustomFormElementTitle title="Add Admins and Viewers" tooltip='Select members for the Access Group. Data Access Group Admin can now create a new subscription.' isRequired />}
                        required
                    >
                        <UserSelection
                            properties={props}
                            setUserChanges={setUserChanges}
                            userData={userData}
                            setUserData={setUserData}
                            aideCompliant={aideCompliant}
                            allowedRole={allowedRole}
                            setAllowedRole={setAllowedRole}
                            hideAddMember={false}
                        />
                    </Form.Item>
                    {
                        enableLinkedResources && <>
                            <Divider className="DividerLarge" />
                            <Form.Item
                                name="linkedResources"
                                label={<CustomFormElementTitle title="Add or edit resources" tooltip='Add linked resources to Access Group' isRequired={false} optional />}
                                required={false}
                            >
                                <ResourceDisclaimer>
                                By including a linked resource, users of the resource can connect to data that has been authorized through a subscription to a data product.<br />
                                Be sure to select the correct platform instance. Choosing the incorrect platform instance can lead to undesirable behavior. Use only supported naming patterns to avoid provisioning errors. Learn more and view supported patterns in the <a href="https://docs.hcp.uhg.com/data-catalog/linking-resources-for-data-subscriptions" target="_blank" rel="noreferrer">HCP Data Catalog Docs</a>.
                                </ResourceDisclaimer>
                                <LinkedResourcesSelector
                                    hideAddResource={false}
                                    userData={userData}
                                    allowedRole={allowedRole}
                                    linkedResources={linkedResources}
                                    setLinkedResources={setLinkedResources}
                                    dataAccessGroupId={props.dataAccessGroupId}
                                    setLinkedResourcesChanges={setLinkedResourcesChanges}
                                    aideCompliant={aideCompliant}
                                />
                            </Form.Item>
                        </>
                    }
                    <ConfirmationModal
                        mode={mode}
                        confirmationModalVisible={confirmationModalVisible}
                        setConfirmationModalVisible={setConfirmationModalVisible}
                        submit={() => submit({
                            mode,
                            client,
                            userData,
                            resources: linkedResources,
                            dataAccessGroupName: selectedDagName,
                            setSaving,
                            createAccessGroup,
                        })}
                    />
                </Form>
            </div>
            <NewStyledButton
                disabled={!aideCompliant}
                isPrimary
                baseColor="#0066F5"
                type="primary"
                htmlType="submit"
                onClick={finishSetup}
                className='submit-button'
                id='register-new-dag'
                style={{ width: '100px', height: '40px', margin: '0', padding: '0' }}
            >
                Submit
            </NewStyledButton>
        </div>
    );
};

export const UserSelection = (
    {
        properties,
        userData,
        setUserData,
        userChanges = false,
        setUserChanges,
        aideCompliant,
        allowedRole,
        setAllowedRole,
        hideAddMember,
        isProfileAccessGroupPage = false,
        hideActionsColumn = false,
        setIsModalVisible,
        resetState = false,
    }: {
        properties: any,
        userData: any,
        setUserData: any,
        userChanges?: boolean,
        setUserChanges: any,
        aideCompliant: any,
        allowedRole: any,
        setAllowedRole: any,
        hideAddMember: any,
        isProfileAccessGroupPage?: boolean,
        hideActionsColumn?: boolean,
        setIsModalVisible?: (v: boolean) => void,
        resetState?: boolean,
    }
): JSX.Element => {
    const {
        dataAccessGroupName,
        dataAccessGroupId,
        resourceGroupId,
        aideId = '',
        applicationName = '',
        resourceGroupAlias,
        hcdpIdentityData,
        loading,
        mode,
        existingSubscriptions,
        profilePage,
        approvalPage,
        subscriptionForm,
        inlineEdit
    } = properties;

    const [showServiceAccountInstructions, setShowServiceAccountInstructions] = useState(false);
    const [showEmployeeAccountInstructions, setShowEmployeeAccountInstructions] = useState(false);
    const [showRestrictedDomainInstructions, setShowRestrictedDomainInstructions] = useState(false);

    const [allUsersData, setAllUsers] = useState<any>(null);
    const [currentPage, setCurrentPage] = useState(0);
    const [userError, setUserError] = useState(false);
    const [formInputError, setFormInputError] = useState('');
    const user = useGetAuthenticatedUser();
    const [defaultUser, setDefaultUser] = useState<any>(null);
    const [searchValue, setSearchValue] = useState('');

    const [canAddViewersAnytime, setCanAddViewersAnytime] = useState(false);
    const [blockNonUserIdProvisioning, setblockNonUserIdProvisioning] = useState(false);
    const [canAddAddlAdmins, setCanAddAddlAdmins] = useState(false);
    const [adminSelected, setAdminSelected] = useState(false);
    const [adminDisabled, setAdminDisabled] = useState(false);
    const [viewerSelected, setViewerSelected] = useState(false);
    const [viewerDisabled, setViewerDisabled] = useState(false);
    const [userDataFiltered, setUserDataFiltered] = useState<any>(null);
    const [isFiltered, setIsFiltered] = useState(false);
    const [selectedUser, setSelectedUser] = useState<any>(null);
    const [disableAddButton, setDisableAddButton] = useState(false);
    const [form] = Form.useForm();
    const [showNonUserValidation, setShowNonUserValidation] = useState(false);
    const hcdpIdentityUrn = 'urn:li:hcdpIdentity:'.concat(dataAccessGroupId || '');
    let hcdpIdentityOriginal;

    function isUserApprovedAdmin(user, userList) {
        return userList?.some(
            (member) =>
                member?.user?.associatedUrn === user?.corpUser?.urn &&
                member?.role === AccessRole.Admin &&
                member?.status === AccessStatus.Approved
        );
    }

    const isViewerAdditionToDAGEnabled = (user && user?.platformPrivileges.enableViewerAdditionToDataAccessGroup)
    // get subscription(s) associated with this hcdp identity.
    // if subscription was passed in as a parameter, then do not fetch it again.
    // if the policy is enabled to add viewers any time, then do not fetch the subscriptions again.
    let {
        data: subscriptionData,
        loading: subscriptionLoading,
        error: subscriptionError,
    } = useGetSearchResultsQuery({
        variables: {
            input: {
                type: EntityType.DfSubscription,
                query: '',
                orFilters: [
                    {
                        and: [
                            {
                                field: 'provisioningStatus',
                                values: ['SUCCESS'],
                            },
                            {
                                field: 'identity',
                                values: [hcdpIdentityUrn],
                            },
                        ],
                    },
                ],
                start: 0,
                count: 1,
            },
        },
        skip: existingSubscriptions,
    });

    useEffect(() => {
        // check if the user has the policy enabled to add viewer viewers to the access group anytime
        // (initial, ongoing, regardless of whether there is a provisioned subscription for the identity)
        if (isViewerAdditionToDAGEnabled) {
            setCanAddViewersAnytime(true);
        } else {
            // user does not have the policy enabled. so check if there is any provisioned subscription
            if (existingSubscriptions) {
                subscriptionData = existingSubscriptions;
            }

            setCanAddViewersAnytime(
                (subscriptionData && subscriptionData?.search && subscriptionData?.search?.total > 0) || false,
            );
        }
        // check if user has the policy enabled to add additional admins
        if (user && user?.platformPrivileges.enableAdminAdditionToDataAccessGroup) {
            setCanAddAddlAdmins(true);
        }
    }, [subscriptionLoading, subscriptionData, subscriptionError, user]);

    useEffect(() => {
        if (!hcdpIdentityData) {
            return
        }

        hcdpIdentityData?.platformInstanceFabrics?.map((fabric) => {
            const dpiFabric = fabric as DataPlatformInstanceFabric;
            dpiFabric?.platformInstance?.properties?.blockNonUserIdProvisioning && setblockNonUserIdProvisioning(true);
        });
    }, [hcdpIdentityData]);


    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    useEffect(() => {
        if (resetState && userData) {
            // Reset filtered state
            setIsFiltered(false);
            setCurrentPage(0);
            
            // Reset user display data
            setAllUsers([...userData]);
            
            // Clear filtered data
            setUserDataFiltered(null);
            
            // Reset form and selection state
            form.resetFields();
            setSelectedUser(null);
            setAdminSelected(false);
            setViewerSelected(false);
            setAdminDisabled(false);
            setViewerDisabled(false);
            setFormInputError('');
            setUserError(false);
            setShowNonUserValidation(false);
            setShowServiceAccountInstructions(false);
            setShowEmployeeAccountInstructions(false);
            setShowRestrictedDomainInstructions(false);
            
        }
    }, [resetState, userData, form]);

    useEffect(() => {
        if (resetState) {
            setSearchValue('');
        }
    }, [resetState]);

    useEffect(() => {
        if (searchValue && searchValue.length > 0) {
            filterUserList(searchValue);
        } else {
            setUserDataFiltered(null);
            setIsFiltered(false);
        }
    }, [userData, searchValue]);


    // set appropriate roles
    switch (mode) {
        case AccessGroupManagerMode.InitialSetup:
            // for initial set up, check if viewers can also be added at the same time.
            setAllowedRole(canAddViewersAnytime ? AccessRole.All : AccessRole.Admin);
            break;
        case AccessGroupManagerMode.UserMaintenance:
            // for ongoing user maintenance, check if viewers can also be added and admins can also be added.
            if (canAddViewersAnytime && !canAddAddlAdmins) {
                setAllowedRole(AccessRole.Viewer);
            } else if (!canAddViewersAnytime && canAddAddlAdmins) {
                setAllowedRole(AccessRole.Admin);
            } else if (canAddViewersAnytime && canAddAddlAdmins) {
                setAllowedRole(AccessRole.All);
            } else {
                setAllowedRole(AccessRole.None);
            }
            break;
        case AccessGroupManagerMode.ReadOnly:
            // read-only view where no new members can be added.
            setAllowedRole(AccessRole.None);
            break;
        default:
            setAllowedRole(AccessRole.None);
            break;
    }

    hcdpIdentityOriginal = useMemo<HcdpIdentity | undefined>(() => {
        if (loading || !hcdpIdentityData) {
            return undefined;
        }

        return queryResultToHcdpIdentity(
            hcdpIdentityUrn,
            resourceGroupId,
            aideId,
            resourceGroupAlias,
            defaultUser,
            hcdpIdentityData,
        );
    }, [loading, hcdpIdentityUrn, hcdpIdentityData, user]);

    useEffect(() => {
        const currentUser = {
            user: createUserProps(user?.corpUser),
            status: AccessStatus.New,
            statusDate: moment().format('MM/DD/YY'),
            role: AccessRole.Admin,
            country: getCountryName(user?.corpUser.info?.countryCode),
            department: user?.corpUser.info?.departmentName,
            isServiceAccount: isServiceAccount(user?.corpUser),
        };

        // if the logged in user is a service account or a contractor, do not default them as admin.
        if (!isServiceAccount(user?.corpUser) && !isContractor(user?.corpUser)) {
            setDefaultUser(currentUser);
        }

        let usersList

        if (hcdpIdentityOriginal && hcdpIdentityOriginal?.members) {
            usersList = hcdpIdentityOriginal?.members?.sort((a, b) =>
                (a?.user?.associatedUrn || 'NA').localeCompare(b?.user?.associatedUrn || 'NA'));
        } else {
            // this is for default condition when identity does not exist yet.
            usersList = [];
            setUserChanges(true);
        }

        setUserData(usersList);
        setAllUsers(usersList);
    }, [loading, hcdpIdentityUrn, hcdpIdentityData, user]);

    const resetStates = () => {
        setFormInputError('');
        setShowNonUserValidation(false);
        setUserError(false);
        form.setFieldsValue({ identityUser: '' });
        setViewerSelected(false);
        setAdminSelected(false);
        setAdminDisabled(false);
        setViewerDisabled(false);
        setSelectedUser(null);
        setShowServiceAccountInstructions(false);
    };

    function disableRoles() {
        setAdminDisabled(true);
        setViewerDisabled(true);
    }

    function sortByNewStatus(a) {
        if (a?.status === AccessStatus.New) {
            return -1;
        }
        return 0;
    }

    const addUser = () => {
        setFormInputError('');
        setUserError(false);
        if (!selectedUser) {
            setFormInputError('Select a user.');
            return;
        }

        if (
            // if the user is already a viewer and admin addition is disabled
            // or if the user is already a viewer and admin plus the admin addition is enabled
            // then show the error message that the user has all roles
            (allowedRole === AccessRole.Viewer && viewerSelected && viewerDisabled && adminDisabled) ||
            (allowedRole === AccessRole.All && viewerSelected && viewerDisabled && adminSelected && adminDisabled)
        ) {
            setFormInputError('Selected user has all available access levels.');
            disableRoles();
            return;
        }
        if (
            (!viewerSelected && !adminSelected) ||
            (!viewerSelected && adminDisabled) ||
            (!adminSelected && viewerDisabled)
        ) {
            setFormInputError('Select access level(s).');
            return;
        }

        let newUserData = userData ? [...userData] : [];
        if (viewerSelected && !viewerDisabled) {
            newUserData.push(addRole(selectedUser, AccessRole.Viewer));
        }
        if (adminSelected && !adminDisabled) {
            newUserData.push(addRole(selectedUser, AccessRole.Admin));
        }
    
        newUserData = newUserData.sort(sortByNewStatus);
        setUserChanges(true);
        setUserData(newUserData);
        setAllUsers(newUserData);
        resetStates();
    };

    const selectUser = (value) => {
        setShowEmployeeAccountInstructions(false);
        setShowServiceAccountInstructions(false);
        setShowRestrictedDomainInstructions(false);
        setFormInputError('');
        setShowNonUserValidation(false);
        setShowEmployeeAccountInstructions(false);
        setShowServiceAccountInstructions(false);
        if (!value) {
            return;
        }
        const val = JSON.parse(value);

        const customProperties = val?.properties?.customProperties;
        let userPrincipalName = '';
        if (Array.isArray(customProperties)) {
            const userPrincipalNameObj = customProperties.find(prop => prop.key === 'userPrincipalName');
            if (userPrincipalNameObj) {
                userPrincipalName = userPrincipalNameObj.value;
            }
        }

        const filteredUser = userData?.filter((member) => member?.user?.associatedUrn === val?.urn);
        const adminRole = filteredUser?.filter((obj) => obj?.role?.includes(AccessRole.Admin));
        const viewerRole = filteredUser?.filter((obj) => obj?.role?.includes(AccessRole.Viewer));
        const isViewerActive = viewerRole && viewerRole?.length > 0 && isMemberActive(viewerRole[0]);
        const isAdminActive = adminRole && adminRole?.length > 0 && isMemberActive(adminRole[0]);
        let disableAdd = false;

        setAdminSelected(isAdminActive);
        setAdminDisabled(isAdminActive || allowedRole === AccessRole.Viewer);
        setViewerSelected(isViewerActive);
        setViewerDisabled(isViewerActive);
        setSelectedUser(val);
        form.setFieldsValue({ identityUser: val?.properties?.displayName });
        setFormInputError('');
        setUserError(false);
        if (
            // check if the user being added has alllowed roles already that is not in inactive status.
            (viewerRole &&
                viewerRole?.length > 0 &&
                (allowedRole === AccessRole.Viewer || allowedRole === AccessRole.All) &&
                isViewerActive) ||
            (adminRole &&
                adminRole?.length > 0 &&
                (allowedRole === AccessRole.Admin || allowedRole === AccessRole.All) &&
                isAdminActive)
        ) {
            const isViewer = viewerRole && viewerRole?.length > 0;
            const isAdmin = adminRole && adminRole?.length > 0;

            if (!isViewer && isAdmin) {
                if (
                    adminRole[0]?.status === AccessStatus.PendingRemoval ||
                    adminRole[0]?.status === AccessStatus.PendingInactivityRemoval
                ) {
                    setFormInputError(
                        `Selected user's pending removal must be complete before they can be re-added as an Admin.`,
                    );
                    setAdminDisabled(true);
                    return;
                }
            }

            if (!isAdmin && isViewer) {
                if (
                    viewerRole[0]?.status === AccessStatus.PendingRemoval ||
                    viewerRole[0]?.status === AccessStatus.PendingInactivityRemoval
                ) {
                    setFormInputError(
                        `Selected user's pending removal must be complete before they can be re-added as a Viewer.`,
                    );
                    setViewerDisabled(true);
                    return;
                }
            }

            if (isAdmin && isViewer) {
                if (
                    (viewerRole[0]?.status === AccessStatus.PendingRemoval ||
                        viewerRole[0]?.status === AccessStatus.PendingInactivityRemoval) &&
                    (adminRole[0]?.status === AccessStatus.PendingRemoval ||
                        adminRole[0]?.status === AccessStatus.PendingInactivityRemoval)
                ) {
                    setFormInputError(`Selected user's pending removal must be complete before they can be re-added.`);
                    setViewerDisabled(true);
                    return;
                }
            }
        }

        // Do not add service account or contractor as Admins
        const isValidEmail = isEmailValidForUser(val?.properties?.email);
        const isValidDomain = checkisDomainValid(userPrincipalName);
        const isServiceAcct = isServiceAccount(val);
        if (!isValidEmail) {
            setAdminDisabled(true);
            setViewerDisabled(true);
            disableAdd = true;
            setShowServiceAccountInstructions(isServiceAcct);
            setShowEmployeeAccountInstructions(!isServiceAcct);
        }

        if (isServiceAccount(val)) {
            setFormInputError('Service accounts cannot be added as admins.');
            if (blockNonUserIdProvisioning) {
                setFormInputError('Service accounts cannot be added as admins. Selected Non-user IDs may not get access to some data.');
                // setShowNonUserValidation(true);
            }
            setAdminDisabled(true);
        }

        // restrict adding service account with invalid domain as Viewers
        if (!isValidDomain) {
            setAdminDisabled(true);
            setViewerDisabled(true);
            disableAdd = true;
            setShowRestrictedDomainInstructions(!isValidDomain);
        }

        if (isContractor(val)) {
            setFormInputError('Contractors cannot be added as admins.');
            setAdminDisabled(true);
        }
        setDisableAddButton(disableAdd);
    };

    const filterUserList = (value) => {
        if (!userData) return;
        if (value && value.length > 0) {
            setUserDataFiltered(
                userData.filter((obj) =>
                    JSON.stringify(obj).toLowerCase().includes(value.toLowerCase())
                )
            );
            setIsFiltered(true);
        } else {
            setUserDataFiltered([...userData]);
            setIsFiltered(false);
        }
    };

    useEffect(() => {
        setAllUsers(userData ? [...userData] : []);
    }, [userData]);

    const deleteUser = (record) => {
        const userSelected = record?.user?.owner?.owner?.properties?.displayName;
        resetStates();
        const accessGroupList = userData ? userData.map(u => ({ ...u })) : [];
        const index = accessGroupList.findIndex(
            (rec) => rec?.user?.owner?.owner?.properties?.displayName === userSelected && rec?.role === record?.role,
        );
        if (index > -1) {
            if (record?.status === AccessStatus.New) {
                accessGroupList.splice(index, 1);
                const newUsers = accessGroupList?.filter((member) => member?.status === AccessStatus.New);
                // enable submit button only if there are any new users being added.
                setUserChanges(newUsers && newUsers?.length > 0);
            } else {
                accessGroupList[index] = { ...accessGroupList[index], status: AccessStatus.PendingRemoval };
                setUserChanges(true);
            }
        }
        setUserData(accessGroupList?.sort(sortByNewStatus));
        setAllUsers(accessGroupList);
    };

    const [openModal, setOpenModal] = useState(false);
    return (
        <div style={{ width: "100%" }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 0 20px 0', width: '100%' }}>
                <div style={{ float: 'left' }}>
                    {
                        !hideAddMember && (allowedRole !== AccessRole.None || isUserApprovedAdmin(user, userData)) && aideCompliant ? (
                            isProfileAccessGroupPage ?
                                <NewStyledButton
                                    isPrimary
                                    baseColor="#0066F5"
                                    onClick={() => {
                                        setIsModalVisible?.(true)
                                    }}
                                >
                                    <EditOutlined style={{ fontSize: '16px' }} />
                                    Edit Members
                                </NewStyledButton>
                                :
                                <NewStyledButton
                                    isPrimary
                                    disabled={allowedRole === AccessRole.None && !isUserApprovedAdmin(user, userData)}
                                    baseColor="#0066f5"
                                    className="create-new-dag-btn"
                                    id="my-data-create-new-dag-button"
                                    onClick={() => {
                                        setOpenModal(true);
                                    }}
                                >
                                    Add Members
                                </NewStyledButton>

                        ) : <></>
                    }
                </div>
                <div style={{ float: 'right' }}>
                    <StyledSearchBar
                        placeholder="Search in Members..."
                        type="search"
                        value={searchValue}
                        onChange={(e) => {
                            setSearchValue(e.target.value);
                            filterUserList(e.target.value);
                            setCurrentPage(0);
                        }}
                        prefix={<SearchIcon style={{ color: '#8C8C8C' }} />}
                    />
                </div>

            </div>

            <AccessGroupList
                data={isFiltered ? userDataFiltered : userData || []}
                user={user}
                showAction={mode !== AccessGroupManagerMode.ReadOnly && aideCompliant && !hideActionsColumn}
                className=""
                pageSize={10}
                onActionCallback={deleteUser}
                blockNonUserIdProvisioning={blockNonUserIdProvisioning}
            />

            <AccessGroupMemberSelectionModal
                form={form}
                openModal={openModal}
                setModalOpen={(e) => { setOpenModal(e) }}
                adminSelected={adminSelected}
                viewerSelected={viewerSelected}
                adminDisabled={adminDisabled}
                viewerDisabled={viewerDisabled}
                allowedRole={allowedRole}
                setFormInputError={setFormInputError}
                formInputError={formInputError}
                showNonUserValidation={showNonUserValidation}
                setAdminSelected={setAdminSelected}
                setViewerSelected={setViewerSelected}
                selectUser={(e) => selectUser(e)}
                addUser={(e) => {
                    addUser(); setOpenModal(false)
                }}
                showServiceAccountInstructions={showServiceAccountInstructions}
                showEmployeeAccountInstructions={showEmployeeAccountInstructions}
                showRestrictedDomainInstructions={showRestrictedDomainInstructions}
                dissableAddButton={disableAddButton || !selectedUser || (!adminSelected && !viewerSelected)}
            />
        </div>
    );
}

export const AccessGroupMemberSelectionModal = ({
    form,
    openModal,
    adminSelected,
    viewerSelected,
    adminDisabled,
    viewerDisabled,
    allowedRole,
    setModalOpen,
    formInputError,
    showNonUserValidation,
    setFormInputError,
    setAdminSelected,
    setViewerSelected,
    selectUser,
    addUser,
    showServiceAccountInstructions,
    showEmployeeAccountInstructions,
    showRestrictedDomainInstructions,
    dissableAddButton
}) => {
    return (
        <Modal
            open={openModal}
            centered
            title="Adding Role"
            footer={
                <div style={{ alignContent: "center" }}>
                    <StyledCancelButton
                        onClick={() => { setModalOpen(false) }}
                        type="text"
                    >
                        Cancel
                    </StyledCancelButton>
                    <StyledAddButton
                        onClick={addUser}
                        key="upload"
                        type="primary"
                        htmlType="submit"
                        disabled={dissableAddButton}
                    >
                        Add Role
                    </StyledAddButton>
                </div>
            }
            onCancel={() => { setModalOpen(false) }}
        >
            <Form form={form} layout="vertical" initialValues={{ identityUser: '' }}>
                <Form.Item
                    label={
                        <CustomFormElementTitle
                            title="1. Select User"
                            tooltip='Select User to add to the Data Access Group.'
                            isRequired
                        />
                    }
                    name="identityUser"
                >
                    <OwnerSelect
                        placeholder="Search with MSID"
                        onChange={(e) => selectUser(e)}
                        excludeCorpGroups
                        className="multi-select-dropdown-dag-owners-form"
                    />
                </Form.Item>
                <Form.Item
                    label={
                        <CustomFormElementTitle
                            title="2. Select role"
                            tooltip='Select the role for the user.'
                            isRequired
                        />
                    }
                    name="dagRoles"
                >
                    <Checkbox
                        checked={viewerSelected}
                        disabled={viewerDisabled || allowedRole === AccessRole.Admin}
                        onChange={(value) => {
                            setViewerSelected(value?.target?.checked);
                        }}
                    >
                        <p className="role-selection">Viewer</p>
                    </Checkbox>
                    <Checkbox
                        checked={adminSelected}
                        disabled={adminDisabled || allowedRole === AccessRole.Viewer}
                        onChange={(value) => {
                            setAdminSelected(value?.target?.checked);
                        }}
                    >
                        <p className="role-selection">Admin</p>
                    </Checkbox>
                </Form.Item>
            </Form>
            {formInputError ? (
                <p className="user-input-error">
                    <img src={Exclamation} alt="Error" style={{ display: 'inline' }} />
                    &nbsp; {formInputError}
                </p>
            ) : (
                <p className="user-input-error">
                    <br />
                </p>
            )}
            {showNonUserValidation && (
                <div style={{ marginBottom: '30px', display: 'flex' }}>
                    <ValidationBox id="dag-has-nonUserId" isInfo />
                </div>
            )}
            {showServiceAccountInstructions && <ServiceAccountMessage />}
            {showEmployeeAccountInstructions && <EmployeeAccountMessage />}
            {showRestrictedDomainInstructions && <RestrictedDomainMessage />}
        </Modal>
    )
}