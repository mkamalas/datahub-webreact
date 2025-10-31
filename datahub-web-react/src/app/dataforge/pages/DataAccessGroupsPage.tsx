import React, { useEffect, useState } from 'react';
import { useHistory, useParams } from 'react-router';
import { useGetHcdpIdentityQuery } from '../../../graphql/hcdpIdentity.generated';
import { useGetAuthenticatedUser } from '../../useGetAuthenticatedUser';
import { AccessGroupManager, AccessGroupManagerMode, AccessRole, AccessStatus } from '../dataUsageRights/AccessGroupManager';
import './DatasetsPage.less';
import { isCurrentUserDAGAdmin } from '../shared';

export const DataAccessGroupsPage = (): JSX.Element => {
    const { dagUrn } = useParams<{ dagUrn: string }>();

    const [selectedResourceGroupId, setSelectedResourceGroupId] = useState('');
    const [selectedResourceGroupAlias, setSelectedResourceGroupAlias] = useState('');
    const [selectedDataAccessGroupName, setSelectedDataAccessGroupName] = useState('');
    const [selectedDataAccessGroupId, setSelectedDataAccessGroupId] = useState('');
    const [accessGroupManagerMode, setAccessGroupManagerMode] = useState<AccessGroupManagerMode>();
    const [selectedAccessGroupData, setSelectedAccessGroupData] = useState<any>([]);
    const [selectedApplicationId, setSelectedApplicationId] = useState('');

    const history = useHistory();
    const onAccessGroupOptionClick = () => {
        history.push('/data-forge/datasets');
    };

    const {
        data: identityData,
        loading: identityLoading,
        error: identityError,
    } = useGetHcdpIdentityQuery(
        {
            skip: !dagUrn && dagUrn == undefined,
            variables: { urn: dagUrn || '' }
        }
    );

    const user = useGetAuthenticatedUser();
    useEffect(() => {
        if (!identityError && !identityLoading && identityData) {
            const accessMode = isCurrentUserDAGAdmin(
                user?.corpUser.urn, identityData.hcdpIdentity
            ) ? AccessGroupManagerMode.UserMaintenance : AccessGroupManagerMode.ReadOnly

            setAccessGroupManagerMode(accessMode);
            setSelectedResourceGroupId(identityData.hcdpIdentity?.info?.resourceGroupId || '');
            setSelectedResourceGroupAlias(identityData.hcdpIdentity?.info?.resourceGroupAlias || '');
            setSelectedDataAccessGroupId(identityData.hcdpIdentity?.dataAccessGroupId || '');
            setSelectedApplicationId(identityData.hcdpIdentity?.info?.aideID || '');
            setSelectedDataAccessGroupName(identityData.hcdpIdentity?.info?.dataAccessGroupName || '');
            setSelectedAccessGroupData(identityData.hcdpIdentity);
        }
    }, [identityData, identityLoading, identityError])

    const accessGroupProp = {
        dataAccessGroupName: selectedDataAccessGroupName || '',
        dataAccessGroupId: selectedDataAccessGroupId || '',
        onCancel: onAccessGroupOptionClick,
        onSubmit: onAccessGroupOptionClick,
        mode: accessGroupManagerMode,
        resourceGroupId: selectedResourceGroupId || '',
        aideId: selectedApplicationId || '',
        resourceGroupAlias: selectedResourceGroupAlias || '',
        hcdpIdentityData: selectedAccessGroupData || [],
    };

    return selectedDataAccessGroupId ? <AccessGroupManager properties={accessGroupProp} /> : <></>;
};
