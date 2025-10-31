import React, { useEffect, useState } from 'react';
import { Button, Form, Input, Modal } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import '../productRegistration/ProductRegistrationPage.less';
import styled from 'styled-components';
import { SearchOutlined } from '@ant-design/icons';
import { Maybe } from '../../../types.generated';
import deleteIcon from '../../../images/deleteIcon.svg';
import { StyledTable } from '../../entity/shared/components/styled/StyledTable';

const StyledSearchBar = styled(Input)`
    &&& {
        border: 1px solid #595959;
        height: 32px;
        width: 220px;
        border-radius: 4px;
        float: right;
    }
    > .ant-input {
        font-size: 14px;
    }
`;

const SearchIcon = styled(SearchOutlined)`
    svg {
        height: 15px;
        width: 15px;
    }
`;


interface SelectedRolesTableProps {
    isDisabled?: boolean;
    selectedRoles: string[];
    setSelectedRoles: Function;
}

export interface RoleTableDataRec {
    secureRole: string | undefined;
    description: Maybe<string> | undefined;
    key: string;
}

export const SelectedRolesTable = ({
    isDisabled = false,
    selectedRoles,
    setSelectedRoles
}: SelectedRolesTableProps) => {
    const columns: ColumnsType<RoleTableDataRec> = [
        {
            title: 'Secure Role',
            dataIndex: 'secureRole',
            width: "20%",
        },
        {
            title: 'Description',
            dataIndex: 'description',
        },
        {
            title: '',
            key: 'X',
            width: "5%",
            render: (record) => (
                <Button
                    type="link"
                    disabled={false}
                    className="dataset-delete-row"
                    hidden={tableData.length === 1 || isDisabled}
                    onClick={() => deleteRecord(record)}
                >
                    <img className="card-delete-icon" src={deleteIcon} alt="delete" />
                </Button>
            ),
        },
    ];
    const [searchedText, setSearchedText] = useState<string>('');
    const [tableData, setTableData] = useState<RoleTableDataRec[]>([]);
    const [originalTableData, setOriginalTableData] = useState<RoleTableDataRec[]>([]);

    useEffect(() => {
        const newTableData = [] as RoleTableDataRec[];
        selectedRoles.forEach((result) => {
            const resultObj = JSON.parse(result);
            newTableData.push({
                key: resultObj?.urn || '',
                secureRole: resultObj?.displayName || resultObj?.properties?.name || '',
                description: resultObj?.description || resultObj?.properties?.description || '',
            });
        });
        setTableData(newTableData);
        setOriginalTableData(newTableData);
    }, [selectedRoles]);

    useEffect(() => {
        if (searchedText === '') {
            setTableData(originalTableData);
        } else {
            const newData = originalTableData.filter((item) => item.secureRole?.toLowerCase().includes(searchedText.toLowerCase()))
            setTableData(newData);
        }
    }, [searchedText]);

    const [currentPage, setCurrentPage] = useState(0);
    const deleteRecord = (record: RoleTableDataRec) => {
        Modal.confirm({
            title: 'Are you sure you want to delete this role?',
            okText: 'Yes',
            cancelText: 'No',
            closable: true,
            onOk() {
                setTableData((pre) => {
                    const tableRoles = pre.filter((item) => item.key !== record.key);
                    const res = tableRoles?.map((role) => {
                        return JSON.stringify({
                            urn: role?.key,
                            displayName: role?.secureRole,
                            description: role?.description,
                        })
                    });
                    setSelectedRoles(res);
                    return tableRoles;
                });
            },
        });
    };
    return (
        <>
            <div style={{ paddingRight: '20px' }}>
                <Form layout="vertical">
                    <Form.Item style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <StyledSearchBar
                            placeholder="Search in Roles..."
                            type="search"
                            value={searchedText}
                            onChange={(e) => {
                                setSearchedText(e.target.value);
                            }}
                            prefix={<SearchIcon style={{ color: '#8C8C8C' }} />}
                        />
                    </Form.Item>
                </Form>
                <div style={{ width: '100%', alignItems: 'start' }}>
                    <StyledTable
                        size="large"
                        columns={columns}
                        dataSource={tableData}
                        pagination={{
                            showSizeChanger: true,
                            current: currentPage + 1,
                            total: tableData.length || 0,
                            onChange: (page) => {
                                setCurrentPage(page - 1);
                            },
                            showTotal: (total) => `Total ${total} ${total > 1 ? 'items' : 'item'}`,
                        }}
                    />
                </div>
            </div>
        </>
    );
};

SelectedRolesTable.defaultProps = { disabled: false };
