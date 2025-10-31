import { SearchOutlined } from '@ant-design/icons';
import { Input, Pagination } from 'antd';
import { ColumnType } from 'antd/lib/table';
import { useState } from 'react';
import styled, { css } from 'styled-components/macro';
import { EventType, FacetFilterInput, SearchSortInput, SortOrder } from '../../../../types.generated';
import { UserPreview } from '../../../dataforge/components/UserPreview';
import { useEntityContext } from '../../shared/EntityContext';
import { StyledTable } from '../../shared/components/styled/StyledTable';

export const Container = styled.div`
    display: flex;
    flex-direction: column;
    gap: 24px;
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

export const SearchBar = styled.div`
    display: flex;
    justify-content: end;
    width: 100%;
    padding-right: 24px;
`;

const SubscriptionHistoryTab = () => {
    const { entityType, entityData } = useEntityContext();

    const getEventTypeFilters = () => {
        const eventTypes = Object.values(EventType);
        return eventTypes
            .sort((a, b) => (a?.toString() ?? '').localeCompare(b?.toString() ?? ''))
            .map((event) => {
                return { text: formatEvent(event), value: event.toString() };
            });
    };

    const formatEvent = (eventType) => {
        const getEvent = eventType.toLowerCase().split('_');
        let eventFinal = '';
        getEvent?.forEach((word) => {
            eventFinal = eventFinal.concat(`${word.charAt(0).toUpperCase() + word.slice(1)} `);
        });
        return eventFinal;
    };

    const sortFieldMap = {
        eventType: 'eventType',
        date: 'auditStamp',
        user: 'user',
        userRole: 'userRole',
        comment: 'comment',
    };

    const handleTableChange = (pagination, filters, sorter) => {
        setSortOrder(sorter.order === 'ascend' ? SortOrder.Ascending : SortOrder.Descending);
        setSortField(sortFieldMap[sorter?.column?.dataIndex] || 'auditStamp');
        setFilters(
            Object.keys(filters).map((key) => {
                return {
                    field: key,
                    values: filters[key],
                } as FacetFilterInput;
            }),
        );
        setCurrentPage(1);
    };

    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [searchedText, setSearchedText] = useState<string>('');

    const columns: ColumnType<any>[] = [
        {
            title: 'Event',
            dataIndex: 'eventType',
            render: (text, _record: any) => <>{text}</>,
            width: '20%',
            filters: getEventTypeFilters(),
        },
        {
            title: 'Date',
            dataIndex: 'date',
            sorter: true,
            align: 'left',
            render: (text, _record: any) => <>{text}</>,
            width: '10%',
        },
        {
            title: 'User',
            dataIndex: 'user',
            render: (text, _record: any) => (
                <>
                    <UserPreview user={text} />
                </>
            ),
            width: '15%',
        },
        {
            title: 'Details',
            dataIndex: 'comment',
            width: '30%',
        },
        {
            title: 'Links to Approval',
            dataIndex: 'links',
            width: '20%',
        },
    ];

    const [sortOrder, setSortOrder] = useState(SortOrder.Descending);
    const [sortField, setSortField] = useState('auditStamp');
    const [filters, setFilters] = useState([] as FacetFilterInput[]);
    const fieldSortInput: SearchSortInput = {
        sortCriterion: {
            field: sortField,
            sortOrder,
        },
    };

    const [entityHistoryData, setEntityHistoryData] = useState([]);

    return (
        <Container>
            <SearchBar>
                <Input
                    placeholder="Search in events..."
                    style={{ width: '220px' }}
                    allowClear
                    prefix={<SearchOutlined />}
                    onChange={(e) => {
                        setSearchedText(e?.target?.value);
                    }}
                />
            </SearchBar>
            <StyledTable
                dataSource={entityHistoryData}
                // loading={loading}
                columns={columns}
                pagination={false}
                onChange={handleTableChange}
            />
            <Pagination
                current={currentPage}
                total={0} // toDo: Integration Left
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

export default SubscriptionHistoryTab;
