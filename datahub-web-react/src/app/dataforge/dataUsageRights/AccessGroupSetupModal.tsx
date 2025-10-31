import { Modal } from 'antd';
import React from 'react';
import { AccessGroupManager, AccessGroupManagerMode } from './AccessGroupManager';
import './AccessGroupManager.less';

type Props = {
    resourceGroupId?: string;
    resourceGroupAlias?: string;
    dataAccessGroupName?: string;
    dataAccessGroupId?: string;
    aideId?: string;
    visible: boolean;
    onClose: () => void;
    onSubmit?: () => void;
    mode: AccessGroupManagerMode;
    userData?: any;
    loading?: boolean;
    existingSubscriptions?: any;
    existingSubscriptionsLoading?: any;
    existingSubscriptionsError?: any;
};

export const AccessGroupSetupModal = ({
    resourceGroupId,
    resourceGroupAlias,
    dataAccessGroupName,
    dataAccessGroupId,
    aideId,
    visible,
    onClose,
    onSubmit,
    mode,
    userData,
    loading,
    existingSubscriptions,
    existingSubscriptionsLoading,
    existingSubscriptionsError,
}: Props) => {
    let title = '';
    switch (mode) {
        case AccessGroupManagerMode.InitialSetup:
            title = 'Access group manager (INITIAL SETUP)';
            break;
        case AccessGroupManagerMode.UserMaintenance:
            title = 'Access group manager';
            break;
        case AccessGroupManagerMode.ReadOnly:
            title = 'View access group';
            break;
        default:
            title = 'Access group manager';
            break;
    }

    const accessGroupProp = {
        onCancel: onClose,
        onSubmit,
        mode,
        resourceGroupId: resourceGroupId || '',
        aideId: aideId || '',
        resourceGroupAlias: resourceGroupAlias || '',
        hcdpIdentityData: userData?.hcdpIdentityData,
        loading,
        dataAccessGroupName: dataAccessGroupName || '',
        existingSubscriptions,
        dataAccessGroupId: dataAccessGroupId || '',
    };
    
    return (
        <Modal
            title={title}
            visible={visible}
            closable
            className="AccessGroupManager"
            okButtonProps={{ hidden: true }}
            cancelButtonProps={{ hidden: true }}
            onCancel={onClose}
            destroyOnClose
            maskClosable={false}
        >
            <AccessGroupManager properties={accessGroupProp} />
        </Modal>
    );
};
