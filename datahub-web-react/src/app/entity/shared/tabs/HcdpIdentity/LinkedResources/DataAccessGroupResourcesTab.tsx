import { useEffect, useState } from "react";
import { useHistory } from "react-router-dom";
import { message, notification } from "antd";
import { useApolloClient } from "@apollo/client";
import { LinkedResourceRec, LinkedResourcesSelector } from "../../../../../dataforge/dataUsageRights/LinkedResourcesSelector";
import { useGetAideAccount } from "../../../../../dataforge/useGetAideAccount";
import { NewStyledButton, ResourceDisclaimer } from "../../../../../shared/styleUtils";
import { ConfirmationModal, openCompletionNotification, submit, validateAdmins } from "../../../../../dataforge/dataUsageRights/DataAccessGroupRegistrationPage";
import { useUpdateHcdpIdentityMutation } from "../../../../../../graphql/hcdpIdentity.generated";
import { groupLinkedResources } from "../../../../../dataforge/shared";
import { AccessGroupManagerMode, AccessRole, AccessStatus } from "../../../../../dataforge/dataUsageRights/AccessGroupManager";
import { useGetAuthenticatedUser } from "../../../../../useGetAuthenticatedUser";
import { EditOutlined } from "@ant-design/icons";
import LinkedResourceSelectorModal from "../../../../../dataforge/dataUsageRights/LinkedResourceSelectorModal";
import { set } from "js-cookie";

export const DataAccessGroupResourcesTab = ({ properties }: { properties?: any }): JSX.Element => {
    const {
        mode,
        urn,
        aideId = '',
        dataAccessGroupId,
        dataAccessGroupName,
        userData,
        allowedRole
    } = properties;

    const client = useApolloClient();

    const [saving, setSaving] = useState(false);
    const [aideCompliant, setAideCompliance] = useState(true);
    const [linkedResources, setLinkedResources] = useState<LinkedResourceRec[]>([]);
    const [changesExist, setChangesExist] = useState(false);
    const [linkedResourcesModal, setLinkedResourcesModal] = useState(false);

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
        if (!loadingAide && !aideError) {
            setAideCompliance(isAideCompliant);
        }
    }, [loadingAide, aideError, glossaryData, isAideCompliant]);

    const [confirmationModalVisible, setConfirmationModalVisible] = useState(false);

    const finishSetup = (ud) => {
        const admins = validateAdmins(userData);
        if (!admins) {
            message.error('Minimum of 2 Admins are required to create an Access Group.');
            return;
        }
        setLinkedResourcesModal(ud);
        setConfirmationModalVisible(true);
    };

    const history = useHistory();

    const handleCompletetionNotificationClose = () => {
        notification.destroy();
        history.go(0)
    }

    const [updateHcdpIdentity] = useUpdateHcdpIdentityMutation();
    const updateAccessGroupLinkedResources = async (members?, resources?) => {
        await updateHcdpIdentity({
            variables: {
                urn,
                input: {
                    members: [],
                    linkedResources: groupLinkedResources(resources),
                },
            },
        });

        openCompletionNotification({
            changeType: 'resources',
            mode,
            handleCompletetionNotificationClose,
            dataAccessGroupName
        });
    };

    const user = useGetAuthenticatedUser();
    const [isModalVisible, setIsModalVisible] = useState(false);
    const [editingKey, setEditingKey] = useState('');

	const showModal = () => {
		setIsModalVisible(true);
	};

	const handleCloseModal = () => {
		setIsModalVisible(false);
	};
    function isUserApprovedAdmin(user, userList) {
		return userList?.some(
			(member) =>
				member?.user?.associatedUrn === user?.corpUser?.urn &&
				member?.role === AccessRole.Admin &&
				member?.status === AccessStatus.Approved
		);
	}

    const modalProperties = {
		isVisible: isModalVisible,
		onClose: handleCloseModal,
        setLinkedResourcesModalChanges: setChangesExist,
        setLinkedResourcesModal: setLinkedResourcesModal,
        linkedResourcesModal: linkedResourcesModal,
        mode: mode,
        urn: urn,
		aideCompliant: {aideCompliant}, 
		dataAccessGroupId: {dataAccessGroupId}, 
        dataAccessGroupName: {dataAccessGroupName},
		userData: {userData},
		allowedRole: {allowedRole}
	  };

    return (
        <div className="wrapper" style={{ padding: "20px 5px" }}>
            <div className="inner-wrapper">
                <ResourceDisclaimer>
                By including a linked resource, users of the resource can connect to data that has been authorized through a subscription to a data product.<br />
                Be sure to select the correct platform instance. Choosing the incorrect platform instance can lead to undesirable behavior. Use only supported naming patterns to avoid provisioning errors. Learn more and view supported patterns in the <a href="https://docs.hcp.uhg.com/data-catalog/linking-resources-for-data-subscriptions" target="_blank" rel="noreferrer">HCP Data Catalog Docs</a>.
                </ResourceDisclaimer>
                {
                    (allowedRole !== AccessRole.None || isUserApprovedAdmin(user, userData)) && aideCompliant &&
                    <>
                        <NewStyledButton
                            disabled={editingKey !== '' || (allowedRole === AccessRole.None && !isUserApprovedAdmin(user, userData))}
                            isPrimary
                            baseColor="#0066F5"
                            onClick={showModal}
                            id="access-grp-members-tab-edit-resources-btn"
                        >
                            <EditOutlined style={{ fontSize: '16px' }} />
                            Edit Resources
                        </NewStyledButton>
                        <LinkedResourceSelectorModal properties={modalProperties} finishSetup={finishSetup}/>
                    </>
				}
                <LinkedResourcesSelector
                    hideAddResource={true}
                    userData={userData}
                    allowedRole={allowedRole}
                    linkedResources={linkedResources}
                    setLinkedResources={setLinkedResources}
                    dataAccessGroupId={dataAccessGroupId}
                    setLinkedResourcesChanges={setChangesExist}
                    aideCompliant={aideCompliant}
                    isProfileAccessGroupPage={true}
                    linkedResourcesChanges={changesExist}
                />
            </div>
            {
                changesExist &&
                <ConfirmationModal
                    mode={mode}
                    confirmationModalVisible={confirmationModalVisible}
                    setConfirmationModalVisible={setConfirmationModalVisible}
                    submit={() => submit({
                        mode,
                        client,
                        userData,
                        dataAccessGroupName,
                        setSaving,
                        updateAccessGroup: updateAccessGroupLinkedResources,
                        resources: linkedResourcesModal
                    })}
                />
            }
        </div>
    );
};
