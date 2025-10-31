import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button, Dropdown, Form, Input, Menu, Modal, Table, Tooltip, Typography, message } from 'antd';
import {
    SearchOutlined,
    AuditOutlined,
    EditOutlined,
    DeleteOutlined,
    ExclamationCircleOutlined,
    MoreOutlined,
} from '@ant-design/icons';
import { useHistory } from 'react-router';
import styled from 'styled-components/macro';
import { ColumnType } from 'antd/lib/table';
import moment from 'moment';
import { useGetAuthenticatedUser } from '../../useGetAuthenticatedUser';
import { urlEncodeUrn } from '../../entity/shared/utils';
import { dataAssetStateStyling } from '../shared';
import useEntityRegistry from '../../useEntityRegistry';
import { DataAsset, DataAssetStatus, EntityType, SearchSortInput, SortOrder } from '../../../types.generated';
import { useDeleteDataAssetMutation, useGetDataAssetMyDataQuery } from '../../../graphql/dataAsset.generated';
import { StyledTable } from '../../entity/shared/components/styled/StyledTable';

interface AssetSearchListProps {
    currentFilter?: { assetStatus: string[] };
    setCurrentFilter?: (filter: { assetStatus: string[] }) => void;
    search?: string;
    currentPage: number;
    setCurrentPage: (number) => void;
    history: ReturnType<typeof useHistory>;
}

type AssetRecord = {
    urn: string;
    assetName: string;
    assetStatus: string | undefined;
    statusDate: string | undefined;
    totalDataProducts: number;
    approvalLink: string | undefined;
    actionUrn: string;
};

const DatasetHeader = styled(Typography)`
    color: #000;
    font-family: 'Graphik UHG';
    font-size: 24px;
    font-style: normal;
    font-weight: 700;
    line-height: 32px; /* 133.333% */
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

const PrimaryButton = styled(Button)`
    display: flex;
    padding: 4px 15px;
    justify-content: center;
    align-items: center;
    gap: 4px;
    border-radius: 360px;
    color: #fff;
    border: 1.5px solid #0066f5;
    background: #0066f5;
    box-shadow: 0px 2px 0px 0px rgba(0, 0, 0, 0.02);
`;

const AssetFilter = styled(Input)`
    border-radius: 4px;
    border: 1px solid #595959;
    background: #fff;
`;

const AssetSearchTable = styled(Table)`
    border: 1px solid transparent;
`;

const commonIconStyling: React.CSSProperties = {
    position: 'relative',
    bottom: '3px',
    right: '3px',
};

const commonSecBtnStyling: React.CSSProperties = {
    color: '#0066F5',
    border: ' 1.5px solid #0066F5',
    background: ' #FFFFFF',
};

const commonDangerBtnStyling: React.CSSProperties = {
    color: '#FFFFFF',
    border: ' 1.5px solid #CF1322',
    background: ' #CF1322',
};

const statusArray = Object.values(DataAssetStatus);
const statusStyle: any = [];
for (let itr = 0; itr < statusArray.length; itr++) {
    const style = dataAssetStateStyling[statusArray[itr]];
    statusStyle[itr] = { value: statusArray[itr], text: style.text };
}

const displayStatus = (currentStatus) => {
    return (
        <>
            <span style={{ ...commonIconStyling }}>{dataAssetStateStyling[currentStatus]?.icon}</span>{' '}
            <span>{dataAssetStateStyling[currentStatus]?.text}</span>
        </>
    );
};

const AssetSearchList = ({
    search,
    currentPage,
    setCurrentPage,
    currentFilter,
    setCurrentFilter,
    history,
}: AssetSearchListProps) => {
    const pageSize = 10;
    const location = useLocation();
    const entityRegistry = useEntityRegistry();
    const user = useGetAuthenticatedUser()?.corpUser?.urn;
    const assetItem = [] as AssetRecord[];
    const [sortOrder, setSortOrder] = useState(SortOrder.Descending);
    const [sortField, setSortField] = useState('lastModified');
    const [deleteAssetMutation] = useDeleteDataAssetMutation();
    const [modalVisible, setModalVisible] = useState(false);
    const [activeRecord, setActiveRecord] = useState({} as AssetRecord);
    const [assetsData, setAssetsData] = useState([] as AssetRecord[]);
    const [refreshed, setRefreshed] = useState(false);

    const callDeleteMutation = () => {
        deleteAssetMutation({
            variables: {
                urn: activeRecord.actionUrn,
            },
        })
            .then(({ errors }) => {
                if (!errors) {
                    refetchDataAssetList();
                    message.success('Deleted Data Asset!');
                }
            })
            .catch((errors) => {
                message.destroy();
                message.error({
                    content: `Failed to delete ${activeRecord.assetName} data asset!: ${errors.message}`,
                    duration: 3,
                });
            });
        setModalVisible(false);
    };

    const handleClick = async (record, handleEvent) => {
        setActiveRecord(record);
        if (handleEvent === 'edit') {
            const prodEditUrl = `/data-forge/dataAssetRegistration/${urlEncodeUrn(record?.actionUrn)}`;
            history.push(prodEditUrl);
        } else if (handleEvent === 'delete') {
            setModalVisible(true);
        }
    };

    const orFilters = [
        {
            and: [
                {
                    field: 'owners',
                    values: [user || ''],
                },
            ],
        },
    ];

    if (currentFilter) {
        if (currentFilter?.assetStatus?.length > 0) {
            orFilters.forEach((filter) => {
                filter?.and?.push({
                    field: 'dataAssetStatus',
                    values: currentFilter?.assetStatus?.map((status) => status),
                });
            });
        }
    }

    const fieldSortInput: SearchSortInput = {
        sortCriterion: {
            field: sortField,
            sortOrder,
        },
    };

    const {
        loading,
        data: dataAssetList,
        error,
        refetch: refetchDataAssetList,
    } = useGetDataAssetMyDataQuery({
        variables: {
            input: {
                types: [EntityType.DataAsset],
                query: `${search ? `${search}` : '*'}`,
                orFilters,
                start: currentPage * pageSize,
                count: pageSize,
                sortInput: fieldSortInput,
            },
        },
        skip: !user,
    });

    if (location?.state?.refresh && !refreshed) {
        setTimeout(() => {
            refetchDataAssetList?.();
            setRefreshed(true);
        }, 2000);
    }

    useEffect(() => {
        const allDataAssetInfo: DataAsset[] = [];
        if (!loading && dataAssetList?.searchAcrossEntities && !error) {
            dataAssetList?.searchAcrossEntities?.searchResults?.map((r) => {
                allDataAssetInfo.push(r.entity as DataAsset);
            });
        }

        allDataAssetInfo.forEach((result) => {
            assetItem.push({
                urn: result?.urn,
                assetName: result?.properties?.name || '',
                assetStatus: result?.properties?.dataAssetStatus?.toString(),
                statusDate: result?.approvalProperties?.ApprovalDenialDate?.toString() || '-',
                totalDataProducts: result?.dataProducts?.numDataProducts || 0,
                approvalLink: `/data-forge/approvals/${urlEncodeUrn(result?.urn)}`,
                actionUrn: result?.urn,
            });
        });
        setAssetsData(assetItem);
    }, [dataAssetList]);

    const sortFieldMap = {
        'Asset Name': 'name',
        'Data Products': 'numDataProducts',
        Status: 'dataAssetStatus',
    };

    const handleTableChange = (pagination, filters, sorter) => {
        setSortOrder(sorter.order === 'ascend' ? SortOrder.Ascending : SortOrder.Descending);
        setSortField(sortFieldMap[sorter?.column?.title] || 'lastModified');
        setCurrentFilter?.(filters);
    };

    const getCommonMenuItemStyling = (color: string): React.CSSProperties => ({
        display: 'flex',
        fontSize: '16px',
        alignItems: 'center',
        color: color,
    });

    const dataAssetColumns: ColumnType<any>[] = [
        {
            title: 'Asset Name',
            dataIndex: 'assetName',
            width: '40%',
            ellipsis: true,
            sorter: true,
            render: (text, record: any) => {
                return (
                    <Link
                        className="content-name"
                        to={entityRegistry.getEntityUrl(EntityType.DataAsset, record?.urn)}
                        target="_blank"
                        style={{ color: '#31629B' }}
                    >
                        <Tooltip title={text} placement="rightBottom">
                            <span style={{ color: '#0066F5' }}>{text}</span>
                        </Tooltip>
                    </Link>
                );
            },
        },
        {
            title: 'Status',
            width: '20%',
            dataIndex: 'assetStatus',
            filtered: false,
            filters: statusStyle,
            sorter: true,
            render: (text, record: any) => {
                return displayStatus(text);
            },
        },
        {
            title: 'Status Date',
            dataIndex: 'statusDate',
            width: '20%',
            render: (text, record: any) => {
                return text !== '-' ? moment(Number(text)).format('MM/DD/YYYY') : text;
            },
        },
        {
            title: 'Data Products',
            width: '20%',
            dataIndex: 'totalDataProducts',
            sorter: true,
        },
        {
            title: 'Approval',
            width: '10%',
            dataIndex: 'approvalLink',
            render: (text, record: any) => {
                return record?.assetStatus != DataAssetStatus.Draft ? (
                    <span>
                        <Link to={text} style={{ color: '#31629B' }}>
                            <AuditOutlined style={{ ...commonIconStyling, color: '#0066F5' }} />
                            <span style={{ color: '#0066F5' }}>Approval</span>
                        </Link>
                    </span>
                ) : (
                    '-'
                );
            },
        },
        {
            title: '',
            dataIndex: 'actionUrn',
            width: '10%',
            render: (text, record: any) => {
                const isDeniedAsset = record?.assetStatus === DataAssetStatus.Denied || false;
                const isDraftAsset = record?.assetStatus === DataAssetStatus.Draft || false;
                const actionsMenu = [
                    {
                        key: 'edit-draft',
                        visible: isDraftAsset && !isDeniedAsset,
                        onClick: () => handleClick(record, 'edit'),
                        style: getCommonMenuItemStyling('#000000'),
                        icon: <EditOutlined style={{ fontSize: '16px' }} />,
                        label: <span style={{ color: '#000000D9' }}>Edit Draft</span>,
                    },
                    {
                        key: 'del-draft',
                        visible: isDraftAsset,
                        onClick: () => handleClick(record, 'delete'),
                        style: getCommonMenuItemStyling('#CF1322'),
                        icon: <DeleteOutlined style={{ fontSize: '16px' }} />,
                        label: <>Delete Draft</>,
                    },
                    {
                        key: 'edit',
                        visible: !isDraftAsset && !isDeniedAsset,
                        onClick: () => handleClick(record, 'edit'),
                        style: getCommonMenuItemStyling('#000000'),
                        icon: <EditOutlined style={{ fontSize: '16px' }} />,
                        label: <>Edit Data Asset</>,
                    },
                    {
                        key: 'del',
                        visible: !isDraftAsset,
                        onClick: () => handleClick(record, 'delete'),
                        style: getCommonMenuItemStyling('#CF1322'),
                        icon: <DeleteOutlined style={{ fontSize: '16px' }} />,
                        label: <>Delete Data Asset</>,
                    },
                ].filter((item) => item.visible);

                return (
                    <Dropdown menu={{ items: actionsMenu }}>
                        <div style={{ textAlign: 'right' }}>
                            <Button type="link" style={{ color: '#31629B' }}>
                                <MoreOutlined
                                    style={{
                                        color: '#31629b',
                                        fontSize: '20px',
                                        marginBottom: '10px',
                                        strokeWidth: 70,
                                        stroke: '#31629b',
                                    }}
                                />
                            </Button>
                        </div>
                    </Dropdown>
                );
            },
        },
    ];

    return (
        <>
            <Modal
                visible={modalVisible}
                keyboard
                closable
                onCancel={() => setModalVisible(false)}
                okButtonProps={{ hidden: true }}
                cancelButtonProps={{ hidden: true }}
                footer={null}
            >
                <div style={{ display: 'flex', alignItems: 'center' }}>
                    <ExclamationCircleOutlined
                        style={{
                            ...commonIconStyling,
                            color: Number(activeRecord?.totalDataProducts) > 0 ? '#FF4D4F' : ' #FFC53D',
                            fontSize: '20px',
                        }}
                    />
                    <h1 className="modal-title">
                        {Number(activeRecord?.totalDataProducts) > 0
                            ? 'Can not delete'
                            : `Deleting ${activeRecord?.assetStatus === 'DRAFT' ? ' Draft' : 'Asset'}`}
                    </h1>
                </div>
                <p className="modal-content">
                    {Number(activeRecord?.totalDataProducts) > 0
                        ? 'Any associated Data Products must be removed before this Data Asset can be deleted.'
                        : activeRecord?.assetStatus === 'DRAFT'
                        ? `Are you sure you want to delete ${activeRecord?.assetName} draft?`
                        : `Are you sure you want to delete ${activeRecord?.assetName}? Once deleted, it will no longer be discoverable in the Data Catalog. If the Data Asset is needed again in the future, a new registration form will need to be submitted.`}
                </p>
                <div className="button-class">
                    {Number(activeRecord?.totalDataProducts) > 0 ? (
                        <PrimaryButton onClick={() => setModalVisible(false)}>Ok</PrimaryButton>
                    ) : (
                        <span style={{ display: 'flex', justifyContent: 'space-between', marginLeft: '50px' }}>
                            <PrimaryButton style={{ ...commonSecBtnStyling }} onClick={() => setModalVisible(false)}>
                                Cancel
                            </PrimaryButton>
                            <PrimaryButton
                                style={{ ...commonDangerBtnStyling, marginLeft: '8px' }}
                                onClick={() => callDeleteMutation()}
                            >
                                Delete
                            </PrimaryButton>
                        </span>
                    )}
                </div>
            </Modal>
            <StyledTable
                onChange={handleTableChange}
                columns={dataAssetColumns}
                loading={loading}
                dataSource={assetsData}
                pagination={{
                    simple: true,
                    pageSize,
                    current: currentPage + 1,
                    total: dataAssetList?.searchAcrossEntities?.total || 0,
                    onChange: (page) => {
                        setCurrentPage(page - 1);
                    },
                }}
            />
        </>
    );
};

export const MyDataAssetsTab = () => {
    const history = useHistory();
    const [currentSearch, setCurrentSearch] = useState<string | undefined>();
    const [currentPage, setCurrentPage] = useState(0);

    const [currentFilter, setCurrentFilter] = useState<{ assetStatus: string[] } | undefined>();

    return (
        <div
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
            <div style={{ padding: '20px 20px 0 20px', marginBottom: '8px' }}>
                <DatasetHeader>Data Asset</DatasetHeader>
                <Description>These are the data assets for which you are listed as an owner.</Description>
            </div>
            <div style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between' }}>
                {/* Our Asset Registration btn: Do we need this button as per some policy here? */}
                <PrimaryButton
                    onClick={() => history.push('/data-forge/dataAssetRegistration/new')}
                    id="my-data-register-data-asset"
                >
                    Register Asset
                </PrimaryButton>

                {/* Our search filter */}
                <Form>
                    <Form.Item label="">
                        <div className="row-flex">
                            <AssetFilter
                                prefix={<SearchOutlined style={{ color: '#5A81AF' }} />}
                                size="large"
                                style={{ width: '220px', height: '32px', border: ' 1px solid #595959' }}
                                placeholder="Search in Assets..."
                                type="search"
                                value={currentSearch}
                                allowClear
                                onChange={(ev) => {
                                    setCurrentSearch(ev.target.value);
                                    setCurrentPage(0);
                                }}
                            />
                        </div>
                    </Form.Item>
                </Form>
            </div>

            <div>
                <AssetSearchList
                    search={currentSearch}
                    currentPage={currentPage}
                    setCurrentPage={setCurrentPage}
                    currentFilter={currentFilter}
                    setCurrentFilter={setCurrentFilter}
                    history={history}
                />
            </div>
        </div>
    );
};
