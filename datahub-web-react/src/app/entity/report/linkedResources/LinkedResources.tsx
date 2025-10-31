import { SearchOutlined } from "@ant-design/icons";
import { Button, Input, InputRef, Space, Spin } from "antd";
import { ColumnType, ColumnsType } from "antd/es/table";
import { FilterConfirmProps } from "antd/es/table/interface";
import { Link } from 'react-router-dom';
import { useEffect, useRef, useState } from "react";
import useEntityRegistry from "../../../useEntityRegistry";
import { EntityType, HcdpIdentity } from "../../../../types.generated";
import { useGetLcraReportLinkedResourceQuery } from "../../../../graphql/report.generated";
import styled from "styled-components";
import TabToolbar from "../../shared/components/styled/TabToolbar";
import SearchBar from '../components/SearchBar';
import FilterAndExportHeader from '../components/FilterAndExportHeader';

export interface LinkedResourcesTableData {
    identityData: any;
    dataAccessGroup: string;
    platform: string;
    instance: string;
    linkedResource: string;
    linkedResourceHyperlink: string;
}

import {
    FETCH_ENTITIES_IN_SINGLE_REQUEST,
    LinkedResourcesColumnFilters,
} from '../utils';
import { StyledTable } from "../../shared/components/styled/StyledTable";

const PageContainer = styled.div``;


type DataIndex = keyof LinkedResourcesTableData;

const DEFAULT_PAGE_SIZE = 10;

export const ManageLinkedResources = () => {
    const [isModalOpen, setIsModalOpen] = useState(false);

    const [searchText, setSearchText] = useState('');
    const [searchedColumn, setSearchedColumn] = useState('');
    const searchInput = useRef<InputRef>(null);
    const entityRegistry = useEntityRegistry();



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

    // Columns for the Linked Resource table
    const columns: ColumnsType<LinkedResourcesTableData> = [
        {
            title: 'Linked Resource',
            dataIndex: 'linkedResource',
            key: 'linkedResource',
            width: 180,
            fixed: 'left',
        },
        {
            title: 'Access Group',
            dataIndex: 'dataAccessGroup',
            key: 'dataAccessGroup',
            width: 250,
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
            title: 'Platform',
            dataIndex: 'platform',
            key: 'platform',
            width: 180,
            filters: [],
            onFilter: (value, record) =>
                record.platform
                    .toString()
                    .toLowerCase()
                    .includes((value as string).toLowerCase()),
        },
        {
            title: 'Instance',
            dataIndex: 'instance',
            key: 'instance',
            width: 180,
            filters: [],
            onFilter: (value, record) =>
                record.instance
                    .toString()
                    .toLowerCase()
                    .includes((value as string).toLowerCase()),
        }
    ];

    const [loadingState, setLoadingState] = useState<{ isLoading: boolean; isFirstFetch: boolean }>({
        isLoading: false,
        isFirstFetch: true,
    });
    const [tableData, setTableData] = useState<LinkedResourcesTableData[]>([]);
    const [originalTableData, setOriginalTableData] = useState<LinkedResourcesTableData[]>([]);
    const [excelData, setExcelData] = useState<LinkedResourcesTableData[]>([]);
    const [isDone, setIsDone] = useState<boolean>(false);

    const [allColumns] = useState<ColumnsType<LinkedResourcesTableData>>(columns);
    const [currentColumns, setCurrentColumns] =
        useState<ColumnsType<LinkedResourcesTableData>>(columns);
    const [modalSelectedColumns, setModalSelectedColumns] =
        useState<ColumnsType<LinkedResourcesTableData>>(columns);


    const clearColumnFilters = () => {
        setCurrentColumns((currentColumns) => {
            const newCols = currentColumns.map((col) => {
                if (col.title === columns[1].title) {
                    col.filters = [];
                } else if (col.title === columns[2].title) {
                    col.filters = [];
                } else if (col.title === columns[3].title) {
                    col.filters = [];
                }
                return col;
            });
            return newCols;
        });
    };

    useEffect(() => {
        const { agFilter, platformFilter, instanceFilter } = LinkedResourcesColumnFilters(tableData);
        setCurrentColumns((currentColumns) => {
            const newCols = currentColumns.map((col) => {
                if (col.title === columns[1].title) {
                    col.filters = agFilter;
                } else if (col.title === columns[2].title) {
                    col.filters = platformFilter;
                } else if (col.title === columns[3].title) {
                    col.filters = instanceFilter;
                }
                return col;
            });
            return newCols;
        });
        return () => {
            clearColumnFilters();
        };
    }, [tableData]);

    const getLinkedResourceDetails = (linkedResources: any) => {
        const details = linkedResources?.flatMap((linkedResource) => {
            const platform = linkedResource?.platformInstance?.platform?.name || '-';
            const instance = linkedResource?.platformInstance?.instanceId || '-';
            const resources = linkedResource?.resources || ['-'];

            return resources.map((resource) => ({
                platform,
                instance,
                linkedResource: resource || '-',
            }));
        }) || [];
        return details;
    };

    // Main query for fetching LCRA report data
    const { refetch } = useGetLcraReportLinkedResourceQuery({
        variables: {
            input: {
                types: [EntityType.HcdpIdentity],
                query: '*',
                count: 1,
            },
        },
        skip: true,
    });

    let nextScrollId: string | null = null;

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
                    const lrUrl = window.location.origin + entityRegistry.getEntityUrl(EntityType.HcdpIdentity, entity.urn) + '/resources';
                    const linkedResourcesDetails = getLinkedResourceDetails(entity?.linkedResources);
                    const resources =
                        linkedResourcesDetails?.map((resource) => {
                            return {
                                identityData: entity,
                                dataAccessGroup: entity.info?.dataAccessGroupName || '-',
                                platform: resource.platform || '-',
                                instance: resource.instance || '-',
                                linkedResource: resource.linkedResource.linkedResourceName || '-',
                                linkedResourceHyperlink: lrUrl,
                            } as LinkedResourcesTableData;
                        }) || ([] as LinkedResourcesTableData[]);
                    return total.concat(resources);
                }, []) as LinkedResourcesTableData[];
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
                    placeholderText="Search in Linked Resources..."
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
                component="linked_resources"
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
                <Spin spinning={!isDone} size="default" style={{ width: '100%', height: '100%' }} />
            }
        </PageContainer>
    );

}