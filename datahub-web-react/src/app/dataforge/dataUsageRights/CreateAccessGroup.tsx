import React, { useState } from 'react';
import { PlusOutlined } from '@ant-design/icons';
import { NewAccessGroupModal } from "./NewAccessGroupSetupModal";
import { AccessGroupManagerMode, AccessGroupManager } from "./AccessGroupManager";
import { NewStyledButton } from '../../shared/styleUtils';

interface CreateAccessGroupProps {
    visible?: boolean,
    currentAskId?: any,
    resourceGroupId?: any,
    onManageDataAccessGroup?: (
        val: boolean,
        accessGroupMode: any,
        resourceGroupId: any,
        aideId: any,
        resourceGroupAlias: any,
        identityData: any,
        dataAccessGroupName: any,
    ) => any;
}

export const CreateAccessGroup = ({
    onManageDataAccessGroup, 
    currentAskId,
    resourceGroupId,
    visible
}: CreateAccessGroupProps): JSX.Element => {
    const [showCreateDialog, setshowCreateDialog] = useState(false);

    const onAccessGroupNext = (
        selectedAskId: any,
        resourceGroupId: any,
        applicationName: any,
        dataAccessGroupName: any,
        resourceGroupAlias: any,
    ) => {
        setshowCreateDialog(true);
        onManageDataAccessGroup?.(
            true,
            AccessGroupManagerMode.InitialSetup,
            resourceGroupId,
            selectedAskId,
            resourceGroupAlias,
            [],
            dataAccessGroupName,
        );
    };

    const onCreateDialogueCancel = () => {
        setshowCreateDialog(false);
    };

    const onCreateDialogueSubmit = () => {
        setshowCreateDialog(true);
    };

    return (
        <>
            <NewStyledButton
                isPrimary
                baseColor="#0066F5"
                type="link"
                className="create-access-gp-button"
                size="large"
                onClick={() => { onCreateDialogueSubmit() }}
                id='access-group-setup-new-access-group'
                disabled={!visible}
            >
                <PlusOutlined /> New Access Group
            </NewStyledButton>

            <NewAccessGroupModal
                currentAskId={currentAskId}
                resourceGroupId={resourceGroupId}
                visible={showCreateDialog}
                onCancel={onCreateDialogueCancel}
                onNext={onAccessGroupNext}
            />
        </>
    )

};