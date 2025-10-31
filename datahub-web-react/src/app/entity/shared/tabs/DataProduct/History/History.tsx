import { Tooltip } from 'antd';
import { ColumnType } from 'antd/lib/table';
import moment from 'moment/moment';
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { useGetEntitiesOptimizedQuery } from '../../../../../../graphql/hcpDataCatalog.generated';
import { useGetDataProductHistoryQuery } from '../../../../../../graphql/getDataProductHistory.generated';
import {
    CorpUser,
    EntityType,
    EventType,
    FacetFilterInput,
    SearchSortInput,
    SortOrder,
} from '../../../../../../types.generated';
import { UserPreview } from '../../../../../dataforge/components/UserPreview';
import { StyledLink } from '../../../../../shared/styleUtils';
import useEntityRegistry from '../../../../../useEntityRegistry';
import '../../../../dfDataProduct/profile/ProductSummary.less';
import { StyledTable } from '../../../components/styled/StyledTable';
import { urlEncodeUrn } from '../../../utils';
import { useGetTaskGroupParentEntityQuery } from '../../../../../../graphql/dataproduct.generated';
import { isJsonString } from '../../../../../dataforge/shared';

export interface ProductHistoryTableData {
    eventType: string;
    date: string;
    user: CorpUser;
    productVersion: string;
    details: string;
    notes: string;
}

const DEFAULT_PAGE_SIZE = 10;

export const History = React.memo(({ productData }: { productData: any | undefined }) => {
    const [productId, setProductId] = useState('');
    const [productHistoryData, setProductHistoryData] = useState<any>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [sortOrder, setSortOrder] = useState(SortOrder.Descending);
    const [sortField, setSortField] = useState('date');
    const [filters, setFilters] = useState([] as FacetFilterInput[]);
    const [entityUrns, setEntityUrns] = useState([] as any[]);
    const [entityDisplayNameMap, setEntityDisplayNameMap] = useState(new Map());
    const entityRegistry = useEntityRegistry();
    const { urn } = useParams<{ urn: string }>();
    const [currentSearch, setCurrentSearch] = useState<string | undefined>();
    const [notesTaskGroupList, setNotesTaskGroupList] = useState<any>([]);

    const fieldSortInput: SearchSortInput = {
        sortCriterion: {
            field: sortField,
            sortOrder,
        },
    };
    const formatEvent = (eventType) => {
        const eventFinal = eventType
            .toLowerCase()
            .split('_')
            .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
        return eventFinal;
    };
    const getEventTypeFilters = () => {
        const eventTypes = Object.values(EventType);
        return eventTypes
            .sort((a, b) => a?.toString().localeCompare(b.toString()))
            .map((event) => {
                return { text: formatEvent(event), value: event.toString() };
            });
    };
    const formatDate = (date) => {
        return moment(date)?.format('MM/DD/YYYY').toString();
    };

    const { data, loading, error } = useGetDataProductHistoryQuery({
        variables: {
            uniqueId: productId,
            input: {
                types: [EntityType.DataProduct],
                query: '',
                sortInput: fieldSortInput,
                filters,
                count: 1000,
            },
        },
        skip: !productId || productId === '' || !!productHistoryData,
    });

    const {
        data: entityData,
        loading: entityDataLoading,
        error: entityDataError,
    } = useGetEntitiesOptimizedQuery({
        variables: {
            urns: entityUrns,
        },
        skip: !entityUrns || entityUrns.length === 0,
    });

    const { data: taskGroupData, refetch } = useGetTaskGroupParentEntityQuery({
        variables: {
            input: {
                types: [EntityType.TaskGroup],
                query: '*',
                orFilters: [
                    {
                        and: [
                            {
                                field: 'urn',
                                values: notesTaskGroupList,
                            },
                        ],
                    },
                ],
                count: Math.min(notesTaskGroupList.length, 10000),
            },
        },
        skip: !notesTaskGroupList || notesTaskGroupList.length === 0,
    });

    const isSerializeddList = (str) => {
        return str.startsWith('[') && str.endsWith(']');
    };

    useEffect(() => {
        if (entityData) {
            // Create a map between urn and type, display name
            const entityMap = new Map(entityDisplayNameMap);
            entityData?.entities?.forEach((entity) => {
                entityMap.set((entity as any)?.urn, {
                    type: entity?.type,
                    name:
                        (entity as any)?.properties?.name ||
                        (entity as any)?.properties?.displayName ||
                        (entity as any)?.name,
                });
            });
            setEntityDisplayNameMap(entityMap);
        }
    }, [entityUrns, entityData]);

    useEffect(() => {
        const extractedDetails = productHistoryData
            ?.slice((currentPage - 1) * DEFAULT_PAGE_SIZE, currentPage * DEFAULT_PAGE_SIZE)
            ?.flatMap((item) => item.details)
            ?.filter((item) => item?.includes('urn:li') && isSerializeddList(item));
        const additionalUrns = productHistoryData
            ?.slice((currentPage - 1) * DEFAULT_PAGE_SIZE, currentPage * DEFAULT_PAGE_SIZE)
            ?.flatMap((item) => item.details)
            ?.filter((item) => item?.includes('urn:li') && !isSerializeddList(item));
        const consolidatedUrns = extractedDetails?.map((item) => JSON?.parse(item))?.flat();
        consolidatedUrns?.push(...additionalUrns);
        const missingEntities = consolidatedUrns?.filter((urn) => !entityDisplayNameMap.has(urn));
        if (missingEntities?.length > 0) {
            setEntityUrns(missingEntities);
        }
    }, [productHistoryData, currentPage]);

    const getHistory = () => {
        const productHistory = data?.getDataProductHistory?.map((history) => {
            const taskGroupList =
                data?.getDataProductHistory
                    ?.map((history) => {
                        if (
                            history?.productActivity?.eventType == 'ASSET_ASSOCIATION_SUBMITTED' &&
                            isJsonString(history?.productActivity?.notes)
                        ) {
                            const notesJSON = JSON.parse(history?.productActivity?.notes as string);
                            if (notesJSON?.rootTaskGroupUrn) {
                                return notesJSON?.rootTaskGroupUrn;
                            }
                        }
                        return null;
                    })
                    .filter((urn) => urn !== null) || [];
            setNotesTaskGroupList([...new Set(taskGroupList)]);
            return {
                eventType: history?.productActivity?.eventType,
                date: formatDate(history?.productActivity?.AuditStamp.time?.valueOf()),
                user: history?.productActivity?.user,
                productVersion: history?.productVersion,
                details: history?.productActivity?.comment,
                notes: history?.productActivity?.notes,
            };
        }, []) as unknown as ProductHistoryTableData[];
        return productHistory;
    };
    useEffect(() => {
        setProductId(productData?.dataProduct?.properties?.uniqueId);
        if (!loading && data?.getDataProductHistory && !productHistoryData) {
            setProductHistoryData(getHistory());
        }
        refetch();
    }, [data?.getDataProductHistory, productData, productId]);

    const productHistoryColumns: ColumnType<any>[] = [
        {
            title: 'Event',
            dataIndex: 'eventType',
            render: (text, _record: any) => <>{formatEvent(text)}</>,
            filtered: false,
            onFilter: (value, record) => record.eventType === value,
            filters: getEventTypeFilters(),
        },
        {
            title: 'Date',
            dataIndex: 'date',
            render: (text, record: any) => (
                <>
                    <div className="history-font">{text || ''}</div>
                </>
            ),
        },
        {
            title: 'User',
            dataIndex: 'user',
            render: (text, record: any) => (
                <>
                    <UserPreview user={text || ''} />
                </>
            ),
        },
        {
            title: 'Version',
            dataIndex: 'productVersion',
            render: (text, record: any) => (
                <>
                    <div className="history-font">{text || ''}</div>
                </>
            ),
        },
        {
            title: 'Details',
            dataIndex: 'details',
            render: (text, record: any) => {
                const urnArray = entityUrns ? (isSerializeddList(text) ? JSON?.parse(text) : [text]) : [];
                if (record?.notes?.includes('reportType') && isJsonString(record?.notes)) {
                    const notes = JSON?.parse(record?.notes);
                    const url = notes?.url;
                    const label = notes?.label || notes?.url;
                    return (
                        <>
                            <a
                                rel="noopener noreferrer"
                                href={url}
                                style={{ color: '#0066F5' }}
                                target="_blank"
                            >
                                {label}
                            </a>
                        </>
                    );
                }
                if (record?.notes?.includes('urn:li:taskGroup') && isJsonString(record?.notes)) {
                    const notes = JSON?.parse(record?.notes);
                    let productUrn = notes?.productUrn;
                    let taskGroupUrn = notes?.taskGroupUrn;
                    if (notes?.rootTaskGroupUrn) {
                        taskGroupUrn = notes?.rootTaskGroupUrn;
                        productUrn = taskGroupData?.search?.searchResults?.find(
                            (taskGroup) => taskGroup?.entity?.urn === taskGroupUrn,
                        )?.entity?.info?.parentEntity?.urn;
                    }
                    return (
                        <>
                            <StyledLink
                                to={`/data-forge/approvals/${urlEncodeUrn(productUrn)}/${urlEncodeUrn(taskGroupUrn)}`}
                                style={{ color: '#0066F5 !important' }}
                                target="_blank"
                            >
                                Approval History
                            </StyledLink>
                            <Tooltip title={text || ''} placement="left">
                                <div>{text || ''}</div>
                            </Tooltip>
                        </>
                    );
                }
                return (
                    <>
                        <div className="history-font">
                            {urnArray?.map((item, index) => {
                                if (item.includes('urn:li') && entityDisplayNameMap.get(item)?.type) {
                                    return (
                                        <Tooltip title={entityDisplayNameMap.get(item)?.name || item}>
                                            <StyledLink
                                                to={entityRegistry.getEntityUrl(
                                                    entityDisplayNameMap.get(item)?.type,
                                                    item,
                                                )}
                                                target="_blank"
                                                style={{ color: '#0066F5' }}
                                            >
                                                {entityDisplayNameMap.get(item)?.name || item}
                                                <br />
                                            </StyledLink>
                                        </Tooltip>
                                    );
                                }
                                return (
                                    <>
                                        <Tooltip title={item} placement="left">
                                            {item}
                                        </Tooltip>
                                    </>
                                );
                            })}
                        </div>
                    </>
                );
            },
        },
    ];

    const sortFieldMap = {
        eventType: 'eventType',
        date: 'date',
        user: 'user',
        productVersion: 'productVersion',
    };
    const handleTableChange = (pagination, filters, sorter) => {
        setSortOrder(sorter.order === 'ascend' ? SortOrder.Ascending : SortOrder.Descending);
        setSortField(sortFieldMap[sorter?.column?.dataIndex] || 'date');
        setFilters(
            Object.keys(filters).map((key) => {
                return {
                    field: key,
                    values: filters[key],
                } as FacetFilterInput;
            }),
        );
    };

    return (
        <>
            <div style={{ paddingTop: '50px' }}>
                <StyledTable
                    columns={productHistoryColumns}
                    dataSource={productHistoryData}
                    loading={loading || entityDataLoading}
                    size="large"
                    pagination={{
                        position: ['bottomRight'],
                        size: 'default',
                        showSizeChanger: false,
                        current: currentPage,
                        onChange: (page) => setCurrentPage(page),
                    }}
                    onChange={handleTableChange}
                />
            </div>
        </>
    );
});
