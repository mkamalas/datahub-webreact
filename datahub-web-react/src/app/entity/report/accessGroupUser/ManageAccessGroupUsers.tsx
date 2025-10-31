import { SearchOutlined } from '@ant-design/icons';
import type { InputRef } from 'antd';
import { Button, Input, Space, Spin } from 'antd';
import type { ColumnType, ColumnsType } from 'antd/es/table';
import type { FilterConfirmProps } from 'antd/es/table/interface';
import React, { useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { useGetLcraReportAccessGroupUsersQuery } from '../../../../graphql/report.generated';
import { EntityType, HcdpIdentity } from '../../../../types.generated';
import { getCountryName } from '../../../dataforge/dataUsageRights/HcdpIdentityContext';
import { useGetAuthenticatedUser } from '../../../useGetAuthenticatedUser';
import { StyledTable } from '../../shared/components/styled/StyledTable';
import TabToolbar from '../../shared/components/styled/TabToolbar';
import FilterAndExportHeader from '../components/FilterAndExportHeader';
import SearchBar from '../components/SearchBar';
import useEntityRegistry from '../../../useEntityRegistry';
import { Link } from 'react-router-dom';

import {
    AccessGroupUsersColumnFilters,
    FETCH_ENTITIES_IN_SINGLE_REQUEST,
    sanitizeEnums,
    sanitizeTimestamp,
} from '../utils';
import { isContractor, isServiceAccount } from '../../../dataforge/dataUsageRights/AccessGroupManager';

const PageContainer = styled.div``;

// All of the data for Access Groups, used to populate table.
export interface AccessGroupUsersAccessGroupUsersTableData {
    urn: string;
    resourceGroup: string;
    resourceGroupId: string;
    dataAccessGroup: string;
    dataAccessGroupId: string;
    identityData: any;
    applicationID: string;
    name: string;
    msid: string;
    userType: string;
    accessGroupStatus: string;
    epochStatusDate: number;
    statusDate: string;
    country: string;
    dept: string;
    role: string;
    accessGroupHyperlink: string;
}

type ManageAccessGroupUsersProps = {
    onDataAccessGroupSelect?: (
        selectedAskId: string,
        selectedResourceGroupId: string,
        selectedResourceGroupAlias: string,
        selectedAccessGroup: string,
        selectedAccessGroupUrn: string,
        selectedIdentityData: any,
        isDagAdmin: boolean,
    ) => any;
};

type DataIndex = keyof AccessGroupUsersAccessGroupUsersTableData;

const DEFAULT_PAGE_SIZE = 10;

export const ManageAccessGroupUsers = ({ onDataAccessGroupSelect }: ManageAccessGroupUsersProps) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [searchText, setSearchText] = useState('');
    const [searchedColumn, setSearchedColumn] = useState('');
    const searchInput = useRef<InputRef>(null);

    const handleSearch = (
        selectedKeys: string[],
        confirm: (param?: FilterConfirmProps) => void,
        dataIndex: DataIndex,
    ) => {
        confirm();
        setSearchText(selectedKeys[0]);
        setSearchedColumn(dataIndex);
    };

    const handleReset = (clearFilters: () => void, confirm: (param?: FilterConfirmProps) => void) => {
        clearFilters();
        setSearchText('');
        confirm();
    };
    const entityRegistry = useEntityRegistry();

    // Implements functionality of searching within columns
    const getColumnSearchProps = (dataIndex: DataIndex): ColumnType<AccessGroupUsersAccessGroupUsersTableData> => ({
        filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters, close }) => (
            <div style={{ padding: 8 }} onKeyDown={(e) => e.stopPropagation()}>
                <Input
                    ref={searchInput}
                    placeholder={`Search ${dataIndex}`}
                    value={selectedKeys[0]}
                    onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])}
                    onPressEnter={() => handleSearch(selectedKeys as string[], confirm, dataIndex)}
                    style={{ marginBottom: 8, display: 'block' }}
                />
                <Space>
                    <Button
                        type="primary"
                        onClick={() => handleSearch(selectedKeys as string[], confirm, dataIndex)}
                        icon={<SearchOutlined />}
                        size="small"
                        style={{ width: 90 }}
                    >
                        Search
                    </Button>
                    <Button
                        onClick={() => clearFilters && handleReset(clearFilters, confirm)}
                        size="small"
                        style={{ width: 90 }}
                    >
                        Reset
                    </Button>
                    <Button
                        type="link"
                        size="small"
                        onClick={() => {
                            close();
                        }}
                    >
                        close
                    </Button>
                </Space>
            </div>
        ),
        filterIcon: (filtered: boolean) => <SearchOutlined style={{ color: filtered ? '#1677ff' : undefined }} />,
        onFilter: (value, record) =>
            record[dataIndex]
                .toString()
                .toLowerCase()
                .includes((value as string).toLowerCase()),
        onFilterDropdownOpenChange: (visible) => {
            if (visible) {
                setTimeout(() => searchInput.current?.select(), 100);
            }
        },
        render: (text) => (searchedColumn === dataIndex ? searchText : text),
    });

    const getUserType = (user: any) => {
        if (isServiceAccount(user)) {
            return 'Service Account';
        }
        if (isContractor(user)) {
            return 'Contractor';
        }
        return 'Employee';
    };

    const getUserTypeFilters = () => {
        return [
            {
                text: 'Service Account',
                value: 'Service Account',
            },
            {
                text: 'Contractor',
                value: 'Contractor',
            },
            {
                text: 'Employee',
                value: 'Employee',
            },
        ];
    }

    // Columns for the Access Group tables
    const columns: ColumnsType<AccessGroupUsersAccessGroupUsersTableData> = [
        {
            title: 'Access Group',
            dataIndex: 'dataAccessGroup',
            key: 'dataAccessGroup',
            width: 250,
            fixed: 'left',
            render: (text, record) => (
                <>
                    <Link
                        className="content-name"
                        to={entityRegistry.getEntityUrl(EntityType.HcdpIdentity, record?.identityData?.urn)}
                        target="_blank"
                        style={{ color: '#0066F5' }}
                    >
                        {record?.dataAccessGroup}
                    </Link>
                </>
            ),
            onFilter: (value, record) =>
                record.dataAccessGroup
                    .toString()
                    .toLowerCase()
                    .includes((value as string).toLowerCase()),
        },
        {
            title: 'Resource Group',
            dataIndex: 'resourceGroup',
            key: 'resourceGroup',
            width: 250,
            fixed: 'left',
            filters: [],
            onFilter: (value, record) =>
                record.resourceGroup
                    .toString()
                    .toLowerCase()
                    .includes((value as string).toLowerCase()),
        },
        {
            title: 'Application ID',
            dataIndex: 'applicationID',
            key: 'applicationID',
            width: 280,
            ...getColumnSearchProps('applicationID'),
        },
        {
            title: 'User Name',
            dataIndex: 'name',
            key: 'name',
            width: 280,
            ...getColumnSearchProps('name'),
        },
        {
            title: 'MSID',
            dataIndex: 'msid',
            key: 'msid',
            width: 280,
            ...getColumnSearchProps('msid'),
        },
        {
            title: 'User Type',
            dataIndex: 'userType',
            key: 'userType',
            width: 280,
            filters: getUserTypeFilters(),
            onFilter: (value, record) => record.userType.toString().toLowerCase() === (value as string).toLowerCase(),
        },
        {
            title: 'Access Group Status',
            dataIndex: 'accessGroupStatus',
            key: 'accessGroupStatus',
            width: 280,
            filters: [
                {
                    text: 'Approved',
                    value: 'Approved',
                },
                {
                    text: 'Pending',
                    value: 'Pending',
                },
                {
                    text: 'Rejected',
                    value: 'Rejected',
                },
                {
                    text: 'Pending Removal',
                    value: 'Pending Removal',
                },
                {
                    text: 'Removed',
                    value: 'Removed',
                },
                {
                    text: 'Inactive',
                    value: 'Inactive',
                },
                {
                    text: 'Pending Inactivity Removal',
                    value: 'Pending Inactivity Removal',
                },
            ],
            onFilter: (value, record) =>
                record.accessGroupStatus.toString().toLowerCase() === (value as string).toLowerCase(),
        },
        {
            title: 'Status Date',
            dataIndex: 'statusDate',
            key: 'statusDate',
            width: 280,
            sorter: (a, b) => a.epochStatusDate - b.epochStatusDate,
        },
        {
            title: 'Country',
            dataIndex: 'country',
            key: 'country',
            width: 280,
            filters: [],
            onFilter: (value, record) => record.country.toString().toLowerCase() === (value as string).toLowerCase(),
        },
        {
            title: 'Dept',
            dataIndex: 'dept',
            key: 'dept',
            width: 280,
            filters: [],
            onFilter: (value, record) => record.dept.toString().toLowerCase() === (value as string).toLowerCase(),
        },
        {
            title: 'Role',
            dataIndex: 'role',
            key: 'role',
            width: 280,
            filters: [
                {
                    text: 'Admin',
                    value: 'Admin',
                },
                {
                    text: 'Viewer',
                    value: 'Viewer',
                },
            ],
            onFilter: (value, record) => record.role.toString().toLowerCase() === (value as string).toLowerCase(),
        },
    ];

    const [allColumns] = useState<ColumnsType<AccessGroupUsersAccessGroupUsersTableData>>(columns);
    const [currentColumns, setCurrentColumns] =
        useState<ColumnsType<AccessGroupUsersAccessGroupUsersTableData>>(columns);
    const [modalSelectedColumns, setModalSelectedColumns] =
        useState<ColumnsType<AccessGroupUsersAccessGroupUsersTableData>>(columns);

    const [tableData, setTableData] = useState<AccessGroupUsersAccessGroupUsersTableData[]>([]);
    const [originalTableData, setOriginalTableData] = useState<AccessGroupUsersAccessGroupUsersTableData[]>([]);
    const [excelData, setExcelData] = useState<AccessGroupUsersAccessGroupUsersTableData[]>([]);

    const [loadingState, setLoadingState] = useState<{ isLoading: boolean; isFirstFetch: boolean }>({
        isLoading: false,
        isFirstFetch: true,
    });

    // Main query for fetching LCRA report data
    const { refetch } = useGetLcraReportAccessGroupUsersQuery({
        variables: {
            input: {
                types: [EntityType.HcdpIdentity],
                query: '*',
                count: 1,
            },
        },
        skip: true,
    });

    const clearColumnFilters = () => {
        setCurrentColumns((currentColumns) => {
            const newCols = currentColumns.map((col) => {
                if (col.title === columns[0].title) {
                    col.filters = [];
                } else if (col.title === columns[1].title) {
                    col.filters = [];
                } else if (col.title === columns[8].title) {
                    col.filters = [];
                } else if (col.title === columns[9].title) {
                    col.filters = [];
                }
                return col;
            });
            return newCols;
        });
    };

    useEffect(() => {
        const { rGFilter, agFilter, countryFilter, deptFilter } = AccessGroupUsersColumnFilters(tableData);
        setCurrentColumns((currentColumns) => {
            const newCols = currentColumns.map((col) => {
                if (col.title === columns[0].title) {
                    col.filters = agFilter;
                } else if (col.title === columns[1].title) {
                    col.filters = rGFilter;
                } else if (col.title === columns[8].title) {
                    col.filters = countryFilter;
                } else if (col.title === columns[9].title) {
                    col.filters = deptFilter;
                }
                return col;
            });
            return newCols;
        });
        return () => {
            clearColumnFilters();
        };
    }, [tableData]);

    // Function for refetching, recursive when dealing with large amounts of data
    let nextScrollId: string | null = null;
    const [isDone, setIsDone] = useState<boolean>(false);

    const fetchNextData = () => {
        if (loadingState.isFirstFetch) {
            setLoadingState({ isLoading: true, isFirstFetch: false });
        }
        refetch({
            input: {
                types: [EntityType.HcdpIdentity],
                query: '*',
                count: FETCH_ENTITIES_IN_SINGLE_REQUEST,
                scrollId: nextScrollId,
            },
        })
            .then((res) => {
                // Getting data from report and populating table
                const accessGroupUsersResult = res.data.scrollAcrossEntities?.searchResults;
                const data = (accessGroupUsersResult as any)?.reduce((total, result) => {
                    const entity = result.entity as HcdpIdentity;
                    const agUrl = window.location.origin + entityRegistry.getEntityUrl(EntityType.HcdpIdentity, entity.urn);
                    const members =
                        entity.members?.map((member) => {
                            return {
                                urn: entity.urn,
                                resourceGroup: entity.info?.resourceGroupAlias || entity.info?.resourceGroupId || '-',
                                resourceGroupId: entity.info?.resourceGroupId || '-',
                                dataAccessGroup: entity.info?.dataAccessGroupName || '-',
                                dataAccessGroupId: entity.dataAccessGroupId || '-',
                                applicationID: entity.info?.aideID || '-',
                                name: member?.user?.properties?.displayName || '-',
                                msid: member?.user?.username || '-',
                                userType: getUserType(member?.user) || '-',
                                identityData: entity,
                                accessGroupStatus: sanitizeEnums(member?.status || '-'),
                                epochStatusDate: member?.lastModified.time || 0,
                                statusDate: sanitizeTimestamp(member?.lastModified.time),
                                country: getCountryName(member?.user?.properties?.countryCode) || '-',
                                dept: member?.user?.properties?.departmentName || '-',
                                role: sanitizeEnums(member?.role || '-'),
                                accessGroupHyperlink: agUrl,
                            } as AccessGroupUsersAccessGroupUsersTableData;
                        }) || ([] as AccessGroupUsersAccessGroupUsersTableData[]);
                    return total.concat(members);
                }, []) as AccessGroupUsersAccessGroupUsersTableData[];
                // Set the data, filters, and refetch if more data exists
                setTableData((tableData) => tableData.concat(data));
                setExcelData((excelData) => excelData.concat(data));
                setOriginalTableData((originalTableData) => originalTableData.concat(data));
                if (res.data.scrollAcrossEntities?.nextScrollId) {
                    nextScrollId = res.data.scrollAcrossEntities?.nextScrollId;
                    fetchNextData();
                }
                else
                    setIsDone(true);
            })
            .finally(() => {
                setLoadingState({ isLoading: false, isFirstFetch: false });
            });
    };

    useEffect(() => {
        setTableData([]);
        setExcelData([]);
        fetchNextData();
    }, []);

    return (
        <PageContainer>
            <TabToolbar>
                <div />
                <SearchBar
                    placeholderText="Search in Access Group Users..."
                    originalTableData={originalTableData}
                    setUpdatedData={setTableData}
                    setUpdatedExcel={setExcelData}
                />
            </TabToolbar>

            <FilterAndExportHeader
                isModalOpen={isModalOpen}
                setIsModalOpen={setIsModalOpen}
                allColumns={allColumns}
                currentColumns={currentColumns}
                excelTableData={excelData}
                setExcelData={setExcelData}
                setCurrentColumns={setCurrentColumns}
                modalSelectedColumns={modalSelectedColumns}
                setModalSelectedColumns={setModalSelectedColumns}
                component="access_group_users"
                clearColumnFilters={clearColumnFilters}
                isDone={isDone}
            />

            {isDone ? 
                <StyledTable
                    columns={currentColumns}
                    dataSource={tableData}
                    scroll={{ x: 300 }}
                    style={{ maxWidth: 'calc(100vw - 257px)' }}
                    loading={loadingState.isLoading}
                    pagination={{
                        defaultPageSize: DEFAULT_PAGE_SIZE,
                        showTotal: (total) => `Total ${total} ${total > 1 ? 'items' : 'item'}`,
                    }}
                    onChange={(pagination, filters, sorter, extra) => {
                        setExcelData(extra.currentDataSource);
                    }}
                />
            : 
                <Spin spinning={!isDone } size="default" style={{ width: '100%', height: '100%' }}/> 
            }
        </PageContainer>
    );
};
