import React, { useState } from 'react';
import { Input, Row, Col } from 'antd';
import { StyledTable } from '../../../components/styled/StyledTable';
import styled from 'styled-components/macro';
import { Typography } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import { debounce } from 'lodash';
import { ExpandedActor } from '../../../components/styled/ExpandedActor';
import { CorpUser, Maybe, UserUsageCounts } from '../../../../../../types.generated';

const StyledDiv = styled.div`
    margin: 20px;
`;

const StyledInput = styled(Input)`
    margin-bottom: 20px;
    border-radius: 4px;
    max-width: 250px;
    border: 1px solid #595959 !important;
`;
const MAX_ROWS_BEFORE_DEBOUNCE = 50;
const HALF_SECOND_IN_MS = 500;
const StyledTableRow = styled(Row)`
    justify-content: space-between;
    align-items: middle;
`;
const StyledTableCol = styled(Col)`
    margin-top: 15px;
    display: flex;
    justify-content: space-between;
`;

type Props = {
    users?: Array<Maybe<UserUsageCounts>>;
    onClose?: (actor: CorpUser) => void;
};

{/* Optum Customization - F1406929 */}
export default function QueriesPerUserTable({ users, onClose }: Props) {
    const [filterText, setFilterText] = useState('');
    const [pageSize, setPageSize] = useState(10);

    // Extract unique departments from the user data
    const uniqueDepartments = Array.from(new Set(users?.map((user) => user?.user?.properties?.departmentName || '-')));

    // Create filter options based on unique departments
    const departmentFilters = uniqueDepartments.map((department) => ({
        text: department,
        value: department,
    }));

    const columns = [
        {
            title: 'User Name',
            dataIndex: 'username',
            key: 'username',
            sorter: (a, b) => String(a.usernameText).localeCompare(String(b.usernameText)),
            ellipsis: true,
            width: '280px',
        },
        {
            title: 'MSID',
            dataIndex: 'msId',
            key: 'msId',
            sorter: (a, b) => String(a.msId).localeCompare(String(b.msId)),
            ellipsis: true,
            width: '160px',
        },
        {
            title: 'Email',
            dataIndex: 'email',
            key: 'email',
            sorter: (a, b) => String(a.email).localeCompare(String(b.email)),
            ellipsis: true,
        },
        {
            title: 'Department',
            dataIndex: 'department',
            key: 'department',
            filters: departmentFilters,
            onFilter: (value, record) => record.department === value,
            ellipsis: true,
        },
        {
            title: 'No of Queries',
            dataIndex: 'userQueryCount',
            key: 'queryCount',
            sorter: (a, b) => a.userQueryCount - b.userQueryCount,
            defaultSortOrder: 'descend',
            ellipsis: true,
            width: '160px',
        },
    ];

    const data = users
        ? users.map((user, index) => {
              const actor = user?.user as CorpUser;
              return {
                  key: index + 1,
                  username: (
                      <ExpandedActor
                          key={actor.urn}
                          actor={actor}
                          tooltipPlacement="right"
                          onClose={() => onClose?.(actor)}
                      />
                  ),
                  usernameText:
                      user?.user?.username === 'system' ? 'system' : user?.user?.properties?.displayName || '',
                  msId: user?.user?.urn.split(':').pop() || '-',
                  email: user?.user?.properties?.email || '-',
                  department: user?.user?.properties?.departmentName || '-',
                  userQueryCount: user?.count || 0,
              };
          })
        : [];

    const numRows = data.length;

    const filteredData = data.filter(
        (item) =>
            item.usernameText.toLowerCase().includes(filterText.toLowerCase()) ||
            item.email.toLowerCase().includes(filterText.toLowerCase()) ||
            item.msId.toLowerCase().includes(filterText.toLowerCase()),
    );

    const debouncedSetFilterText = debounce(
        (e: React.ChangeEvent<HTMLInputElement>) => setFilterText(e.target.value),
        numRows > MAX_ROWS_BEFORE_DEBOUNCE ? HALF_SECOND_IN_MS : 0,
    );
    return (
        <StyledDiv>
            <StyledTableRow>
                <StyledTableCol>
                    <Typography.Text>Queries per User</Typography.Text>
                </StyledTableCol>
                <StyledTableCol>
                    <StyledInput
                        defaultValue={filterText}
                        placeholder="Search in Users..."
                        onChange={debouncedSetFilterText}
                        allowClear
                        prefix={<SearchOutlined />}
                    />
                </StyledTableCol>
            </StyledTableRow>
            <StyledTable
                columns={columns}
                dataSource={filteredData}
                pagination={{
                    pageSize: pageSize,
                    showSizeChanger: true,
                    pageSizeOptions: ['10', '20', '50', '100'],
                    showTotal: (numRows) => `Total ${numRows} items`,
                    onShowSizeChange: (current, size) => setPageSize(size),
                }}
            />
        </StyledDiv>
    );
}
