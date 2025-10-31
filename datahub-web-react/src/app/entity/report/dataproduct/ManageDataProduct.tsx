import { SearchOutlined } from '@ant-design/icons';
import type { InputRef } from 'antd';
import { Button, Card, Input, message, Space, Spin } from 'antd';
import type { ColumnType, ColumnsType } from 'antd/es/table';
import type { FilterConfirmProps } from 'antd/es/table/interface';
import moment from 'moment';
import React, { useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { useGetLcraReportQuery } from '../../../../graphql/report.generated';
import Icon from '../../../../images/Icon.png';
import { CorpUser, EntityType } from '../../../../types.generated';
import TabToolbar from "../../shared/components/styled/TabToolbar";
import { useGetAuthenticatedUserAndState } from '../../../useGetAuthenticatedUser';
import { StyledTable } from '../../shared/components/styled/StyledTable';
import FilterAndExportHeader from '../components/FilterAndExportHeader';
import SearchBar from '../components/SearchBar';
import '../report.less';
import {
    DataProductsColumnFilters,
    FETCH_ENTITIES_IN_SINGLE_REQUEST,
    filterUniqueReport,
    sanitizeEnums,
    sanitizeTimestamp,
} from '../utils';

const SourceContainer = styled.div``;

const PageContainer = styled.span`
    width: 100%;
`;

// All of the data for Data Products, used to populate table
export interface DataProductsTableData {
    urn: string;
    name: string;
    nameHyperlink: string;
    briefDescription: string;
    submissionDate: string;
    epochSubmissionDate: number;
    status: string;
    statusHyperlink: string;
    visibility: string;
    platform: string;
    instance: string;
    daysPending: number;
    domains: string;
    productOwners: string;
    lineOfBusiness: string;
    applicationId: string;
    population: string;
    dataRestrictions: string;
    classifications: string;
    glossaryTerms: string;
    tags: string;
    totalChangeRequests: number;
    activeSubscriptions: number;
    epochDecisionDate: number;
    decisionDate: string;
    governanceApprovers: string;
    deniedBy: string;
    denialReason: string;
}

type DataIndex = keyof DataProductsTableData;

const DEFAULT_PAGE_SIZE = 10;

export const ManageDataProduct = () => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [searchColumnText, setSearchColumnText] = useState('');
    const [searchedColumn, setSearchedColumn] = useState('');
    const searchColumnInput = useRef<InputRef>(null);
    const { data: authMe, loading: userLoading } = useGetAuthenticatedUserAndState();
    const testing = (authMe && authMe.platformPrivileges.enableTestingPackage) || false;
    const [showMore, setShowMore] = useState(false);

    const handleSearch = (
        selectedKeys: string[],
        confirm: (param?: FilterConfirmProps) => void,
        dataIndex: DataIndex,
    ) => {
        confirm();
        setSearchColumnText(selectedKeys[0]);
        setSearchedColumn(dataIndex);
    };

    const handleReset = (clearFilters: () => void, confirm: (param?: FilterConfirmProps) => void) => {
        clearFilters();
        setSearchColumnText('');
        confirm();
    };

    // Implements functionality for searching within columns
    const getColumnSearchProps = (dataIndex: DataIndex): ColumnType<DataProductsTableData> => ({
        filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters, close }) => (
            <div style={{ padding: 8 }} onKeyDown={(e) => e.stopPropagation()}>
                <Input
                    ref={searchColumnInput}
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
                setTimeout(() => searchColumnInput.current?.select(), 100);
            }
        },
        render: (text, record) => {
            {
                if (searchedColumn === dataIndex && dataIndex === 'name') {
                    return (
                        <a href={record.nameHyperlink} target="__blank" style={{ color: '#0066F5' }}>
                            {searchColumnText}
                        </a>
                    );
                } if (searchedColumn !== dataIndex && dataIndex === 'name') {
                    return (
                        <a href={record.nameHyperlink} target="__blank" style={{ color: '#0066F5' }}>
                            {text}
                        </a>
                    );
                } if (searchedColumn === dataIndex) {
                    return searchColumnText;
                } 
                    return text;
                
            }
        },
    });

    // Columns for the Data Product table
    const columns: ColumnsType<DataProductsTableData> = [
        {
            title: 'Product Name',
            dataIndex: 'name',
            key: 'name',
            width: 220,
            fixed: 'left',
            render: (text, record) => (
                <a href={record.nameHyperlink} target="__blank" style={{ color: '#0066F5' }}>
                    {text}
                </a>
            ),
            ...getColumnSearchProps('name'),
        },
        {
            title: 'Brief Product Description',
            dataIndex: 'briefDescription',
            key: 'briefDescription',
            width: 500,
        },
        {
            title: 'Submission Date',
            dataIndex: 'submissionDate',
            key: 'submissionDate',
            width: 200,
            sorter: (a, b) => a.epochSubmissionDate - b.epochSubmissionDate,
        },
        {
            title: 'Status',
            dataIndex: 'status',
            key: 'status',
            width: 200,
            render: (text, record) => (
                <a href={record.statusHyperlink} target="__blank" style={{ color: '#0066F5' }}>
                    {text}
                </a>
            ),
            filters: [
                {
                    text: 'Draft',
                    value: 'Draft',
                },
                {
                    text: 'Published',
                    value: 'Published',
                },
                {
                    text: 'Pending Approval',
                    value: 'Pending Approval',
                },
                {
                    text: 'Denied',
                    value: 'Denied',
                },
            ],
            onFilter: (value, record) => record.status.toString().toLowerCase() === (value as string).toLowerCase(),
        },
        {
            title: 'Version',
            dataIndex: 'productVersion',
            key: 'productVersion',
            width: 200,
        },
        {
            title: 'Product Visibility',
            dataIndex: 'visibility',
            key: 'visibility',
            width: 200,
            filters: [
                {
                    text: 'Public',
                    value: 'Public',
                },
                {
                    text: 'Private',
                    value: 'Private',
                },
            ],
            onFilter: (value, record) => record.visibility.toString().toLowerCase() === (value as string).toLowerCase(),
        },
        {
            title: 'Platform',
            dataIndex: 'platform',
            key: 'platform',
            width: 200,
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
            width: 200,
            filters: [],
            onFilter: (value, record) =>
                record.instance
                    .toString()
                    .toLowerCase()
                    .includes((value as string).toLowerCase()),
        },
        {
            title: 'Days Pending',
            dataIndex: 'daysPending',
            key: 'daysPending',
            width: 200,
            sorter: (a, b) => a.daysPending - b.daysPending,
        },
        {
            title: 'Domain / Subdomain',
            dataIndex: 'domains',
            key: 'domains',
            width: 200,
            filters: [],
            onFilter: (value, record) =>
                record.domains
                    .toString()
                    .toLowerCase()
                    .includes((value as string).toLowerCase()),
        },
        {
            title: 'Product Owners',
            dataIndex: 'productOwners',
            key: 'productOwners',
            width: 200,
            ...getColumnSearchProps('productOwners'),
        },
        {
            title: 'Line of Business',
            dataIndex: 'lineOfBusiness',
            key: 'lineOfBusiness',
            width: 250,
            filters: [],
            onFilter: (value, record) =>
                record.lineOfBusiness
                    .toString()
                    .toLowerCase()
                    .includes((value as string).toLowerCase()),
        },
        {
            title: 'Application ID',
            dataIndex: 'applicationId',
            key: 'applicationId',
            width: 200,
            ...getColumnSearchProps('applicationId'),
        },
        {
            title: 'Population',
            dataIndex: 'population',
            key: 'population',
            width: 200,
            filters: [],
            onFilter: (value, record) =>
                record.population
                    .toString()
                    .toLowerCase()
                    .includes((value as string).toLowerCase()),
        },
        {
            title: 'Data Restrictions',
            dataIndex: 'dataRestrictions',
            key: 'dataRestrictions',
            width: 250,
            filters: [],
            onFilter: (value, record) =>
                record.dataRestrictions
                    .toString()
                    .toLowerCase()
                    .includes((value as string).toLowerCase()),
        },
        {
            title: 'Classifications',
            dataIndex: 'classifications',
            key: 'classifications',
            width: 200,
            filters: [],
            onFilter: (value, record) =>
                record.classifications
                    .toString()
                    .toLowerCase()
                    .includes((value as string).toLowerCase()),
        },
        {
            title: 'Glossary Terms',
            dataIndex: 'glossaryTerms',
            key: 'glossaryTerms',
            width: 200,
            ...getColumnSearchProps('glossaryTerms'),
        },
        {
            title: 'Tags',
            dataIndex: 'tags',
            key: 'tags',
            width: 200,
            ...getColumnSearchProps('tags'),
        },
        {
            title: 'Total Change Requests',
            dataIndex: 'totalChangeRequests',
            key: 'totalChangeRequests',
            width: 200,
        },
        {
            title: 'Active Subscriptions',
            dataIndex: 'activeSubscriptions',
            key: 'activeSubscriptions',
            width: 200,
            sorter: (a, b) => a.activeSubscriptions - b.activeSubscriptions,
        },
        {
            title: 'Decision Date',
            dataIndex: 'decisionDate',
            key: 'decisionDate',
            width: 200,
            sorter: (a, b) => a.epochDecisionDate - b.epochDecisionDate,
        },
        {
            title: 'Governance Approvers',
            dataIndex: 'governanceApprovers',
            key: 'governanceApprovers',
            width: 300,
            ...getColumnSearchProps('governanceApprovers'),
        },
        {
            title: 'Denied By',
            dataIndex: 'deniedBy',
            key: 'deniedBy',
            width: 300,
            ...getColumnSearchProps('deniedBy'),
        },
        {
            title: 'Denial Reason',
            dataIndex: 'denialReason',
            key: 'denialReason',
            width: 300,
        },
    ];

    const [allColumns] = useState<ColumnsType<DataProductsTableData>>(columns);
    const [currentColumns, setCurrentColumns] = useState<ColumnsType<DataProductsTableData>>(columns);
    const [modalSelectedColumns, setModalSelectedColumns] = useState<ColumnsType<DataProductsTableData>>(columns);

    const [dateRange, setDateRange] = useState<[number, number]>([
        moment().utcOffset(0, true).startOf('M').valueOf(),
        moment().utcOffset(0, true).endOf('M').valueOf(),
    ]);
    const [fetchReport, setFetchReport] = useState<boolean>(false);
    const [tableData, setTableData] = useState<DataProductsTableData[]>([]);
    const [originalTableData, setOriginalTableData] = useState<DataProductsTableData[]>([]);
    const [excelData, setExcelData] = useState<DataProductsTableData[]>([]);
    const [errorsData, setErrorsData] = useState<Array<string>>([]);

    const [isLoading, setIsLoading] = useState<boolean>(false);

    // Main query for fetching LCRA Report Data
    const { refetch } = useGetLcraReportQuery({
        variables: {
            input: {
                type: EntityType.DataProduct,
                count: 1,
                keepAlive: '2m',
                startTimestamp: dateRange[0],
                endTimestamp: dateRange[1],
            },
        },
        skip: true,
    });

    const clearColumnFilters = () => {
        setCurrentColumns((currentColumns) => {
            const newCols = currentColumns.map((col) => {
                if (col.title === columns[5].title) {
                    col.filters = [];
                } else if (col.title === columns[6].title) {
                    col.filters = [];
                } else if (col.title === columns[7].title) {
                    col.filters = [];
                } else if (col.title === columns[8].title) {
                    col.filters = [];
                } else if (col.title === columns[9].title) {
                    col.filters = [];
                } else if (col.title === columns[11].title) {
                    col.filters = [];
                } else if (col.title === columns[12].title) {
                    col.filters = [];
                } else if (col.title === columns[13].title) {
                    col.filters = [];
                } else if (col.title === columns[14].title) {
                    col.filters = [];
                } else if (col.title === columns[15].title) {
                    col.filters = [];
                }
                return col;
            });
            return newCols;
        });
    };

    useEffect(() => {
        const {
            visibilityFilter,
            platformFilter,
            instanceFilter,
            domainsFilter,
            lobFilter,
            applicationIDFilter,
            populationFilter,
            dataRestrictionsFilter,
            classificationsFilter,
        } = DataProductsColumnFilters(tableData);
        setCurrentColumns((currentColumns) => {
            const newCols = currentColumns.map((col) => {
                if (col.title === columns[5].title) {
                    col.filters = visibilityFilter;
                } else if (col.title === columns[6].title) {
                    col.filters = platformFilter;
                } else if (col.title === columns[7].title) {
                    col.filters = instanceFilter;
                } else if (col.title === columns[8].title) {
                    col.filters = undefined;
                } else if (col.title === columns[9].title) {
                    col.filters = domainsFilter;
                } else if (col.title === columns[11].title) {
                    col.filters = lobFilter;
                } else if (col.title === columns[12].title) {
                    col.filters = applicationIDFilter;
                } else if (col.title === columns[13].title) {
                    col.filters = populationFilter;
                } else if (col.title === columns[14].title) {
                    col.filters = dataRestrictionsFilter;
                } else if (col.title === columns[15].title) {
                    col.filters = classificationsFilter;
                }
                return col;
            });
            return newCols;
        });
        return () => {
            clearColumnFilters();
        };
    }, [tableData]);

    // First call in the recurison process, when date range is
    // automatically set as start and end of the current month.
    // Why useEffect with "userLoading" as dependency ? -> "testing" is taking time to load
    useEffect(() => {
        if (!userLoading) {
            setIsLoading(true);
            setOriginalTableData([]);
            setExcelData([]);
            setTableData([]);
            setErrorsData([]);
            fetchNextData();
            setFetchReport(false);
        }
        return () => {
            setOriginalTableData([]);
            setTableData([]);
            setExcelData([]);
            setErrorsData([]);
        };
    }, [userLoading]);

    // Function for refetching, recursive when dealing with large amounts of data
    let nextScrollId: string | null = null;
    const [isDone, setIsDone] = useState<boolean>(false);

    const fetchNextData = () => {
        setIsLoading(true); // Ensures the spinner is shown while still fetching data
        refetch({
            input: {
                type: EntityType.DataProduct,
                count: FETCH_ENTITIES_IN_SINGLE_REQUEST,
                keepAlive: '2m',
                scrollId: nextScrollId,
                startTimestamp: dateRange[0],
                endTimestamp: dateRange[1],
            },
        })
            .then((res) => {                
                // Getting data from report and populating table
                const productReport = res.data.getLCRAReport.reportResults;
                const allData = productReport
                    ?.map((report) => {
                        const allOwners = report?.owner?.owners
                            ?.map((owner) => (owner.owner as CorpUser).properties?.displayName)
                            .join(', ');
                        const platform = report?.platform
                            ?.map((platform) => platform?.properties?.displayName)
                            .join(', ');
                        const platformInstance = report?.platformInstance
                            ?.map((platformInstance) => platformInstance?.instanceId)
                            .join(', ');
                        if (report?.errors != null) {
                            const errors = report?.errors?.join(', ');
                            setErrorsData((errorsData) => {
                                errorsData.push(
                                    `${report?.name  } product couldn't load the following fields: ${  errors  }\n`,
                                );
                                return errorsData;
                            });
                        }
                        return {
                            urn: report?.urn || '-',
                            name: report?.name || '-',
                            nameHyperlink: report?.nameHyperlink || '-',
                            briefDescription: report?.briefDescription || '-',
                            epochSubmissionDate: report?.submissionTimestamp || 0,
                            submissionDate: sanitizeTimestamp(report?.submissionTimestamp),
                            status: sanitizeEnums(report?.status || '-'),
                            statusHyperlink: report?.statusHyperlink || '-',
                            visibility: sanitizeEnums(report?.access || '-'),
                            daysPending: report?.pendingDays,
                            domains: report?.domains?.map((domains) => domains?.properties?.name).join(', ') || '-',
                            productOwners: allOwners || '-',
                            platform: platform || '-',
                            instance: platformInstance || '-',
                            lineOfBusiness:
                                report?.lineOfBusiness?.map((lob) => lob?.properties?.name).join(', ') || '-',
                            applicationId:
                                report?.applicationId
                                    ?.map((applicationID) => applicationID?.properties?.name)
                                    .join(', ') || '-',
                            population:
                                report?.population?.map((population) => population?.properties?.name).join(', ') || '-',
                            dataRestrictions:
                                report?.restrictions
                                    ?.map((restrictions) => restrictions?.properties?.name)
                                    .join(', ') || '-',
                            classifications:
                                report?.classifications
                                    ?.map((classifications) => classifications?.properties?.name)
                                    .join(', ') || '-',
                            glossaryTerms:
                                report?.glossaryTerms
                                    ?.map((glossaryTerms) => glossaryTerms?.properties?.name)
                                    .join(', ') || '-',
                            tags: report?.tags?.tags?.map((tag) => tag?.tag?.properties?.name).join(', ') || '-',
                            totalChangeRequests: report?.totalChangeRequests,
                            activeSubscriptions: report?.totalActiveSubscriptions,
                            epochDecisionDate: report?.decisionTimestamp || 0,
                            decisionDate: sanitizeTimestamp(report?.decisionTimestamp),
                            governanceApprovers: report?.governanceApprovers || '-',
                            deniedBy:
                                report?.denialApproverGroup && report?.deniedBy?.properties?.displayName
                                    ? `${report?.denialApproverGroup}: ${report?.deniedBy?.properties?.displayName}`
                                    : '-',
                            denialReason: report?.denialReason || '-',
                            productVersion: report?.productVersion || '-',
                        } as DataProductsTableData;
                    })
                    .filter((toFilter) => {
                        if (!testing) {
                            if (toFilter.glossaryTerms.toString().includes('Testing')) {
                                return false;
                            }
                        }
                        return true;
                    }) as DataProductsTableData[];

                // Set the data, filters, and refetch if more data exists
                // Filtering is done to eliminate duplicate records from Report
                setTableData((tableData) => filterUniqueReport(tableData, allData));
                setExcelData((excelData) => filterUniqueReport(excelData, allData));
                setOriginalTableData((originalTableData) => filterUniqueReport(originalTableData, allData));
                if (res.data.getLCRAReport?.nextScrollId) {
                    nextScrollId = res.data.getLCRAReport?.nextScrollId;
                    fetchNextData();
                }
                else {
                    setIsDone(true);
                    setIsLoading(false); // Stops the spinner when all data is fetched
                }
            })
            .catch((error) => {
                console.error('Error fetching data products report:', error);
                setIsLoading(false);
                setOriginalTableData([]);
                setExcelData([]);
                setTableData([]);
                setFetchReport(false);
                message.error("Error fetching data products report. Please reload the page.", 5);
                setIsDone(true);
            })
    };

    // First call in the recurison process, when
    // date range is selected manually by the user
    useEffect(() => {
        if (fetchReport && !userLoading) {
            setOriginalTableData([]);
            setExcelData([]);
            setTableData([]);
            setErrorsData([]);
            setIsLoading(true);
            setIsDone(false);
            setTimeout(() => {
                fetchNextData();
            }, 500);
            setFetchReport(false);
        }
        return () => {
            setOriginalTableData([]);
            setTableData([]);
            setExcelData([]);
            setErrorsData([]);
        };
    }, [fetchReport, userLoading]);

    return (
        <PageContainer>
            <SourceContainer>
                {errorsData.length > 0 && (
                    <p>
                        {!showMore
                            ? errorsData.slice(0, 3).map((str) => (
                                  <Card className="errorCard" size="small">
                                      <img className="card-error-img" src={Icon} alt="filter" />
                                      <span className="error-text">{str}</span>
                                  </Card>
                              ))
                            : errorsData.map((str) => (
                                  <Card className="errorCard" size="small">
                                      <img className="card-error-img" src={Icon} alt="filter" />
                                      <span className="error-text">{str}</span>
                                  </Card>
                              ))}
                        <Button
                            className="show-more-less"
                            type="link"
                            hidden={errorsData?.length < 4}
                            onClick={() => setShowMore(!showMore)}
                        >
                            {!showMore ? 'Show more errors' : 'Show less errors'}
                        </Button>
                    </p>
                )}
                <TabToolbar>
                    <div />
                    <SearchBar
                        placeholderText="Search in Data Products..."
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
                    dateRange={dateRange}
                    setCurrentColumns={setCurrentColumns}
                    modalSelectedColumns={modalSelectedColumns}
                    setModalSelectedColumns={setModalSelectedColumns}
                    setDateRange={setDateRange}
                    setFetchReport={setFetchReport}
                    setTableData={setTableData}
                    component="data_products"
                    clearColumnFilters={clearColumnFilters}
                    isDone={isDone}
                    isLoading={isLoading || userLoading}
                />
                {isDone ? 
                    <StyledTable
                        columns={currentColumns}
                        dataSource={tableData}
                        scroll={{ x: 300 }}
                        style={{ maxWidth: 'calc(100vw - 257px)' }}
                        loading={isLoading || userLoading}
                        pagination={{
                            defaultPageSize: DEFAULT_PAGE_SIZE,
                            showTotal: () => `Total ${excelData.length} ${excelData.length > 1 ? 'items' : 'item'}`,
                        }}
                        onChange={(pagination, filters, sorter, extra) => {
                            setExcelData(extra.currentDataSource);
                        }}
                    /> 
                : 
                    <Spin spinning={!isDone } size="default" style={{ width: '100%', height: '100%' }}/> 
                }
            </SourceContainer>
        </PageContainer>
    );
};
