import { Pagination } from 'antd';
import { ColumnType } from 'antd/lib/table';
import moment from 'moment';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import styled, { css } from 'styled-components/macro';
import { useGetEntitiesOptimizedQuery } from '../../../../../graphql/hcpDataCatalog.generated';
import { DataAsset, Domain, EntityType } from '../../../../../types.generated';
import { UserPreview } from '../../../../dataforge/components/UserPreview';
import { getFormattedPlatformInstance, isJsonString } from '../../../../dataforge/shared';
import useEntityRegistry from '../../../../useEntityRegistry';
import { useEntityContext } from '../../../shared/EntityContext';
import { StyledTable } from '../../../shared/components/styled/StyledTable';

const Container = styled.div`
    display: flex;
    flex-direction: column;
    gap: 24px;
    padding-top: 32px;
    ${css`
        .ant-pagination {
            padding: 4px 20px 20px 20px;
            width: 100%;
            display: flex;
            justify-content: end;
        }
        .ant-input-affix-wrapper {
            border: 1px solid #595959;
            border-radius: 4px;
        }
    `}
`;

const removeDuplicates = (arr: string[]) => Array.from(new Set(arr));

const DataAssetHistoryTab = () => {
    const entityRegistry = useEntityRegistry();
    const { entityData, loading } = useEntityContext();

    const activities = (entityData as DataAsset)?.activity?.activities;

    const formatEvent = (eventType) => {
        const eventFinal = eventType
            .toLowerCase()
            .split('_')
            .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
            .join(' ');
        return eventFinal;
    };

    const getEventTypeFilters = () => {
        return removeDuplicates(allEvents)
            .sort((a, b) => a?.toString().localeCompare(b.toString()))
            .map((event) => {
                return { text: formatEvent(event), value: event.toString() };
            });
    };

    const handleTableChange = () => {
        setCurrentPage(1);
    };

    const [entityDisplayNameMap, setEntityDisplayNameMap] = useState(new Map());
    const [entityUrns, setEntityUrns] = useState([] as any[]);
    const [dataAssetHistoryData, setDataAssetHistoryData] = useState<any[]>([]);
    const [allEvents, setAllEvents] = useState<any[]>([]);

    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);

    const { data, loading: entitiesLoading } = useGetEntitiesOptimizedQuery({
        variables: {
            urns: entityUrns,
        },
        skip: !entityUrns || entityUrns?.length === 0,
    });

    useEffect(() => {
        const events = [] as any[];
        const historyData = activities?.map((hs) => {
            const displayDate = moment(hs?.AuditStamp?.time)?.format('MM/DD/YYYY').toString();
            events.push(hs?.eventType);
            return {
                details: hs?.comment || '',
                notes: hs?.notes || '',
                eventType: hs?.eventType,
                date: displayDate,
                user: hs?.user,
            };
        }) as [];
        setAllEvents(events);
        const start = (currentPage - 1) * pageSize;
        const end = currentPage * pageSize;
        setDataAssetHistoryData(historyData?.reverse().slice(start, end) || []);
    }, [entityData, currentPage, pageSize, data]);

    useEffect(() => {
        if (data) {
            // Create a map between urn and type, display name
            const entityMap = new Map(entityDisplayNameMap);
            data?.entities?.forEach((entity) => {
                if (entity?.type === EntityType.DataPlatformInstance) {
                    entityMap.set((entity as any)?.urn, {
                        type: entity?.type,
                        name: getFormattedPlatformInstance(entity),
                    });
                } else if (entity?.type === EntityType.Domain) {
                    entityMap.set((entity as any)?.urn, {
                        type: entity?.type,
                        name: `${(entity as any)?.parentDomains?.domains[0]?.properties?.name} - ${
                            (entity as Domain)?.properties?.name
                        }`,
                    });
                } else {
                    entityMap.set((entity as any)?.urn, {
                        type: entity?.type,
                        name:
                            (entity as any)?.properties?.name ||
                            (entity as any)?.properties?.displayName ||
                            (entity as any)?.name,
                    });
                }
            });
            setEntityDisplayNameMap(entityMap);
        }
    }, [entityUrns, data]);

    const fixedColumns: ColumnType<any>[] = [
        {
            title: 'Event',
            dataIndex: 'eventType',
            render: (text, _record: any) => <>{formatEvent(text)}</>,
            sorter: true,
            width: 200,
            filters: getEventTypeFilters(),
            onFilter: (value, record) => record.eventType === value,
        },
        {
            title: 'Date',
            dataIndex: 'date',
            sorter: true,
            align: 'left',
            render: (text, _record: any) => <>{text}</>,
            width: 150,
        },
        {
            title: 'User',
            dataIndex: 'user',
            sorter: true,
            render: (text, _record: any) => (
                <>
                    <UserPreview user={text} />
                </>
            ),
            width: 200,
        },
        {
            title: 'Details',
            dataIndex: 'details',
            width: 450,
            render: (text, record: any) => {
                const urnArray = entityUrns
                    ? text.startsWith('[') && text.endsWith(']')
                        ? JSON?.parse(text)
                        : [text]
                    : [];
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
                return (
                    <>
                        {urnArray?.map((item, index) => {
                            if (item.includes('urn:li') && entityDisplayNameMap.get(item)?.type) {
                                if (entityDisplayNameMap.get(item)?.type === EntityType.DataPlatformInstance) {
                                    return (
                                        <>
                                            {entityDisplayNameMap.get(item)?.name}
                                            <br />
                                        </>
                                    );
                                }
                                return (
                                    <Link
                                        to={entityRegistry.getEntityUrl(entityDisplayNameMap.get(item)?.type, item)}
                                        target="_blank"
                                        style={{ color: '#0066F5' }}
                                        key={index}
                                    >
                                        {entityDisplayNameMap.get(item)?.name || item}
                                        <br />
                                    </Link>
                                );
                            }
                            return item;
                        })}
                    </>
                );
            },
        },
    ];

    const [columns, setColumns] = useState(fixedColumns);

    useEffect(() => {
        const extractedDetails = dataAssetHistoryData
            ?.flatMap((item) => item.details)
            ?.filter((item) => item?.includes('urn:li'));
        const consolidatedUrns = extractedDetails?.map((item) => JSON?.parse(item))?.flat();
        setEntityUrns(consolidatedUrns);
        const missingEntities = consolidatedUrns?.filter((urn) => !entityDisplayNameMap.has(urn));
        if (missingEntities?.length > 0) {
            setEntityUrns(missingEntities);
        }
    }, [dataAssetHistoryData]);

    useEffect(() => {
        setColumns(fixedColumns);
    }, [allEvents]);

    return (
        <Container>
            <StyledTable
                dataSource={dataAssetHistoryData}
                loading={loading || entitiesLoading}
                columns={columns}
                pagination={false}
                onChange={handleTableChange}
            />
            <Pagination
                current={currentPage}
                total={activities?.length || 0}
                pageSize={pageSize}
                onShowSizeChange={(_currNum, newNum) => {
                    setPageSize(newNum);
                    setCurrentPage(1);
                }}
                onChange={(page) => setCurrentPage(page)}
                showSizeChanger
                defaultPageSize={10}
            />
        </Container>
    );
};

export default DataAssetHistoryTab;
