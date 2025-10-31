import { Form, Input, Tooltip, Typography, Spin } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import React, { useEffect, useState } from 'react';
import styled from 'styled-components/macro';
import { SearchOutlined } from '@ant-design/icons';
import { useHistory, Link } from 'react-router-dom';
import { useGetResourceGroupsQuery } from '../../../graphql/dataPlatform.generated';
import { useAggregateAcrossEntitiesQuery } from '../../../graphql/search.generated';
import SettingsIcon from '../../../images/color-gear-icon.png';
import { EntityType, HcdpIdentity as HcdpIdentityType } from '../../../types.generated';
import { useGetAuthenticatedUser } from '../../useGetAuthenticatedUser';
import { AccessGroupManagerMode } from '../dataUsageRights/AccessGroupManager';
import '../dataUsageRights/AccessGroupManager.less';
import { NewAccessGroupModal } from '../dataUsageRights/NewAccessGroupSetupModal';
import { isMemberActive } from '../shared';
import { useGetIdentityUrns } from '../useGetUserIdentity';
import { StyledTable } from '../../entity/shared/components/styled/StyledTable';
import { NewStyledButton } from '../../shared/styleUtils';
import useEntityRegistry from '../../useEntityRegistry';
import { useGetGlobalSettingsInfoQuery } from '../../../graphql/app.generated';


const DAGHeader = styled(Typography)`
    color: #000;
    font-family: 'Graphik UHG';
    font-size: 24px;
    font-style: normal;
    font-weight: 500;
    line-height: 32px; /* 133.333% */
`;

const StyledSearchBar = styled(Input)`
    &&& {
        border: 1px solid #4B4D4F
        height: 32px;
        width: 220px;
        border-radius: 4px;
        float: right;
    }
    > .ant-input {
        font-size: 14px;
    }
`;

const Description = styled(Typography)`
    color: var(--Neutral-8, #595959);
    font-family: 'Graphik UHG';
    font-size: 12px;
    font-style: normal;
    font-weight: 400;
    line-height: 20px; /* 166.667% */
    margin-bottom: 8px;
    border-bottom: 1px solid #e6e6e6;
`;

export interface MyAccessGroupTableData {
    key: React.Key;
    identityUrn: string;
    dataAccessGroupName: string;
    dataAccessGroupId: string;
    applicationId: string;
    resourceGroupAlias: string;
    resourceGroupId: string;
    membersCount: number;
    subscriptionCount: number;
    selectedIdentityData?: any;
    accessGroupManagerMode?: AccessGroupManagerMode;
    resourcesCount?: number;
}



type MyDataAccessGroupsTabProps = {
    onSubscriptionLinkClick?: (hcdpIdentityUrn) => any;
    onDataAccessGroupSelect?: (
        selectedAskId: string,
        selectedResourceGroupId: string,
        selectedResourceGroupAlias: string,
        selectedAccessGroup: string,
        selectedAccessGroupUrn: string,
        selectedIdentityData: any,
        accessGroupManagerMode?: AccessGroupManagerMode,
    ) => any;
    dagUrn?: string;
    useContextIdentity?: boolean;
    readOnly?: boolean;
    manageUsers: boolean;
    resourceGroupAlias?: string;
    dataAccessGroupName?: string;
    aideId?: string;
    hasIdentityRolesToManage?: boolean;
    hasPrmRolesToManage?: boolean;
    profilePage?: boolean;
};

type FilterSectionProps = {
    filterText?: string;
    onFilter?: (value) => any;
};

export const DAGSearchFilter = ({ filterText, onFilter }: FilterSectionProps): JSX.Element => {
    return (
        <Form.Item>
            <StyledSearchBar
                prefix={<SearchOutlined style={{ color: '#5A81AF' }} />}
                size="large"
                style={{ width: '220px', height: '32px', border: ' 1px solid #595959' }}
                placeholder="Search in Access Group..."
                type="search"
                defaultValue={filterText}
                onChange={(val) => {
                    onFilter?.(val.target.value);
                }}
                allowClear
            />
        </Form.Item>
    );
};

export const MyDataAccessGroupsTab = ({
    onSubscriptionLinkClick,
    onDataAccessGroupSelect,
    dagUrn,
    useContextIdentity,
    readOnly,
    manageUsers,
    resourceGroupAlias,
    dataAccessGroupName,
    aideId,
    hasIdentityRolesToManage,
    hasPrmRolesToManage,
    profilePage,
}: MyDataAccessGroupsTabProps) => {
    const pageSize = 10;

    // const { Link } = Typography;

    const user = useGetAuthenticatedUser();
    const [filterText, setFilterText] = useState<string | undefined>();
    const [allDagsData, setAllDags] = useState<any>([] as HcdpIdentityType[]);
    const [currentPage, setCurrentPage] = useState(0);
    const accessGroupTableData = [] as MyAccessGroupTableData[];
    const [myAccessGroupTableData, setMyAccessGroupTableData] = useState([] as MyAccessGroupTableData[]);
    const [myAccessGroupTableDataFiltered, setMyAccessGroupTableDataFiltered] = useState([] as MyAccessGroupTableData[]);
    const [isResourceGroupAdminOrContributor, setIsResourceGroupAdminOrContributor] = useState(false);
    const history = useHistory();

    const [enableLinkedResources, setEnableLinkedResources] = useState(false);

    const {
        loading: loadingList,
        data: globalValue,
        error: errorList,
    } = useGetGlobalSettingsInfoQuery();

    useEffect(() => {
        if (!loadingList && !errorList) {
            setEnableLinkedResources(globalValue?.globalSettingsInfo?.enableLinkedResources || false)
        }
    }, [globalValue, loadingList, errorList]);

    const {
        loading: rGListLoading,
        data: RGList,
        error: rGListError,
    } = useGetResourceGroupsQuery({
        variables: {
            // Uncomment the below line for local testing
            // userUrn: 'urn:li:corpuser:mkamalas',
            userUrn: user?.corpUser?.urn,
        },
        skip: !user,
    });

    useEffect(() => {
        if (!rGListLoading && !rGListError) {
            RGList && RGList.getResourceGroups?.map((rg) => {
                if (rg?.role && (rg?.role.includes("admin") || rg?.role.includes("contributor"))) {
                    setIsResourceGroupAdminOrContributor(true);
                }
            })

        }
    }, [rGListLoading, RGList, rGListError]);

    const {
        identity: identityUrns,
        loading: loadingIdentityUrns,
        error: errorIdentityUrns,
    } = useGetIdentityUrns();

    useEffect(() => {
        const hcdpIdentities: HcdpIdentityType[] = []

        identityUrns && identityUrns.map((id) => {
            hcdpIdentities.push(
                {
                    urn: id.urn,
                    type: EntityType.HcdpIdentity,
                    dataAccessGroupId: id?.dataAccessGroupId || '',
                    resourceGroupId: id?.resourceGroupId || '',
                    resourceGroupAlias: id?.resourceGroupAlias || '',
                    members: id?.members || [],
                    info: {
                        dataAccessGroupName: id?.name || '',
                        aideID: id?.askId || '',
                        resourceGroupAlias: id?.resourceGroupAlias || '',
                    },
                    linkedResources: id?.linkedResources || []
                } as HcdpIdentityType
            )
            return hcdpIdentities;
        })
        setAllDags(hcdpIdentities)
    }, [loadingIdentityUrns, identityUrns, errorIdentityUrns])

    const identitiesForSubsciptionAggregation = identityUrns?.map((id) => id?.urn);
    const {
        loading: subscriptionDataLoading,
        data: subscriptionsData,
        error: subscriptionDataError,
    } = useAggregateAcrossEntitiesQuery({
        variables: {
            input: {
                types: [EntityType.DfSubscription],
                query: "",
                orFilters: [{
                    and: [{
                        field: 'identity',
                        values: identitiesForSubsciptionAggregation,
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

    useEffect(() => {
        if (!subscriptionDataLoading && !subscriptionDataError && !loadingIdentityUrns && !errorIdentityUrns) {
            for (let i = 0; i < allDagsData.length; i++) {

                const subCount = subscriptionsData?.aggregateAcrossEntities?.facets
                    ?.find((facet) => facet.field === 'identity')
                    ?.aggregations?.find((aggregation) => aggregation.value === `urn:li:hcdpIdentity:${allDagsData[i]?.dataAccessGroupId}`)
                    ?.count

                const activeMembersCount = allDagsData[i]?.members
                    ?.filter((member) => isMemberActive(member))?.length || 0;

                const adminUser = allDagsData[i]?.members?.filter(
                    (member) => isMemberActive(member) && member?.role === 'ADMIN' && member?.user?.urn === user?.corpUser.urn,
                );

                const resourcesCount = allDagsData[i].linkedResources?.reduce((acc, curr) => acc + curr?.resources?.length, 0)

                const allUsers = allDagsData[i]?.members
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

                accessGroupTableData.push({
                    key: i,
                    identityUrn: allDagsData[i]?.urn || '',
                    dataAccessGroupName: allDagsData[i]?.info?.dataAccessGroupName || '',
                    dataAccessGroupId: allDagsData[i]?.dataAccessGroupId || '',
                    applicationId: allDagsData[i]?.info?.aideID || '',
                    resourceGroupAlias: allDagsData[i]?.info?.resourceGroupAlias || allDagsData[i]?.resourceGroupId || '',
                    resourceGroupId: allDagsData[i]?.resourceGroupId || '',
                    membersCount: activeMembersCount || 0,
                    subscriptionCount: subCount || 0,
                    selectedIdentityData: allDagsData[i],
                    accessGroupManagerMode: accessGroupMode,
                    resourcesCount,
                });
            }

            // all DAGs fetched
            setAllDags(accessGroupTableData);

            // set all DAGs as myAccessGroupTableData
            setMyAccessGroupTableData(accessGroupTableData);

            // initially set all DAGs, no filters
            setMyAccessGroupTableDataFiltered(accessGroupTableData);
        }
    }, [subscriptionDataLoading, subscriptionsData, subscriptionDataError, loadingIdentityUrns, errorIdentityUrns]);


    const filterDAGsList = (value) => {
        if (!myAccessGroupTableData) {
            return;
        }

        if (value && value?.length > 0) {
            setFilterText(value);
            const newDataSource = myAccessGroupTableData;

            // update my-ag-data to show only the filtered results
            setMyAccessGroupTableDataFiltered(
                newDataSource.filter((mem) => JSON.stringify(mem).includes(value.toLowerCase())),
            );
        } else {
            setFilterText('');

            // set all dags fetched for empty filters
            setMyAccessGroupTableDataFiltered(myAccessGroupTableData);
        }
    };

    const uniqueResourceGroupAliases = myAccessGroupTableData && myAccessGroupTableData?.filter((e, i) => myAccessGroupTableData?.findIndex((a) => a?.resourceGroupAlias === e?.resourceGroupAlias) === i);

    const NoDataAccessGroups = (): JSX.Element => {
        return (
            <div className="informational-text-container">
                <p className="informational-text" style={{ fontFamily: '' }}>
                    <img src={SettingsIcon} alt="Manage Users" style={{ display: 'inline' }} />
                    &nbsp;&nbsp;&nbsp;&nbsp;You are not part of any Data Access Groups. Please create one or contact administrator or any existing Data Access Group.
                </p>
            </div>
        );
    };

    const entityRegistry = useEntityRegistry();
    const columns: ColumnsType<MyAccessGroupTableData> = [
        {
            title: 'Access Group',
            dataIndex: 'dataAccessGroupName',
            render: (text, record: any) => (
                <Link
                    className="content-name"
                    to={entityRegistry.getEntityUrl(EntityType.HcdpIdentity, record?.identityUrn)}
                    target="_blank"
                    style={{ color: '#0066F5' }}
                >
                    <Tooltip title={record.dataAccessGroupName} placement='topLeft'>
                        {record?.dataAccessGroupName}
                    </Tooltip>
                </Link>
            ),
        },
        {
            title: "Resource Group",
            dataIndex: "resourceGroupAlias",
            defaultFilteredValue: [], // show all by default
            filters:
                uniqueResourceGroupAliases &&
                uniqueResourceGroupAliases?.map((rec) => ({
                    text: rec?.resourceGroupAlias,
                    value: rec?.resourceGroupAlias,
                })),
            onFilter: (value: any, record) => record?.resourceGroupAlias === value,
        },
        {
            title: "Application ID",
            dataIndex: "applicationId",
        },
        {
            title: 'Members',
            dataIndex: 'membersCount',
            render: (text, record: any) => (
                <Link
                    className="content-name"
                    to={entityRegistry.getEntityUrl(EntityType.HcdpIdentity, record?.identityUrn)}
                    target="_blank"
                    style={{ color: '#0066F5' }}
                >
                    {record.membersCount}
                </Link>
            ),
        },
        {
            title: 'Subscriptions',
            dataIndex: 'subscriptionCount',
            render: (text, record: any) => (
                <Link
                    className="content-name"
                    to={`${entityRegistry.getEntityUrl(EntityType.HcdpIdentity, record?.identityUrn)}/subscriptions`}
                    target="_blank"
                    style={{ color: '#0066F5' }}
                >
                    {record.subscriptionCount}
                </Link>
            ),
        },
        ...(
            enableLinkedResources ? [{
                title: 'Linked Resources',
                dataIndex: 'resourcesCount',
                render: (text, record: any) => (
                    <Link
                        className="content-name"
                        to={`${entityRegistry.getEntityUrl(EntityType.HcdpIdentity, record?.identityUrn)}/resources`}
                        target="_blank"
                        style={{ color: '#0066F5' }}
                    >
                        {record?.resourcesCount}
                    </Link>
                ),
            }] : []
        )
    ];


    return (
        <div
            className="dag-tab"
            style={{
                width: '1430px',
                padding: '24px',
                paddingTop: '12px',
                border: '1px solid #ADC0D7',
                boxShadow: '2px 4px 8px 0px rgba(0, 0, 0, 0.15)',
                margin: '0 0 8px 0',
                minHeight: 'calc(100vh - 300px)',
            }}
        >
            {/* Header Section */}
            <div style={{ padding: '20px 20px 0 20px', marginBottom: '8px' }}>
                <DAGHeader>Access Groups</DAGHeader>
                <Description>
                    Access group in which your are Viewer or Admin. You can learn about different roles
                    <a
                        href="https://docs.hcp.uhg.com/data-catalog/data-product-subscription"
                        className="hcdp-doc-link"
                        target="_blank"
                        style={{ color: '#31629B' }} rel="noreferrer"
                    >
                        {' '}
                        here
                    </a>
                    .
                </Description>
            </div>

            {/* Buttons and filter */}
            <div style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between' }}>
                {isResourceGroupAdminOrContributor ? (
                    <NewStyledButton
                        isPrimary
                        baseColor="#0066f5"
                        className="create-new-dag-btn"
                        id="my-data-create-new-dag-button"
                        onClick={() => {
                            history.push('/data-forge/dataAccessGroups/new');
                        }}
                    >
                        Create Access Group
                    </NewStyledButton>
                ) : (
                    <span />
                )}
                <Form>
                    <DAGSearchFilter onFilter={(val) => filterDAGsList(val)} />
                </Form>
            </div>

            {/* Search Table */}
            <Spin spinning={loadingIdentityUrns || rGListLoading}>
                {myAccessGroupTableData?.length > 0 ? (
                    <StyledTable
                        loading={loadingIdentityUrns || rGListLoading}
                        columns={columns}
                        dataSource={myAccessGroupTableDataFiltered}
                        size="large"
                        pagination={{
                            simple: true,
                            pageSize,
                            current: currentPage + 1,
                            onChange: (page) => {
                                setCurrentPage(page - 1);
                            },
                        }}
                    />
                ) : (
                    !loadingIdentityUrns && !rGListLoading && !subscriptionDataLoading && myAccessGroupTableData?.length === 0 && (
                        <NoDataAccessGroups />
                    )
                )}
            </Spin>
        </div>
    );
};
