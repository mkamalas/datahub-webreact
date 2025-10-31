import { DownloadOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import { Button, Checkbox, Col, DatePicker, Form, Modal, Row, Space, Spin, notification } from 'antd';
import moment, { Moment } from 'moment-timezone';
import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { NewStyledButton } from '../../../shared/styleUtils';
import { AccessGroupUsersAccessGroupUsersTableData } from '../accessGroupUser/ManageAccessGroupUsers';
import { DataProductsTableData } from '../dataproduct/ManageDataProduct';
import '../report.less';
import { SubscriptionsTableData } from '../subscription/ManageSubscriptions';
import { exportToExcelAndDownload } from '../utils';
import { LinkedResourcesTableData } from '../linkedResources/LinkedResources';

const { RangePicker } = DatePicker;

const FilterContainer = styled.div`
    && {
        padding-left: 24px;
    }
    margin-top: 8px;
    font-family: 'Enterprise Sans VF';
`;

const ButtonContainer = styled.div`
    && {
        padding-left: ${(props) => props.className};
    }
    margin-top: 8px;
    display: flex;
    justify-content: flex-end;
    align-items: center;
`;

const PageContainer = styled.span`
    width: 100%;
`;

const NotificationTitle = styled.div`
    color: var(--character-title-85, rgba(0, 0, 0, 0.85));
    font-family: "Enterprise Sans VF";
    font-size: 16px;
    font-style: normal;
    font-weight: 700;
    line-height: 24px; /* 150% */
    padding-top: 8px
`;

const NotificationDescription = styled.div`
    display: flex;
    justify-content: center;
    padding: 16px;
`;

const ExcelStatus = {
    UNDEFINED: 'undefined',
    STARTING: 'starting',
    STARTED: 'started',
};
interface FilterAndExportHeaderProps {
    isModalOpen: boolean;
    setIsModalOpen: Function;
    allColumns: Array<any>;
    currentColumns: Array<any>;
    excelTableData: Array<DataProductsTableData | SubscriptionsTableData | AccessGroupUsersAccessGroupUsersTableData | LinkedResourcesTableData>;
    dateRange?: Array<number>;
    setCurrentColumns: Function;
    modalSelectedColumns: Array<any>;
    setModalSelectedColumns: Function;
    setDateRange?: Function;
    setFetchReport?: Function;
    setTableData?: Function;
    setExcelData: Function;
    component: 'access_group_users' | 'data_products' | 'subscriptions' | 'linked_resources';
    clearColumnFilters: Function;
    isDone: boolean;
    isLoading?: boolean;
}

const FilterAndExportHeader = ({
    isModalOpen,
    setIsModalOpen,
    allColumns,
    currentColumns,
    excelTableData,
    dateRange,
    setCurrentColumns,
    modalSelectedColumns,
    setModalSelectedColumns,
    setDateRange,
    setFetchReport,
    setTableData,
    setExcelData,
    component,
    clearColumnFilters,
    isDone,
    isLoading,
}: FilterAndExportHeaderProps) => {
    const [tempColList, setTempColList] = useState(modalSelectedColumns);

    function handleOk() {
        setIsModalOpen(false);
        setModalSelectedColumns(tempColList);
        setCurrentColumns(() => {
            const selectedCols = tempColList;
            if (selectedCols.length < allColumns.length) {
                selectedCols.unshift(allColumns[0]);
            }
            return selectedCols;
        });
    }

    const handleCancel = () => {
        setIsModalOpen(false);
        setTempColList(modalSelectedColumns);
    };

    const clearAll = () => {
        setTempColList([]);
    };

    const selectAll = () => {
        setTempColList(allColumns.slice(1));
    };

    const onChange = (checkedValues) => {
        const selectedCols = allColumns.filter((cols) => {
            return checkedValues.includes(cols.title);
        });
        setTempColList(selectedCols);
    };

    // Action buttons for the modal, used for selecting columns
    const actionButtons = (
        <ButtonContainer>
            <Button type="text" style={{ fontWeight: 900, color: '#0066F5' }} onClick={clearAll} id='report-filter-clear-all'>
                Clear All
            </Button>
            <Button type="text" style={{ fontWeight: 900, color: '#0066F5' }} onClick={selectAll} id='report-filter-select-all'>
                Select All
            </Button>
            <NewStyledButton
                isPrimary={false}
                baseColor="#0066F5"
                style={{ fontWeight: 900 }}
                onClick={handleCancel}
                shape="round"
                id='report-filter-cancel'
            >
                Cancel
            </NewStyledButton>
            <NewStyledButton
                isPrimary
                baseColor="#0066F5"
                style={{ fontWeight: 900 }}
                onClick={handleOk}
                type="primary"
                shape="round"
                id='report-filter-apply'
            >
                Apply
            </NewStyledButton>
        </ButtonContainer>
    );

    // Notification for Download
    const openNotification = () => {
        notification.info({
            key: 'lcra-excel-download',
            message: <NotificationTitle>Preparing your download</NotificationTitle>,
            description:
            <NotificationDescription>
                <Spin />
            </NotificationDescription>
                ,
            placement: 'bottomRight',
            duration: null,
            icon: <ExclamationCircleOutlined style={{color:'#1890FF', fontSize:'22px'}} />,
            closeIcon: null,
        });
    };

    const closeNotification = () => {
            notification.destroy();
    };

    const showFailedDownloadNotification = (description: string) => {
        notification.destroy();
        notification.error({
            message: 'Download Failed',
            description: description,
            placement: 'bottomRight',
            duration: 5,
        });
    };
    
    const transformGenericEntityPropertiesToExcelRow = (
        data: DataProductsTableData | SubscriptionsTableData | AccessGroupUsersAccessGroupUsersTableData | LinkedResourcesTableData,
    ) => {
        return currentColumns?.map((col) => data[col.dataIndex]);
    };
    
    const [excelDownloadStatus, setExcelDownloadStatus] = useState(ExcelStatus.UNDEFINED);

    const exportExcel = async () => {

        const excelHeader = currentColumns?.map((col) => col.title) as Array<string>;
        let excelData = excelTableData?.map((data) => {
            return transformGenericEntityPropertiesToExcelRow(data);
        }) as Array<Array<string>>;
        // title e.g. -> DATA_PRODUCTS_01-01-2023_12-31-2023.xlsx
        let title = component.toUpperCase();
        if (dateRange) {
            const start = moment.utc(dateRange[0]).format('MM-DD-YYYY');
            const end = moment.utc(dateRange[1]).format('MM-DD-YYYY');
            title += `_${start}_${end}`;
        }
        if (component === 'data_products') {
            if (excelData.length === 0) {
                showFailedDownloadNotification('Select a valid filter to populate data and download Excel file.');
                return;
            }
            if (excelHeader.includes('Classifications')) {
                excelHeader.push('PHI');
                excelHeader.push('PII');
                excelHeader.push('PCI');
                excelHeader.push('Confidential Proprietary');
                const classificationInfo = excelTableData?.map((data) => {
                    const info = new Array<string>();
                    if (data.classifications.includes('PHI')) {
                        info.push('YES');
                    } else {
                        info.push('NO');
                    }
                    if (data.classifications.includes('PII')) {
                        info.push('YES');
                    } else {
                        info.push('NO');
                    }
                    if (data.classifications.includes('PCI')) {
                        info.push('YES');
                    } else {
                        info.push('NO');
                    }
                    if (data.classifications.includes('ConfidentialProprietary')) {
                        info.push('YES');
                    } else {
                        info.push('NO');
                    }
                    return info;
                });
                excelData = excelData.map((row, idx) => row.concat(classificationInfo[idx]));
                excelData = excelData.map((row) => {
                    row.splice(excelHeader.indexOf('Classifications'), 1);
                    return row;
                });
                excelHeader.splice(excelHeader.indexOf('Classifications'), 1);
            }
            excelHeader.push('Product URL');
            if (excelHeader.includes('Status')) {
                excelHeader.push('Status URL');
            }
            const allHyperlinks = excelTableData?.map((data) => {
                const links = [data.nameHyperlink];
                if (excelHeader.includes('Status URL')) {
                    links.push(data.statusHyperlink);
                }
                return links;
            });
            excelData = excelData.map((row, idx) => row.concat(allHyperlinks[idx]));
        } else if (component === 'subscriptions') {
            if (excelData.length === 0) {
                showFailedDownloadNotification('Select a valid filter to populate data and download Excel file.');
                return;
            }
            excelHeader.push('Subscription URL');
            if (excelHeader.includes('Status')) {
                excelHeader.push('Status URL');
            }
            if (excelHeader.includes('Product Subscribed To')) {
                excelHeader.push('Product Subscribed To URL');
            }
            const allHyperlinks = excelTableData?.map((data) => {
                const links = [data.nameHyperlink];
                if (excelHeader.includes('Status URL')) {
                    links.push(data.statusHyperlink);
                }
                if (excelHeader.includes('Product Subscribed To URL')) {
                    links.push(data.subscribedToHyperlink);
                }
                return links;
            });
            excelData = excelData.map((row, idx) => row.concat(allHyperlinks[idx]));
        } else if (component === 'access_group_users') {
            if (excelData.length === 0) {
                showFailedDownloadNotification('Table is empty, failed to download Excel file.');
                return;
            }
            excelHeader.push('Access Group URL');
            const allHyperlinks = excelTableData?.map((data) => {
                return data['accessGroupHyperlink'];
            }) as Array<string>;
            excelData = excelData?.map((row, idx) => row.concat(allHyperlinks[idx]));
        } else{
            if (excelData.length === 0) {
                showFailedDownloadNotification('Table is empty, failed to download Excel file.');
                return;
            }
            excelHeader.push('Linked Resources URL');
            const allHyperlinks = excelTableData?.map((data) => {
                return data['linkedResourceHyperlink'];
            }) as Array<string>;
            excelData = excelData?.map((row, idx) => row.concat(allHyperlinks[idx]));
        }
        exportToExcelAndDownload(title, component, [excelHeader, ...excelData]);
        setExcelDownloadStatus(ExcelStatus.UNDEFINED);
        closeNotification();
    };

    useEffect(() => {
        if (excelDownloadStatus === ExcelStatus.STARTING) {
            openNotification();
        }
        if (isDone && excelDownloadStatus === ExcelStatus.STARTING) {
            setExcelDownloadStatus(ExcelStatus.STARTED);
            exportExcel();
        }
    }, [isDone, excelDownloadStatus]);

    const [defaultDateRange] = useState<{
        startDate: any;
        endDate: any;
    }>({
        startDate: moment().utcOffset(0, true).startOf('M'),
        endDate: moment().utcOffset(0, true).endOf('M'),
    });

    // Sets the default date range to null on initial render
    // Ensure getDefaultDateRange returns a tuple
    const getDefaultDateRange = (): [Moment | null, Moment | null] => {
        return [null, null];
    };

    // Sets the start/end date value based on the current state of dateRange
    // Ensure getFormattedDateRange returns a tuple or undefined
    const getFormattedDateRange = (dateRange?: Array<number>): [Moment | null, Moment | null] | undefined => {
        if (!dateRange || dateRange?.length === 0) {
            return undefined;
        }
    
        const startDate = dateRange[0] ? moment(dateRange[0]) : null;
        const endDate = dateRange[1] ? moment(dateRange[1]) : null;
    
        return [startDate, endDate];
    };

    return (
        <>
            <FilterContainer>
                <Form layout="vertical">
                    <Row>
                        <Space direction="horizontal">
                            {(component !== 'access_group_users' && component !== 'linked_resources') ? (
                                <Form.Item label="Date range (Submission date)">
                                    <RangePicker
                                        defaultValue={getDefaultDateRange()}
                                        value={getFormattedDateRange(dateRange)} 
                                        style={{ width: 240, border: '1px solid #4B4D4F', borderRadius: '4px' }}
                                        separator="-"
                                        onOpenChange={(open) => {
                                            if (open && setDateRange) {
                                                setDateRange([null, null]); // Reset startDate and endDate to null when the date picker is opened
                                            }
                                        }}
                                        onChange={(d: any) => {
                                            if (d && setDateRange && setFetchReport) {
                                                setDateRange([
                                                    moment(d[0]).local().startOf('day').valueOf(), // Use local timezone
                                                    moment(d[1]).local().endOf('day').valueOf(),   // Use local timezone
                                                ]);
                                                setFetchReport(true);
                                            } else if (!d && setTableData) {
                                                setTableData([]);
                                                clearColumnFilters();
                                                setExcelData([]);
                                            }
                                        }}
                                    />
                                </Form.Item>
                            ) : null}

                            <ButtonContainer className={(component !== 'access_group_users' && component !== 'linked_resources') ? '24px' : '0px'}>
                                <Form.Item label="Column filter">
                                    <NewStyledButton
                                        isPrimary
                                        baseColor="#0066F5"
                                        className="report-btn"
                                        shape="round"
                                        style={{ fontWeight: 'bold' }}
                                        onClick={() => setIsModalOpen(true)}
                                        id='report-filter-columns'
                                    >
                                        Columns ({modalSelectedColumns.length - 1})
                                    </NewStyledButton>
                                </Form.Item>
                            </ButtonContainer>
                            <Modal
                                open={isModalOpen}
                                onCancel={handleCancel}
                                closable
                                width={(component !== 'access_group_users' && component !== 'linked_resources') ? 1100 : 500}
                                footer={actionButtons}
                                style={{ fontFamily: 'Enterprise Sans VF' }}
                            >
                                <Checkbox.Group
                                    style={{ width: '100%' }}
                                    onChange={onChange}
                                    value={tempColList.map((col) => col.title)}
                                >
                                    <Row gutter={[12, 15]}>
                                        {allColumns.slice(1).map((col) => (
                                            <Col span={(component !== 'access_group_users' && component !== 'linked_resources') ? 6 : 10} key={col.title}>
                                                <Checkbox value={col.title}>{col.title}</Checkbox>
                                            </Col>
                                        ))}
                                    </Row>
                                </Checkbox.Group>
                            </Modal>
                            <ButtonContainer>
                                <Form.Item label="Export">
                                    <NewStyledButton
                                        isPrimary
                                        baseColor="#0066F5"
                                        className="report-btn"
                                        shape="round"
                                        style={{ fontWeight: 'bold' }}
                                        icon={<DownloadOutlined />}
                                        onClick={() => setExcelDownloadStatus(ExcelStatus.STARTING)}
                                        disabled={isLoading || !isDone}
                                        id='report-export-excel'
                                    >
                                        Export Excel
                                    </NewStyledButton>
                                </Form.Item>
                            </ButtonContainer>
                        </Space>
                    </Row>
                </Form>
            </FilterContainer>
        </>
    );
};

export default FilterAndExportHeader;