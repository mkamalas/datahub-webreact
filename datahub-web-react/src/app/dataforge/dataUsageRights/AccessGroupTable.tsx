import React, { useState, useEffect } from 'react';
import { Button, Table } from 'antd';
import { useLocation } from 'react-router-dom';
import type { ColumnsType } from 'antd/es/table';
import { EditOutlined } from '@ant-design/icons';
import { useGetSearchResultsQuery, useAggregateAcrossEntitiesQuery } from '../../../graphql/search.generated';
import { EntityType, HcdpIdentity } from '../../../types.generated';
import { CreateAccessGroup } from './CreateAccessGroup';
import { isMemberActive } from '../shared';
import { AccessGroupManagerMode } from './AccessGroupManager';
import { GetHcdpIdentityQuery } from '../../../graphql/hcdpIdentity.generated';
import ViewIcon from '../../../images/ViewIcon.svg'


interface AccessGroupTableProps {
    currentResourceGroup: string;
    currentAccessGroup: string;
    originalAccessGroup: string;
    updateAccessGroup: (
        currentAccessGroup: string,
    ) => any;
    currentAskId: string;
    currentUser: string;
    isResourceGroupAdminOrContributor: boolean;
    onManageDataAccessGroup?: (
        val: boolean,
        accessGroupMode: any,
        resourceGroupId: any,
        aideId: any,
        resourceGroupAlias: any,
        identityData: any,
        dataAccessGroupName: any,
        dataAccessGroupId?: any,
    ) => any;
    onRowSelection: (newAccessGroup: string) => void;
    readOnly?: boolean;
    visible?: boolean;
}

export interface AccessGroupTableData {
    key: React.Key;
    dataAccessGroupName: string;
    membersCount: number;
    subscriptionCount: number;
    actions: any;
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

export const AccessGroupTable = ({
    currentResourceGroup,
    currentAccessGroup,
    originalAccessGroup,
    updateAccessGroup,
    onManageDataAccessGroup,
    onRowSelection,
    currentAskId,
    currentUser,
    isResourceGroupAdminOrContributor,
    readOnly,
    visible,
}: AccessGroupTableProps): JSX.Element => {
    useEffect(() => {
        if (!readOnly) {
            const currentAccessGroup = JSON.stringify({
                name: '',
                dataAccessGroupId: '',
            })
            updateAccessGroup(currentAccessGroup);
        }
    }, [currentResourceGroup])

    const aGTData = [] as AccessGroupTableData[];
    const [accessGroupTableData, setAccessGroupTableData] = useState([] as AccessGroupTableData[]);
    const pageSize = 10;
    const [currentPage, setCurrentPage] = useState(0);
    const [refreshed, setRefreshed] = useState(false);
    const [rowSelected, setRowSelected] = useState(false);
    const {
        loading: loadingDAGList,
        data: DAGList,
        error: errorDAGList,
        refetch,
    } = useGetSearchResultsQuery({
        variables: {
            input: {
                type: EntityType.HcdpIdentity,
                query: "",
                orFilters: [{
                    and: [{
                        field: 'resourceGroupId',
                        values: [fetchResourceGroupName(currentResourceGroup) || ''],
                    }]
                }],
                start: currentPage * pageSize,
                count: pageSize,
            },
        },
    });

    const location = useLocation();

    if (location?.state?.refresh && !refreshed) {
        setTimeout(() => {
            refetch?.();
            setRefreshed(true);
        }, 2000);
    }

    const allDAGInfo: HcdpIdentity[] = [];
    if (!loadingDAGList && DAGList?.search && !errorDAGList) {
        DAGList.search?.searchResults?.map((id) => {
            allDAGInfo.push(id?.entity as HcdpIdentity);
            return allDAGInfo;
        });
    }

    useEffect(() => {
        setSelectedRowKeys([])
        setRowSelected(false);
    }, [currentResourceGroup, currentAskId]);


    useEffect(() => {
        if (originalAccessGroup.length > 0) {
            setRowSelected(false);
            setSelectedRowKeys([]);
            updateAccessGroup(originalAccessGroup);
        }
    }, [originalAccessGroup])

    const values = fetchValues(allDAGInfo);
    const {
        loading: loadingList,
        data: DList,
        error: errorist,
    } = useAggregateAcrossEntitiesQuery({
        variables: {
            input: {
                types: [EntityType.DfSubscription],
                query: "",
                orFilters: [{
                    and: [{
                        field: 'identity',
                        values,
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

    const columns: ColumnsType<AccessGroupTableData> = [
        {
            title: 'Access Group',
            dataIndex: 'dataAccessGroupName',
        },
        {
            title: 'Approved Members',
            dataIndex: 'membersCount',
        },
        {
            title: 'Active Subscriptions',
            dataIndex: 'subscriptionCount', // TO DO: need to add link to subscription page with filter
        },
        {
            title: 'Actions',
            dataIndex: 'actions',
        },
    ];

    useEffect(() => {
        if (!loadingList && !errorist && !loadingDAGList && !errorDAGList) {
            for (let i = 0; i < allDAGInfo.length; i++) {
                const subCount = DList?.aggregateAcrossEntities?.facets
                    ?.find((facet) => facet.field === 'identity')
                    ?.aggregations?.find((aggregation) => aggregation.value === `urn:li:hcdpIdentity:${  allDAGInfo[i]?.dataAccessGroupId}`)
                    ?.count

                const activeMemebersCount = allDAGInfo[i]?.members
                    ?.filter((member) => isMemberActive(member))?.length || 0;
                const adminUser = allDAGInfo[i]?.members?.filter(
                    (member) => isMemberActive(member, false) && member?.role === 'ADMIN' && member?.user?.urn === currentUser,
                );
                const identityData = allDAGInfo[i] as GetHcdpIdentityQuery['hcdpIdentity']
                const allUsers = allDAGInfo[i]?.members
                // if there are no identity members
                let accessGroupMode = AccessGroupManagerMode.InitialSetup;
                if (allUsers?.length === 0) {
                    // check if the user is a resource group admin or contributor
                    // if so, then set the mode as initial set up. If not, make the DAG view as read only.
                    accessGroupMode =
                        isResourceGroupAdminOrContributor
                            ? AccessGroupManagerMode.InitialSetup
                            : AccessGroupManagerMode.ReadOnly;
                } else {
                    // if there are identity members
                    // check if the user is a DAG admin.
                    // if so, then set the mode as user maintenance. If not, make the DAG view as read only.
                    accessGroupMode =
                        adminUser && adminUser.length > 0
                            ? AccessGroupManagerMode.UserMaintenance
                            : AccessGroupManagerMode.ReadOnly;
                }
                aGTData.push({
                    key: i,
                    dataAccessGroupName: allDAGInfo[i]?.info?.dataAccessGroupName || '',
                    membersCount: activeMemebersCount || 0,
                    subscriptionCount: subCount || 0,
                    actions: !readOnly ? <Button className="accessgp-btn" type="link" onClick={() => {
                        onManageDataAccessGroup?.(
                            true,
                            accessGroupMode,
                            fetchResourceGroupName(currentResourceGroup) || '',
                            currentAskId && JSON.parse(currentAskId)?.name,
                            (currentResourceGroup && JSON.parse(currentResourceGroup)?.resourceGroupAlias) || '',
                            identityData,
                            allDAGInfo[i]?.info?.dataAccessGroupName || '',
                            allDAGInfo[i]?.dataAccessGroupId || '',
                        );
                    }}>
                        {accessGroupMode !== AccessGroupManagerMode.ReadOnly && 
                            <span style={{color: 'rgba(0, 102, 245, 1)'}}> <EditOutlined/> Manage</span>}
                        {accessGroupMode === AccessGroupManagerMode.ReadOnly && 
                            <span style={{color: 'rgba(0, 102, 245, 1)', display:"flex"}}> <img src={ViewIcon} alt="user-logo" />&nbsp;View</span>}
                    </Button> :
                        <Button className="accessgp-btn" type="link">
                            {accessGroupMode !== AccessGroupManagerMode.ReadOnly && <> Manage </>}
                            {accessGroupMode === AccessGroupManagerMode.ReadOnly && <> View </>}
                        </Button>
                });
            }
        }
        setAccessGroupTableData(aGTData);
    }, [DAGList, loadingDAGList, errorDAGList, DList, loadingList, errorist]);

    const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);

    const onSelectChange = (newSelectedRowKeys: React.Key[]) => {
        setSelectedRowKeys(newSelectedRowKeys);
        currentAccessGroup = JSON.stringify({
            name: allDAGInfo[newSelectedRowKeys[0]]?.info?.dataAccessGroupName || '',
            dataAccessGroupId: allDAGInfo[newSelectedRowKeys[0]]?.dataAccessGroupId || '',
        }),
            onRowSelection(currentAccessGroup);
    };

    useEffect(() => {
        if (readOnly && !rowSelected && allDAGInfo?.length > 0 && currentAccessGroup.length > 0) {
            setRowSelected(true);

            for (let i = 0; i < allDAGInfo.length; i++) {
                if (allDAGInfo[i]?.info?.dataAccessGroupName === JSON.parse(currentAccessGroup)?.name) {
                    setSelectedRowKeys([i]);
                }
            }
        } else if (!rowSelected && allDAGInfo?.length > 0 && currentAccessGroup.length > 0) {
            for (let i = 0; i < allDAGInfo.length; i++) {
                if (allDAGInfo[i]?.info?.dataAccessGroupName === JSON.parse(currentAccessGroup)?.name) {
                    setRowSelected(true);
                    setSelectedRowKeys([i]);
                }
            }
        }
    }, [allDAGInfo]);

    const rowSelection = {
        selectedRowKeys,
        onChange: onSelectChange,
        preserveSelectedRowKeys: false,
    };

    return (
        <div className="wrapper">
            <Table
                className="access-group-table"
                loading={loadingDAGList || loadingList}
                columns={columns}
                dataSource={accessGroupTableData}
                locale={{
                    emptyText: 'Please create an Access Group.',
                }}
                rowSelection={{
                    type: 'radio',
                    ...rowSelection,
                    getCheckboxProps: () => ({
                        disabled: readOnly,
                    }),
                }}
                pagination={{
                    simple: true,
                    pageSize,
                    current: currentPage + 1,
                    total: DAGList?.search?.total || 0,
                    onChange: (page) => {
                        setCurrentPage(page - 1);
                    },
                }}
            />
            {
                isResourceGroupAdminOrContributor ? 
                    <CreateAccessGroup
                        visible={visible}
                        onManageDataAccessGroup={onManageDataAccessGroup} 
                        currentAskId={currentAskId} 
                        resourceGroupId={currentResourceGroup} 
                    /> : <></>
            }
        </div>
    );
};
function fetchValues(allDAGInfo: HcdpIdentity[]): string[] {
    const values: string[] = [];
    for (const element of allDAGInfo) {
        values.push(`urn:li:hcdpIdentity:${  element?.dataAccessGroupId}` || '');
    }
    return values
}
