import React, { useState, useEffect } from 'react';
import { Button } from 'antd';
import { AccessGroupManagerMode } from './AccessGroupManager';
import userLogo from '../../../images/UserLogo.svg';
import { isMemberActive } from '../shared';
import { useGetSearchResultsQuery } from '../../../graphql/search.generated';
import { EntityType, HcdpIdentity } from '../../../types.generated';

interface OnChangeHandler {
    (e): void;
}

interface DataAccessGroupProps {
    onChange?: OnChangeHandler;
    value?: any;
    currentResourceGroup: string;
    updateAccessGroup: (
        currentAccessGroup:string,
    ) => any;
    currentAskId: string;
    currentUser: string;
    isResourceGroupAdminOrContributor: boolean;
    enableMultipleDAGs: boolean;
    onManageDataAccessGroup?: (
        val: boolean,
        accessGroupMode: any,
        resourceGroupId: any,
        aideId: any,
        resourceGroupAlias: any,
        identityData: any,
        dataAccessGroupName: any,
        dataAccessGroupId: any,
    ) => any;
}

const isJsonString = (str) => {
    try {
        JSON.parse(str);
    } catch (e) {
        return false;
    }
    return true;
};

const fetchResourceGroupName = (rG) => {
    const ifResourceGoupObjPresent = isJsonString(rG);
    const resGpName = ifResourceGoupObjPresent ? JSON.parse(rG).name : '';
    return resGpName;
};

export const DataAccessGroup = ({
    onChange,
    value,
    currentResourceGroup,
    updateAccessGroup,
    currentAskId,
    currentUser,
    isResourceGroupAdminOrContributor,
    enableMultipleDAGs,
    onManageDataAccessGroup,
}: DataAccessGroupProps): JSX.Element => {

    const [accessGroupMode, setAccessGroupMode] = useState<any>();
    const [resourceGroupId, setResourceGroupId] = useState<any>();
    const [dataAccessGroupName, setDataAccessGroupName] = useState<any>();
    const [dataAccessGroupId, setDataAccessGroupId] = useState<any>();
    const [aideId, setAideId] = useState<any>();
    const [resourceGroupAlias, setResourceGroupAlias] = useState<any>();
    const [identityData, setIdentityData] = useState<any>();

    const acessGpChange = (aG) => {
        onChange?.(aG);
    };

    const {
        data: accessGroupSearchData,
        loading,
        error,
    } = useGetSearchResultsQuery({
        variables: {
            input: {
                type: EntityType.HcdpIdentity,
                query: '*',
                orFilters: [{
                    and: [{
                        field: 'dataAccessGroupName',
                        values: [fetchResourceGroupName(currentResourceGroup)],
                    }],
                }],
                start: 0,
                count: 1,
            },
        },
    });


    useEffect(() => {
        const accessGroupData = accessGroupSearchData?.search?.searchResults?.map((result) => result.entity as HcdpIdentity)[0];

        if (!error && !loading) {
            const allUsers = accessGroupData?.members || [];
            const activeUsers = accessGroupData?.members
                ?.filter((member) => isMemberActive(member, true))
                ?.map((member) => member?.user?.urn);
            // check if the logged in user has an admin role for the identity or is not an admin/contributor for the resource group.
            const adminUser = accessGroupData?.members?.filter(
                (member) => isMemberActive(member, false) && member?.role === 'ADMIN' && member?.user?.urn === currentUser,
            );

            // if there are no identity members
            if (allUsers?.length === 0) {
                // check if the user is a resource group admin or contributor
                // if so, then set the mode as initial set up. If not, make the DAG view as read only.
                setAccessGroupMode(
                    isResourceGroupAdminOrContributor
                        ? AccessGroupManagerMode.InitialSetup
                        : AccessGroupManagerMode.ReadOnly,
                );
            } else {
                // if there are identity members
                // check if the user is a DAG admin.
                // if so, then set the mode as user maintenance. If not, make the DAG view as read only.
                setAccessGroupMode(
                    adminUser && adminUser.length > 0
                        ? AccessGroupManagerMode.UserMaintenance
                        : AccessGroupManagerMode.ReadOnly,
                );
            }

            const userCount = activeUsers?.filter((e, i) => activeUsers?.findIndex((a) => a === e) === i)?.length || 0;
            acessGpChange(userCount);
            setIdentityData(accessGroupData);
            setDataAccessGroupName(accessGroupData?.info?.dataAccessGroupName);
            setDataAccessGroupId(accessGroupData?.dataAccessGroupId);
            setResourceGroupId(fetchResourceGroupName(currentResourceGroup));
            setResourceGroupAlias(currentResourceGroup && JSON.parse(currentResourceGroup)?.resourceGroupAlias);
            setAideId(currentAskId && JSON.parse(currentAskId)?.name)
        }
    }, [accessGroupSearchData, loading, error, currentUser, identityData, isResourceGroupAdminOrContributor]);


    useEffect(() => {
        if (!enableMultipleDAGs) {
            setDataAccessGroupName(resourceGroupId)
        }
    }, [enableMultipleDAGs, resourceGroupId])

    useEffect(() => {
        const currentAccessGroup = JSON.stringify({
            name: resourceGroupId || '',
            dataAccessGroupId: dataAccessGroupId || '',
        })
        updateAccessGroup(currentAccessGroup);
    }, [resourceGroupId, dataAccessGroupId])

    return (
        <>
            <div className="access-group">
                <span className="accessgp-count">{`${value} Users`}</span>
                <span>
                    <Button
                        className="accessgp-btn"
                        disabled={currentResourceGroup === '' || currentResourceGroup === undefined}
                        onClick={() => {
                            onManageDataAccessGroup?.(
                                true,
                                accessGroupMode,
                                resourceGroupId || '',
                                aideId || '',
                                resourceGroupAlias || '',
                                identityData || [],
                                dataAccessGroupName || '',
                                dataAccessGroupId || '',
                            );
                        }}
                    >
                        <img className="userlogo-img" src={userLogo} alt="user-logo" />
                        {accessGroupMode !== AccessGroupManagerMode.ReadOnly && <> Manage Group </>}
                        {accessGroupMode === AccessGroupManagerMode.ReadOnly && <> View Group </>}
                    </Button>
                </span>
            </div>
        </>
    );
};
