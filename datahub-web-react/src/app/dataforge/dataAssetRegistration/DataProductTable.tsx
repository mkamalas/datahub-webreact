import { Button, List, Modal, Table, Tooltip, message } from 'antd';
import { ColumnFilterItem } from 'antd/lib/table/interface';
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import deleteIcon from '../../../images/delete-icon.svg';
import { DataProductModality, EntityType } from '../../../types.generated';
import useEntityRegistry from '../../useEntityRegistry';
import { toTitleCaseForSubpkg } from '../shared';
import { DpObj, useFieldEditor } from './DataAssetContext';
import { DataProductRec } from './DataAssetMainInformation';

interface OnChangeHandler {
    (e): void;
}

type DataProductProps = {
    tableRecords: string[];
    onChange?: OnChangeHandler;
    reviewPage?: boolean;
    products: any[];
    modalities?: any[];
    setProducts: Function;
    setModalities: Function;
};

const DataProductTable = ({
    tableRecords,
    onChange,
    reviewPage,
    products,
    modalities,
    setProducts,
    setModalities,
}: DataProductProps): JSX.Element => {
    const entityRegistry = useEntityRegistry();
    const editors = {
        dataProducts: useFieldEditor('dataProducts'),
        platformInstance: useFieldEditor('platformInstance'),
    };
    const [dataAssetDataProducts, setdataAssetDataProducts] = useState([] as DataProductRec[]);
    const onDeleteProd = (record) => {
        Modal.confirm({
            title: `Are you sure you want to remove ${record.name}?`,
            okText: 'Yes',
            cancelText: 'No',
            closable: true,
            className: 'confirmation-modal',
            onOk() {
                setdataAssetDataProducts((pre) => {
                    const dataProducts = pre.filter((item) => item.urn !== record.urn);
                    editors.dataProducts.updateField(
                        dataProducts?.map((index) =>
                            JSON.stringify({
                                urn: index.urn,
                                displayName: index.name,
                                modalities: index.modalities,
                                type: EntityType.DataProduct,
                            }),
                        ),
                    );
                    const allProducts = [...products];
                    const prodModalities = record?.modalities?.map((modality) => {
                        return {
                            platformInstanceUrn: modality?.platformInstance?.urn || '',
                        };
                    });

                    const filteredProducts = allProducts?.filter((prod) => JSON.parse(prod)?.urn !== record?.urn);
                    setProducts([...filteredProducts]);
                    const productsWithMatchingModalities = filteredProducts?.filter((filteredProd) => {
                        const filteredProdObj = JSON.parse(filteredProd);
                        return filteredProdObj?.modalities?.some((filteredPromodality) => {
                            return prodModalities?.some((prodModality) => {
                                return prodModality?.platformInstanceUrn === filteredPromodality?.platformInstance?.urn;
                            });
                        });
                    });
                    // if there are no products with the same modalities, remove the modalities from the platformInstance drop down
                    const updatedModalities: any[] = [];
                    if (productsWithMatchingModalities.length === 0) {
                        const allModalities = [...editors.platformInstance.current];
                        allModalities.forEach((modality) => {
                            const modalityObj = JSON.parse(modality);
                            const filtered = prodModalities?.filter((prodModality) => {
                                return prodModality?.platformInstanceUrn === modalityObj?.platformInstanceUrn;
                            });
                            if (filtered?.length === 0) {
                                updatedModalities.push(modality);
                            }
                        });
                        setModalities([...updatedModalities]);
                        editors.platformInstance.updateField(updatedModalities);
                    }
                    return dataProducts;
                });
            },
            onCancel() {
                message.error({ content: 'Data Product not removed', duration: 1 });
            },
        });
    };
    const newTableData = [] as DataProductRec[];
    useEffect(() => {
        tableRecords.forEach((result) => {
            const resultObj: DpObj = JSON.parse(result);
            newTableData.push({
                urn: resultObj?.urn || '',
                name: resultObj?.displayName || '',
                type: resultObj?.type || '',
                modalities: resultObj?.modalities,
            });
        });
        setdataAssetDataProducts(newTableData);
    }, [tableRecords]);

    const getPlatformFilters = (tableData) => {
        const platforms =
            tableData &&
            tableData
                ?.map((rec) =>
                    rec?.modalities?.map((modality) => {
                        return {
                            platformName: (modality as DataProductModality)?.platform?.name,
                        };
                    }),
                )
                .flat();
        const uniquePlatforms =
            platforms &&
            platforms?.filter((e, i) => platforms?.findIndex((a) => a?.platformName === e?.platformName) === i).flat();
        const platformFilter: ColumnFilterItem[] =
            uniquePlatforms?.map((platform) => ({
                text: toTitleCaseForSubpkg(platform?.platformName?.toString().replaceAll('_', ' ').toLowerCase()),
                value: platform?.platformName || '',
            })) || [];
        return platformFilter;
    };

    const getPlatformInstanceFilters = (tableData) => {
        const platformInstance =
            tableData &&
            tableData
                ?.map((rec) =>
                    rec?.modalities?.map((modality) => {
                        return {
                            platformInstanceId: (modality as DataProductModality)?.platformInstance?.instanceId,
                        };
                    }),
                )
                .flat();
        const uniquePlatformInstances =
            platformInstance &&
            platformInstance
                ?.filter(
                    (e, i) => platformInstance?.findIndex((a) => a?.platformInstanceId === e?.platformInstanceId) === i,
                )
                .flat();
        const platformInstanceFilter: ColumnFilterItem[] =
            uniquePlatformInstances?.map((platformInstance) => ({
                text: platformInstance?.platformInstanceId || '',
                value: platformInstance?.platformInstanceId || '',
            })) || [];
        return platformInstanceFilter;
    };

    const columns = [
        {
            title: 'Product Name',
            width: 30,
            dataIndex: 'name',
            ellipsis: true,
            sorter: ({ name: a }, { name: b }) => a.localeCompare(b),
            render: (text, record) => (
                <>
                    <div style={{ display: 'flex', justifyItems: 'center', alignItems: 'center' }}>
                        <Tooltip title={record.name}>
                            <Link
                                to={entityRegistry.getEntityUrl(EntityType.DataProduct, record?.urn)}
                                target="_blank"
                                className="hyperlink"
                            >
                                {record.name}
                            </Link>
                        </Tooltip>
                    </div>
                </>
            ),
        },
        {
            title: 'Platform',
            key: 'Platform',
            width: 20,
            filtered: false,
            defaultFilteredValue: [],
            filters: getPlatformFilters(dataAssetDataProducts),
            onFilter: (value: any, record) =>
                record?.modalities?.some((modality) => (modality as DataProductModality)?.platform?.name === value),
            render: (record) => (
                <List
                    size="small"
                    dataSource={record?.modalities}
                    renderItem={(item) => (
                        <List.Item className="table-list-item">
                            <span>{(item as DataProductModality)?.platform?.properties?.displayName || ''}</span>
                        </List.Item>
                    )}
                />
            ),
        },
        {
            title: 'Platform Instance',
            key: 'PlatformInstance',
            width: 20,
            filtered: false,
            defaultFilteredValue: [],
            filters: getPlatformInstanceFilters(dataAssetDataProducts),
            onFilter: (value: any, record) =>
                record?.modalities?.some(
                    (modality) => (modality as DataProductModality)?.platformInstance?.instanceId === value,
                ),
            render: (record) => (
                <List
                    size="small"
                    dataSource={record?.modalities}
                    renderItem={(item) => (
                        <List.Item className="table-list-item">
                            <span>{(item as DataProductModality)?.platformInstance?.instanceId || '-'}</span>
                        </List.Item>
                    )}
                />
            ),
        },
        {
            title: '',
            key: 'X',
            width: 4,
            render: (record) => (
                <Button type="link" className="dataset-delete-row" onClick={() => onDeleteProd(record)}>
                    <img className="card-delete-icon" src={deleteIcon} alt="delete" />
                </Button>
            ),
        },
    ];

    return (
        <div>
            {dataAssetDataProducts?.length > 0 && (
                <Table
                    onRow={(record) => {
                        return {
                            onClick: () => {
                                onChange?.(record);
                            },
                        };
                    }}
                    rowClassName={(record) => {
                        return record?.name === '' ? 'SelectedRow' : '';
                    }}
                    className="data-assets-products"
                    columns={columns}
                    dataSource={dataAssetDataProducts}
                    size="small"
                    pagination={{
                        showSizeChanger: true,
                        total: dataAssetDataProducts?.length || 0,
                        showTotal: (total) => `Total ${total} ${total > 1 ? 'items' : 'item'}`,
                    }}
                />
            )}
        </div>
    );
};

export default DataProductTable;
