import { Button, List, Modal, Table, Tooltip, message } from 'antd';
import { ColumnFilterItem } from 'antd/lib/table/interface';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import deleteIcon from '../../../images/delete-icon.svg';
import { DataAssetStatus, DataAsset, DataProductModality, EntityType, DataAssetProperties, SortOrder } from '../../../types.generated';
import useEntityRegistry from '../../useEntityRegistry';
import { dataAssetStateStyling, toTitleCaseForSubpkg } from '../shared';
import { DaObj, useFieldEditor } from './ProductContext';
import { DataAssetRec } from './PackagesOwners';
import { EditOutlined } from '@ant-design/icons';

interface OnChangeHandler {
    (e): void;
}


const commonIconStyling: React.CSSProperties = {
    position: 'relative',
    bottom: '3px',
    right: '3px',
};

type DataAssetProps = {
    tableRecords: string[];
    onChange?: OnChangeHandler;
    reviewPage?: boolean;
    showDeleteButton?: boolean;
    showEditBtn?: boolean;
    onEdit?: any;
};

const pageSize = 10;
const DataAssetTable = ({
    tableRecords,
    onChange,
    reviewPage,
    showDeleteButton,
    showEditBtn,
    onEdit,
}: DataAssetProps): JSX.Element => {
    const entityRegistry = useEntityRegistry();
    const tableClass = reviewPage ? 'data-products-assets-review' : 'data-products-assets';
    const editors = {
        dataAssets: useFieldEditor('dataAssets'),
    };

    const statusArray = Object.values(DataAssetStatus);
    const statusStyle: any = [];
    for (let itr = 0; itr < statusArray.length; itr++) {
        const style = dataAssetStateStyling[statusArray[itr] as keyof typeof dataAssetStateStyling];
        if ([DataAssetStatus.PendingApproval.toString(), DataAssetStatus.Published.toString()].includes(statusArray[itr])) {
            statusStyle.push({ value: statusArray[itr], text: style.text });            
        }
    }

    const displayStatus = (currentStatus) => {
        return (
            <>
                <span style={commonIconStyling}>{dataAssetStateStyling[currentStatus]?.icon}</span>{' '}
                <span>{dataAssetStateStyling[currentStatus]?.text}</span>
            </>
        );
    };

    const [dataProductDataAssets, setDataProductDataAssets] = useState([] as DataAssetRec[]);

    const onDeleteAsset = (record) => {
        Modal.confirm({
            title: `Are you sure you want to remove ${record.displayName}?`,
            okText: 'Yes',
            cancelText: 'No',
            closable: true,
            className: 'confirmation-modal',
            onOk() {
                setDataProductDataAssets((pre) => {
                    const dataAssets = pre.filter((item) => item.urn !== record.urn);
                    editors.dataAssets.updateField(
                        dataAssets?.map((index) =>
                            {
                                const asset = {
                                    urn: index.urn,
                                    displayName: index.displayName,
                                    associationStatus: index.associationStatus,
                                };
                                return JSON.stringify(asset);
                            }
                        ),
                    );
                    return dataAssets;
                });
            },
            onCancel() {
                message.error({ content: 'Data Asset not removed', duration: 1 });
            },
        });
    };
    const newTableData = [] as DataAssetRec[];

    useEffect(() => {
        tableRecords.forEach((result) => {
            const resultObj: DaObj = JSON.parse(result);
            newTableData.push({
                displayName: resultObj?.displayName || '',
                urn: resultObj?.urn || '',
                associationStatus: resultObj?.associationStatus,
            });
        });
        setDataProductDataAssets(newTableData);
    }, [tableRecords]);

    const columns = [
        {
            title: 'Asset Name',
            width: 30,
            dataIndex: 'displayName',
            ellipsis: true,
            sorter: ({ displayName: a }, { displayName: b }) => a.localeCompare(b),
            render: (text, record) => (
                <>
                    <div style={{ display: 'flex', justifyItems: 'center', alignItems: 'center' }}>
                        <Link
                            to={entityRegistry.getEntityUrl(EntityType.DataAsset, record?.urn)}
                            target="_blank"
                            className="hyperlink"
                        >
                            {text}
                        </Link>
                    </div>
                </>
            ),
        },
        {
            title: 'Association Status',
            width: 20,
            dataIndex: 'associationStatus',
            filtered: false,
            filters: statusStyle,
            sorter: false,
            onFilter: (value: any, record) => record?.associationStatus === value,
            render: (text) => {
                return displayStatus(text);
            },
        },
        {
            title: '',
            key: 'X',
            width: 5,
            render: (record) => (
                <>
                    {showDeleteButton && (
                        <Button type="link" className="dataset-delete-row" onClick={() => onDeleteAsset(record)}>
                            <img className="card-delete-icon" src={deleteIcon} alt="delete" />
                        </Button>
                    )}
                </>
            ),
        },
        //add one more column but just one edit button for all the rows
        {
            title: '',
            key: 'edit',
            width: 3,
            // one single edit button for whole column
            render: () => (
                <>
                    {showEditBtn && (
                        <Button
                            style={{ display: 'flex', margin: 'auto' }}
                            className="edit-button-style"
                            type="text"
                            icon={<EditOutlined style={{ color: 'rgb(0, 102, 245)', fontSize: '130%' }} />}
                            onClick={onEdit}
                        />
                    )}
                </>
            ),
            onCell: (_, idx) => ({ rowSpan: idx % 10 === 0 ? 10 : 0 }),
        },
    ];

    const CustomBody = (props) => {
        if (dataProductDataAssets?.length === 0 && showEditBtn) {
            return (
                <tbody>
                    <tr>
                        <td />
                        <td />
                        <td colSpan={1} style={{ textAlign: 'center' }}>
                            <Button
                                style={{ display: 'flex', margin: 'auto' }}
                                className="edit-button-style"
                                type="text"
                                icon={<EditOutlined style={{ color: 'rgb(0, 102, 245)', fontSize: '130%' }} />}
                                onClick={onEdit}
                            />
                        </td>
                    </tr>
                </tbody>
            );
        }
        return <tbody {...props} />;
    };

    return (
        <div style={{ marginTop: '10px' }}>
            {(dataProductDataAssets?.length > 0 || showEditBtn) && (
                <Table
                    style={{ paddingBottom: '30px' }}
                    onRow={(record) => {
                        return {
                            onClick: () => {
                                onChange?.(record);
                            },
                        };
                    }}
                    className={tableClass}
                    columns={columns}
                    dataSource={dataProductDataAssets}
                    size="small"
                    pagination={{
                        showSizeChanger: false,
                    }}
                    components={{
                        body: {
                            wrapper: CustomBody,
                        },
                    }}
                />
            )}
        </div>
    );
};

export default DataAssetTable;
