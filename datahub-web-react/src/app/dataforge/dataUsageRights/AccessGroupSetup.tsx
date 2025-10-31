import React from 'react';
import { useLocation, useHistory } from 'react-router';
import { AccessGroupManager } from './AccessGroupManager';
import './AccessGroupManager.less';

export const AccessGroupSetup = () => {
    const { state } = useLocation();
    const history = useHistory();
    const mode = state ? state?.mode : '';
    const userData = state ? state?.userData : undefined;
    const resourceGroupId = state ? state?.resourceGroupId : '';
    const hcdpIdentityUrn = state ? state?.hcdpIdentityUrn : '';
    const aideId = state ? state?.aideId : '';
    const resourceGroupAlias = state ? state?.resourceGroupAlias : '';
    const dataAccessGroupName = state ? state?.dataAccessGroupName : '';
    const applicationName = state ? state?.applicationName : '';
    const existingSubscriptions = state ? state?.existingSubscriptions : undefined;
    const canManageUsers = state ? state?.canManageUsers : undefined;
    const validIdentityRolesToManage = state ? state?.validIdentityRolesToManage : undefined;
    const validPrmRolesToManage = state ? state?.validPrmRolesToManage : undefined;

    const onClose = () => {
        history.push(`/data-forge/datasets/myAccessGroups/${hcdpIdentityUrn}`, {
            manageUsers: canManageUsers,
            resourceGroupAlias,
            aideId,
            validIdentityRolesToManage,
            validPrmRolesToManage,
            refresh: true,
        });
    };

    const onSubmit = () => {
        history.push(`/data-forge/datasets/myAccessGroups/${hcdpIdentityUrn}`, {
            manageUsers: canManageUsers,
            resourceGroupAlias,
            aideId,
        });
    };

    const accessGroupProp = {
        onCancel: onClose,
        onSubmit,
        mode,
        dataAccessGroupId: hcdpIdentityUrn || '',
        resourceGroupId: resourceGroupId || '',
        aideId: aideId || '',
        resourceGroupAlias: resourceGroupAlias || '',
        applicationName: applicationName || '',
        hcdpIdentityData: userData?.hcdpIdentityData,
        dataAccessGroupName: dataAccessGroupName || '',
        existingSubscriptions,
    };

    return userData ? <AccessGroupManager properties={accessGroupProp} /> : <></>;
};
