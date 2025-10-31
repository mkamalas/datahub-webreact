import { useEffect, useState } from "react";
import { ConfirmationModal, UserSelection, openCompletionNotification, submit, validateAdmins } from "../../../../../dataforge/dataUsageRights/DataAccessGroupRegistrationPage";
import { useGetAideAccount } from "../../../../../dataforge/useGetAideAccount";
import { AccessGroupManager, AccessGroupManagerMode, AccessRole } from "../../../../../dataforge/dataUsageRights/AccessGroupManager";
import { NewStyledButton } from "../../../../../shared/styleUtils";
import { useApolloClient } from "@apollo/client";
import { useUpdateHcdpIdentityMutation } from "../../../../../../graphql/hcdpIdentity.generated";
import { message, notification } from "antd";
import { useHistory } from "react-router-dom";
import { MembersSelectorModal } from "../../../../../dataforge/dataUsageRights/MembersSelectorModal";

export const DataAccessGroupMembersTab = ({ properties }: { properties?: any }): JSX.Element => {
    const {
        urn,
        dataAccessGroupName,
        aideId = '',
        dataAccessGroupId,
        resourceGroupId,
        resourceGroupAlias,
        hcdpIdentityData,
        loading,
        mode,
        hideActionsColumn,
    } = properties;

    const client = useApolloClient();

    const [saving, setSaving] = useState(false);
    const [userChangesExist, setUserChanges] = useState(false);
    const [userData, setUserData] = useState<any>(null);
    const [aideCompliant, setAideCompliance] = useState(true);
    const [allowedRole, setAllowedRole] = useState<AccessRole>(AccessRole.None);

    const { glossaryData, isAideCompliant, loadingAide, aideError } = useGetAideAccount(
        aideId || '',
        !aideId,
    );

    const [updatedUserData, setUpdatedUserData] = useState<any>(null);

    useEffect(() => {
        if (!loadingAide && !aideError) {
            setAideCompliance(isAideCompliant);
        }
    }, [loadingAide, aideError, glossaryData, isAideCompliant]);

    const [confirmationModalVisible, setConfirmationModalVisible] = useState(false);

    const finishSetup = (ud) => {
        const admins = validateAdmins(ud);
        if (!admins) {
            message.error('Minimum of 2 Admins are required to create an Access Group.');
            return;
        }
        setUpdatedUserData(ud);
        setConfirmationModalVisible(true);
    };
    const [isModalVisible, setIsModalVisible] = useState(false);

    const history = useHistory();

    const handleCompletetionNotificationClose = () => {
        notification.destroy();
        history.go(0)
    }
    const handleCloseModal = () => {
        setIsModalVisible(false);
        setUserChanges(false);
    };

    const [updateHcdpIdentity] = useUpdateHcdpIdentityMutation();
    const updateAccessGroupUsers = async (members?) => {
        await updateHcdpIdentity({
            variables: {
                urn,
                input: {
                    members,
                },
            },
        });

        openCompletionNotification({
            mode,
            handleCompletetionNotificationClose,
            dataAccessGroupName
        });
    };

    return (
        <div className="wrapper" style={{ padding: "20px 5px" }}>
            <div className="inner-wrapper">
                <UserSelection
                    properties={properties}
                    setUserChanges={setUserChanges}
                    userChanges={userChangesExist}
                    userData={userData}
                    setUserData={setUserData}
                    aideCompliant={aideCompliant}
                    allowedRole={allowedRole}
                    setAllowedRole={setAllowedRole}
                    hideAddMember={false}
                    isProfileAccessGroupPage={true}
                    setIsModalVisible={setIsModalVisible}
                    hideActionsColumn={hideActionsColumn}
                />
            </div>
            <MembersSelectorModal
                visible={isModalVisible}
                properties={properties}
                finishSetup={(ud) => finishSetup && finishSetup(ud)}
                userData={updatedUserData}
                setUserData={setUpdatedUserData}
                setUserChanges={setUserChanges}
                userChanges={userChangesExist}
                aideCompliant={aideCompliant}
                allowedRole={allowedRole}
                setAllowedRole={setAllowedRole}
                onCancel={handleCloseModal}
            />
            {
                userChangesExist &&
                <ConfirmationModal
                    mode={mode}
                    confirmationModalVisible={confirmationModalVisible}
                    setConfirmationModalVisible={setConfirmationModalVisible}
                    submit={() => submit({
                        mode,
                        client,
                        userData: updatedUserData,
                        dataAccessGroupName,
                        setSaving,
                        updateAccessGroup: updateAccessGroupUsers
                    })}
                />
            }

        </div>
    );
};