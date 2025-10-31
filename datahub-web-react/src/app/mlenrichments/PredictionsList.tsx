import React from 'react';
import { Button, Dropdown, Menu} from 'antd';
import { ColumnType } from 'antd/es/table';
import moment from 'moment';
import { Link } from "react-router-dom";
import { useHistory } from "react-router";
import { toTitleCaseForSubpkg } from "../dataforge/shared";
import './MLEnrichmentsPage.less';
import MoreActions from "../../images/MoreActions.svg";
import { urlEncodeUrn } from "../entity/shared/utils";
import { ProposalRunStatus } from "./components/ProposalRunStatus";

import { StyledTable } from '../entity/shared/components/styled/StyledTable';
import { QuestionIconToolTip } from './components/QuestionIconToolTip'; // Import the missing component
import {UserPreview} from "../dataforge/components/UserPreview";

type PredictionListProps = {
    data: any;
    loading?: boolean;
    user: any;
    showAction?: boolean;
    pageSize: number;
    onActionCallback?: (rec: any) => any;
    handleTableChange?: (pagination: any, filters: any, sorter: any) => void;
    currentPage: number;
    setCurrentPage: (page: number) => void;
    totalRecords: number;
    setPageSize: (pageSize: number) => void;
    predictionStatusFilterView?: boolean;
};

export const PredictionsList = ({
    data,
    loading,
    user,
    pageSize,
    handleTableChange,
    currentPage,
    setCurrentPage,
    totalRecords,
    setPageSize,
    predictionStatusFilterView,
}: PredictionListProps): JSX.Element => {

    const history = useHistory();
    const setPredictionInProgressStatus = (rec) => {
        rec.status = 'PREDICTION_IN_PROCESS';
        return rec
    }
    let uniqueStatuses = data && data?.filter((e, i) => data?.findIndex((a) => a?.status === e?.status) === i);
    uniqueStatuses = uniqueStatuses && uniqueStatuses.map((rec) => rec?.status && (rec?.status?.toString() === 'INITIATED' || rec?.status?.toString() === 'PROCESSING') ?
        setPredictionInProgressStatus(rec) : rec);
    uniqueStatuses = uniqueStatuses && uniqueStatuses?.filter((e, i) => uniqueStatuses?.findIndex((a) => a?.status === e?.status) === i);
    const handleClick = (record, action) => {
        if (action === 'review') {
            history.push(`/data-forge/mlenrichments/predictionDetails/${urlEncodeUrn(record?.urn)}`);
        }
    }

    const columns: ColumnType<any>[] = [
        {
            title: 'Prediction Name',
            dataIndex: 'predictionId',
            width: '25%',
            render: (_, record) => (
                <>
                    {
                        record.proposalName === "" && record?.predictionId === "" ? (
                            <Link
                                className="table-info"
                                to={`/data-forge/mlenrichments/predictionDetails/${urlEncodeUrn(record?.urn)}`}
                                style={{ color: '#0066F5' }}
                            >
                                {"Auto Predicted"}
                            </Link>
                        ) : record.proposalName ? (
                            <Link
                                className="table-info"
                                to={`/data-forge/mlenrichments/predictionDetails/${urlEncodeUrn(record?.urn)}`}
                                style={{ color: '#0066F5' }}
                            >
                                {record.proposalName}
                            </Link>
                        ) : (
                            <Link
                                className="table-info"
                                to={`/data-forge/mlenrichments/predictionDetails/${urlEncodeUrn(record?.urn)}`}
                                style={{ color: '#0066F5' }}
                            >
                                {record.predictionId}
                            </Link>
                        )}
                    <br/>
                    {record.predictionId !== ' - ' ? record.predictionId : ''}
                </>
            ),
        },
        {
            title: 'Prediction Status',
            dataIndex: 'status',
            width: '18%',
            defaultFilteredValue: [], // show all by default
            filters:
                uniqueStatuses &&
                uniqueStatuses?.map((rec) => ({
                    text: toTitleCaseForSubpkg(rec?.status?.toString().replaceAll('_', ' ').toLowerCase()),
                    value: rec?.status,
                })),
            onFilter: (value: any, record) => {
                if (value === 'PREDICTION_IN_PROCESS') {
                    return record?.status === 'INITIATED' || record?.status === 'PROCESSING' || record?.status === 'PREDICTION_IN_PROCESS';
                }
                return record?.status === value
            },
            render: (_, record) => <ProposalRunStatus status={record?.status} />,
        },
        {
            title: 'Status date',
            dataIndex: 'statusDate',
            width: '10%',
            render: (_, record) => <>{record?.statusDate ? moment(record?.statusDate).format('MM/DD/YYYY') : '-'}</>,
            sorter: (a, b) => moment(a?.statusDate)?.unix() - moment(b?.statusDate)?.unix(),
        },
        {
            title: 'Model Name',
            dataIndex: 'model',
            width: '22%',
            render: (_, record) => (
                <>
                    {record?.model}
                </>
            ),
        },
        {
            title: 'Attribute',
            dataIndex: 'attribute',
            width: '20%',
            render: (_, record) => (
                <>
                    {record?.attribute} {record?.attribute.includes('Direct Identifiers') ? <QuestionIconToolTip/> : null}
                </>
            ),
        },

        ... (!predictionStatusFilterView? [
            {
                title: 'Action',
                dataIndex: 'X',
                width: '5%',
                render: (_, record) => {
                    const actionsMenu = (
                        <Menu mode="vertical">
                            <Menu.Item key="review" onClick={() => handleClick(record, 'review')}>
                                <div style={{ display: 'flex', alignItems: 'center' }}>
                                    Review
                                </div>
                            </Menu.Item>
                        </Menu>
                    );
                    return (
                        <Dropdown overlay={actionsMenu} className='table-info'>
                            <Button type="link" style={{color: '#31629B'}}>
                                <img src={MoreActions} alt="more" style={{paddingLeft:'10px'}} />
                            </Button>
                        </Dropdown>
                    );
                }
            },
        ] : [
                {
                title: 'Owner',
                dataIndex: 'user',
                sorter: true,
                render: (text, _record: any) => <UserPreview user={text}/>
            },
        ]),

    ];

    return (
        <StyledTable
            loading={loading}
            columns={columns}
            dataSource={data}
            size="large"
            onChange={handleTableChange}
            pagination={{
                position: ['bottomRight'],
                showSizeChanger: true,
                size: 'default',
                pageSize,
                current: currentPage + 1,
                total: totalRecords || 0,
                onChange: (page, pageSizeTemp) => {
                    setCurrentPage(page - 1);
                    setPageSize(pageSizeTemp);
                },
            }}
        />
    );
};

