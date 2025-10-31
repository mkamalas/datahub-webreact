import { Divider, Form, Input, Row, Space, Modal, Typography, message, notification } from 'antd';
import { useApolloClient } from '@apollo/client';
import { useContext, useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { CheckCircleFilled, CloseOutlined, SearchOutlined } from '@ant-design/icons';
import { useHistory } from 'react-router-dom';
import { CustomFormElementTitle } from '../components/CustomFormElementTitle';
import { FormDivider } from '../components/sharedSyle';
import { NewStyledButton, ResourceDisclaimer } from '../../shared/styleUtils';
import { useGetAuthenticatedUser } from '../../useGetAuthenticatedUser';
import DataUsageRightsContext, {
    formInputRules,
    useEditedDataUsageRights,
    useFieldEditor, validateDataUsageRights
} from './DataUsageRightsContext';
import { AccessGroupSelect } from './AccessGroupSelect';
import { AppGroupsSelect } from '../components/AppGroup';
import { ResourceGroup } from './ResourceGroup';
import { useGetAideAccount } from '../useGetAideAccount';
import { ExistingSubsValidation } from './ExistingSubsValidation';
import { ValidationBox } from './ValidationsBox';
import { UserSelection, validateDag, validateAdmins } from './DataAccessGroupRegistrationPage';
import { AccessGroupManagerMode, AccessRole, getHcdpIdentityMembers, isServiceAccount } from './AccessGroupManager';
import { useGetGlobalSettingsInfoQuery } from '../../../graphql/app.generated';
import { useCreateHcdpIdentityMutation, useGetHcdpIdentityQuery } from '../../../graphql/hcdpIdentity.generated';
import { LinkedResourceRec, LinkedResourcesSelector } from './LinkedResourcesSelector';
import Exclamation from '../../../images/Icon.png';
import { useGetDataPlatformInstanceQuery } from '../../../graphql/dataPlatformInstance.generated';
import { getDagInputRules, groupLinkedResources, isJsonString } from '../shared';
import { useGetIdentityUrns } from '../useGetUserIdentity';

interface AccessGroupFormProps {
    setActiveTabKey?: any;
    urn: string;
    readOnly?: boolean;
    onNextClick: () => any;
    displayProjectOverview: boolean;
    displayBusinessOverview: boolean;
    handleCancel: () => any;
};

type AskIDType = {
    urn: string;
    name: string;
};

const renderModalContent = (mode) => {
    if (mode === AccessGroupManagerMode.InitialSetup) {
        return <>Are you sure you want to create this Data Access group?</>;
    }

    if (mode === AccessGroupManagerMode.UserMaintenance) {
        return (
            <>
                Are you sure you want to update this Data Access Group membership?
                <br />
                <br />
                Removal of a viewer will revoke the user&apos;s access to all subscriptions for this Data Access Group.
                <br />
                <br />
                Removing an admin will inhibit the user&apos;s ability to manage users and subscriptions on behalf of this Data Access Group.
                <br />
                <br />
                Make sure appropriate change control mitigation actions are implemented.
            </>
        );
    }

    return null;
};

export const AccessGroupForm = ({
    setActiveTabKey,
    urn,
    readOnly,
    onNextClick,
    displayProjectOverview,
    displayBusinessOverview,
    handleCancel,
}: AccessGroupFormProps): JSX.Element => {
    const [form] = Form.useForm();
    const editors = {
        dataAccessGroup: useFieldEditor('dataAccessGroup'),
        askID: useFieldEditor('askID'),
        resourceGroup: useFieldEditor('resourceGroup'),
        instanceUrn: useFieldEditor('instanceUrn'),
    };

    const [selectedDagName, setSelectedDagName] = useState('');
    const [selectedDagUrn, setSelectedDagUrn] = useState('');
    const [selectedDagPlatformInstance, setSelectedDagPlatformInstance] = useState('');
    const [isDagNameBoxDisabled, setIsDagNameBoxDisabled] = useState(true);
    const [isNewAccessGroup, setisNewAccessGroup] = useState(false);
    const [applicationUrn, setApplicationUrn] = useState('');
    const [userChangesExist, setUserChanges] = useState(false);
    const [applicationName, setApplicationName] = useState<any>();
    const [userData, setUserData] = useState<any>(null);
    const [allowedRole, setAllowedRole] = useState<AccessRole>(AccessRole.None);
    const [aideCompliant, setAideCompliance] = useState(true);
    const [isResourceGroupAdminOrContributor, setIsResourceGroupAdminOrContributor] = useState(false);
    const { action } = useParams<{ action: string }>();
    const [createHcdpIdentity] = useCreateHcdpIdentityMutation();
    const [selectedAskId, setSelectedAskId] = useState('');
    const [isAlreadyExists, setIsAlreadyExists] = useState(false);
    const [linkedResources, setLinkedResources] = useState<LinkedResourceRec[]>([]);
    const [linkedResourcesChanges, setLinkedResourcesChanges] = useState<boolean>(false);
    const [confirmationModalVisible, setConfirmationModalVisible] = useState(false);
    const [showNonUserValidation, setShowNonUserValidation] = useState(false);
    const createRelated = action === 'createRelated';
    const mode = AccessGroupManagerMode.InitialSetup;

    // flags
    const [enableMultipleDAGs, setEnableMultipleDAGs] = useState(false);
    const [enableLinkedResources, setEnableLinkedResources] = useState(false);

    const history = useHistory();
    const {
        loading: loadingList,
        data: globalValue,
        error: errorList,
    } = useGetGlobalSettingsInfoQuery();

    useEffect(() => {
        if (!loadingList && !errorList) {
            setEnableMultipleDAGs(globalValue?.globalSettingsInfo?.enableMultipleDAGs || false)
            setEnableLinkedResources(globalValue?.globalSettingsInfo?.enableLinkedResources || false)
        }
    }, [globalValue, loadingList, errorList]);

    const fetchAskIDName = (ask_id) => {
        const ifAskIdObjPresent = isJsonString(ask_id);
        const askIdName = ifAskIdObjPresent ? (JSON.parse(ask_id).name as AskIDType) : '';
        return askIdName;
    };

    const fetchResourceGroupName = (rG) => {
        const ifResourceGoupObjPresent = isJsonString(rG);
        const resGpName = ifResourceGoupObjPresent ? JSON.parse(rG).name : '';
        return resGpName;
    };

    const finishSetup = () => {
        const admins = validateAdmins(userData);
        if (!admins) {
            message.error('Minimum of 2 Admins are required to create an Access Group.');
            return;
        }
        setConfirmationModalVisible(true);
    };

    const selectedPlatformInstanceUrn = editors?.instanceUrn?.current;
    const {
        data: platformInstanceData,
    } = useGetDataPlatformInstanceQuery({
        skip: !selectedDagPlatformInstance || selectedDagPlatformInstance === '',
        variables: {
            urn: selectedDagPlatformInstance
        }
    });

    const { identity, loading, error } = useGetIdentityUrns();
    const [userDataAccessGroups, setUserDataAccessGroups] = useState<any>();
    useEffect(() => {
        if (!loading && !error) {
            setUserDataAccessGroups(identity);
        }
    })

    const {
        data: hcdpIdentity,
    } = useGetHcdpIdentityQuery({
        skip: !selectedDagUrn || selectedDagUrn === '',
        variables: { urn: selectedDagUrn },
    });

    useEffect(() => {
        if (!hcdpIdentity || !selectedPlatformInstanceUrn) return;

        setSelectedDagPlatformInstance(selectedPlatformInstanceUrn);

        const dagHasNonUserAccount = hcdpIdentity?.hcdpIdentity?.members?.some(user =>
            isServiceAccount(user?.user)
        );

        if (platformInstanceData?.dataPlatformInstance?.properties?.blockNonUserIdProvisioning && dagHasNonUserAccount) {
            setShowNonUserValidation(true);
        } else {
            setShowNonUserValidation(false);
        }

    }, [hcdpIdentity, selectedPlatformInstanceUrn, platformInstanceData]);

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
                    {renderModalContent(mode)}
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
                                onSubmit();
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

    const { glossaryData, isAideCompliant, loadingAide, aideError } = useGetAideAccount(selectedAskId || '', !selectedAskId);
    useEffect(() => {
        if (!loadingAide && !aideError) {
            setAideCompliance(isAideCompliant);
        }
    }, [loadingAide, aideError, glossaryData, isAideCompliant]);

    const handleCompletetionNotificationClose = () => {
        notification.destroy();
        setTriggerReloadOnNewDagCreation(true)
        resetFlags();
    }

    const modifiedDataUsageRights = useEditedDataUsageRights();

    const updateGroup = (
        currentAccessGroup: string,
    ) => {
        setisNewAccessGroup(false)
        setIsAlreadyExists(true);
        editors.dataAccessGroup.updateField(currentAccessGroup);

        if (currentAccessGroup !== 'new') {
            setSelectedDagName(JSON.parse(currentAccessGroup).name);
            setSelectedDagUrn(`urn:li:hcdpIdentity:${isJsonString(currentAccessGroup) ? JSON.parse(currentAccessGroup)?.dataAccessGroupId : ""}`);
        } else if (currentAccessGroup === 'new') {
            // when create new resource group is selected, reset all inputs
            form.setFieldValue('dataAccessGroupName', '');
            setSelectedDagName('')
            setSelectedDagUrn('')
            setShowNonUserValidation(false)
            setLinkedResources([])
        }
    };

    const openCompletionNotification = () => {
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
                    Data Access Group <b>{props.dataAccessGroupName}</b> has been {mode === AccessGroupManagerMode.InitialSetup ? 'created' : 'updated'}.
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

    const updateNewGroup = (
        currentAccessGroupName: string,
    ) => {
        setSelectedDagName(currentAccessGroupName);
    }

    const createNewAccessGroup = () => {
        setisNewAccessGroup(true);
        setIsAlreadyExists(false);
    }

    // when a new access group is created, reset
    // all flags, and preselect the new access group
    const resetFlags = () => {
        setisNewAccessGroup(false);
        setIsAlreadyExists(true);
    }

    const onAskIdSelect = (value) => {
        const appIdJson = isJsonString(value) ? JSON.parse(value) : value
        setSelectedAskId(appIdJson?.name)
        setApplicationName(appIdJson.description || '')
        setisNewAccessGroup(false)

        const editorsCurrentAppId = isJsonString(editors?.askID?.current) ? JSON.parse(editors?.askID?.current) : editors?.askID?.current
        if (!!appIdJson?.urn && !!editorsCurrentAppId?.urn && appIdJson?.urn !== editorsCurrentAppId?.urn) {
            setCurrentResourceGroup("{}");
        }
    };

    const createAccessGroupAddUsers = async (approvers, members?) => {
        const urn = await createHcdpIdentity({
            variables: {
                input: {
                    resourceGroupId: JSON.parse(props?.resourceGroupId)?.name || '',
                    dataAccessGroupName: props.dataAccessGroupName,
                    members,
                    linkedResources: groupLinkedResources(linkedResources),
                },
            },
        });
        openCompletionNotification();
        return urn?.data?.createHcdpIdentity;
    };

    const client = useApolloClient();
    const { updateDUR, changeTab } = useContext(DataUsageRightsContext);

    const [triggerReloadOnNewDagCreation, setTriggerReloadOnNewDagCreation] = useState(false);

    const onSubmit = async () => {
        const errorsAccessGroup = validateDataUsageRights(modifiedDataUsageRights, 5);
        if (errorsAccessGroup.length > 0) {
            const errorHtml = errorsAccessGroup.join(`<br />`);
            message.error({ content: <p dangerouslySetInnerHTML={{ __html: errorHtml }} /> });
            return;
        }
        if (!isAlreadyExists) {
            try {
                const { admins, errors } = await validateDag(client, userData, selectedDagName);
                if ((await errors).length > 0) {
                    const errorHtml = (await errors).join(`<br />`);
                    message.error({ content: <p dangerouslySetInnerHTML={{ __html: errorHtml }} /> });
                    return;
                }

                const members = getHcdpIdentityMembers(userData);
                const approvers = admins?.map((admin) => `${admin?.user?.associatedUrn}`);
                if (mode === AccessGroupManagerMode.InitialSetup) {
                    const urn = await createAccessGroupAddUsers(approvers, members);
                    const dagId = urn?.replace('urn:li:hcdpIdentity:', '');
                    const newDagOpt = {
                        name: selectedDagName || '',
                        dataAccessGroupId: dagId || '',
                    }
                    editors.dataAccessGroup.updateField(JSON.stringify(newDagOpt));
                    setSelectedDagUrn(urn || '');
                }
            } catch (e: any) {
                message.destroy();
                message.error({ content: `Update Failed! \n ${e.message || ''}`, duration: 3 });
            }
        }
        onNextClick?.(); // enable tab
    };
    const [selectedResourceGroupAlias, setSelectedResourceGroupAlias] = useState('');

    const onContinue = async () => {
        changeTab('requestOverview');
    };

    const [currentResourceGroup, setCurrentResourceGroup] = useState("{}");
    const resourceGroupIdChange = (value) => {
        setCurrentResourceGroup(value);
        setSelectedResourceGroupAlias(JSON.parse(value).resourceGroupAlias);

        if (enableMultipleDAGs) {
            editors.dataAccessGroup.resetField();
            setisNewAccessGroup(false);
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
        existingSubscriptions: null,
    };
    const [showResourceGroupDropdown, setShowResourceGroupDropdown] = useState(false);
    const getParentCall = (data) => {
        setShowResourceGroupDropdown(data);
    };

    const userUrn = useGetAuthenticatedUser()?.corpUser?.urn;

    return (
        <div className="main-information-tab" style={{ display: 'flex', paddingRight: "15px" }}>
            <Form
                form={form}
                layout="vertical"
                fields={[
                    { name: 'dataAccessGroup', value: editors.dataAccessGroup.current || undefined },
                    { name: 'askID', value: editors.askID.current || undefined },
                    { name: 'resourceGroup', value: editors.resourceGroup.current || undefined },
                ]}
                onFieldsChange={(fields) => {
                    fields.forEach(({ name, value }) => {
                        if (name[0] === 'askID' && editors.askID.current !== value) {
                            updateDUR({ askID: value, resourceGroup: '' });
                        } else if (name[0] === 'dataAccessGroupName') {
                        } else if (editors[name as string].current !== value) {
                            editors[name as string].updateField(value);
                        }
                    });
                }}
                style={{ width: '100%' }}
            >
                <div>
                    <Form.Item
                        name="askID"
                        label={
                            <CustomFormElementTitle
                                title="Application ID"
                                tooltip={
                                    <>
                                        The Application ID (AIDE ID) is a unique identifier for the application that will access data through this subscription. Only applications where you have an admin or 
                                        contributor role within an active resource group on the Healthcare Platform (HCP) will appear in the dropdown list.
                                    </>
                                }
                                isRequired
                            />
                        }
                        required
                    >
                        <AppGroupsSelect
                            currentUser={userUrn || ''}
                            originalValue={editors.askID.original}
                            onChange={onAskIdSelect}
                            disabled={readOnly || createRelated}
                            onLoadingComplete={getParentCall}
                            userDataAccessGroups={userDataAccessGroups}
                        />
                    </Form.Item>
                    <Form.Item
                        name="resourceGroup"
                        label={
                            <CustomFormElementTitle
                                title="Application resource group"
                                tooltip={
                                    <>
                                        An application resource group is a type of resource group within the Healthcare Platform (HCP) that is specifically 
                                        designed to organize and manage resources for a specific application. 
                                        For more details, please visit: <a href="https://docs.hcp.uhg.com/account-manager/resource-groups" target="_blank" rel="noopener noreferrer">https://docs.hcp.uhg.com/account-manager/resource-groups</a>
                                    </>
                                }
                                isRequired
                            />
                        }
                        required
                        rules={formInputRules.resourceGroup}
                    >
                        <ResourceGroup
                            visible={showResourceGroupDropdown}
                            curAskId={selectedAskId}
                            currentResourceGroup={currentResourceGroup}
                            readOnly={readOnly || !aideCompliant || createRelated}
                            onChange={resourceGroupIdChange}
                            setIsResourceGroupAdminOrContributor={setIsResourceGroupAdminOrContributor}
                            originalValue={editors.resourceGroup.original}
                            userDataAccessGroups={userDataAccessGroups}
                        />
                    </Form.Item>

                    { (currentResourceGroup != '{}') &&
                    <Form.Item
                        style={{ paddingTop: '15px' }}
                        name="dataAccessGroup"
                        label={
                            <CustomFormElementTitle
                                title="Select Access Group or create a new one"
                                tooltip={
                                    <div>A Data Access Group is a group of users linked to one 
                                        or more Data Subscriptions, enabling access to specific Data Products.</div>
                                }
                                isRequired
                            />
                        }
                        required
                    >
                        <AccessGroupSelect
                            showNonUserValidation={showNonUserValidation}
                            currentResourceGroup={currentResourceGroup}
                            currentAccessGroup={editors.dataAccessGroup.current}
                            originalAccessGroup={editors.dataAccessGroup.original}
                            currentAskId={selectedAskId}
                            currentUser={userUrn || ''}
                            isResourceGroupAdminOrContributor={isResourceGroupAdminOrContributor}
                            readOnly={readOnly || !aideCompliant}
                            updateAccessGroup={updateGroup}
                            createNewAccessGroup={createNewAccessGroup}
                            reload={triggerReloadOnNewDagCreation}
                            visible={showResourceGroupDropdown}
                            aideCompliant={aideCompliant}
                            userDataAccessGroups={userDataAccessGroups}
                        />
                    </Form.Item>
                    }
                    {
                        isNewAccessGroup && (currentResourceGroup != '{}') &&
                        <>
                            <Form.Item
                                name="dataAccessGroupName"
                                label={<CustomFormElementTitle title="Access Group Name" tooltip='Access Group names are permanent and used in downstream systems such as SDRP, Kafka and Secure. When creating a group, choose a name that clearly reflects your team or use case.' isRequired />}
                                rules={getDagInputRules.dagName}
                                required
                            >
                                <Input
                                    disabled={isDagNameBoxDisabled}
                                    onChange={(e) => updateNewGroup(e.target.value)}
                                    className="input-box"
                                    size="large"
                                />
                            </Form.Item>
                            <Divider className="DividerLarge" />
                            <Form.Item
                                name="userSelection"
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
                                        label={<CustomFormElementTitle title="Add or edit resources" tooltip='Add resources to Access Group' isRequired={false} optional />}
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
                        </>
                    }
                    <ExistingSubsValidation
                        urn={urn}
                        readOnly={readOnly}
                        identityName={fetchResourceGroupName(editors.resourceGroup.current)?.toString()}
                        dataProductUrn={modifiedDataUsageRights?.dataProductUrn}
                    />
                    {!aideCompliant && <ValidationBox id="aide-non-compliant" />}
                </div>
                <FormDivider height="fit-content" className="form-button-section-white" />
                <Row style={{ justifyContent: "space-between" }}>
                    <NewStyledButton
                        isPrimary={false}
                        baseColor="#0066F5"
                        className="back-button"
                        onClick={() => changeTab('projectDescription')}
                        id='subscribe-product-request-overview-back'
                    >
                        Back
                    </NewStyledButton>
                    <NewStyledButton
                        disabled={selectedAskId === '' || currentResourceGroup === '{}' || selectedDagName === '' || !aideCompliant}
                        isPrimary
                        baseColor="#0066F5"
                        type="primary"
                        htmlType={isNewAccessGroup ? "submit" : "button"}
                        onClick={isNewAccessGroup ? finishSetup : onContinue}
                    >
                        {
                            isNewAccessGroup ? 'Create Access Group' : 'Continue'
                        }
                    </NewStyledButton >
                </Row>
                <ConfirmationModal />
            </Form>
        </div>
    );
}