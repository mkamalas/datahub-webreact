import React, {useEffect, useState} from "react";
import {Button, Form, Input, message, Modal, Tooltip} from "antd";
import {Link} from "react-router-dom";
import styled from "styled-components/macro";
import { SearchOutlined } from "@ant-design/icons";
import Approved from "../../../images/ApprovedIcon.svg";
import Denied from "../../../images/DeniedIcon.svg";
import TriangleWarning from "../../../images/TriangleWarning.svg";
import Pending from "../../../images/PendingIcon.svg";
import VisibilityOn from "../../../images/VisibilityOn.svg";
import deleteIcon from "../../../images/deleteIcon.svg";
import { useEntityRegistry } from '../../useEntityRegistry';
import {
    useGetDatasetProposalAggregationsQuery
} from '../../../graphql/mlEnrichments.generated';
import { EntityType } from '../../../types.generated';
import { StyledTable } from "../../entity/shared/components/styled/StyledTable";
import {PredictionJobStatusMap} from "./ProposalRunStatus";

interface OnChangeHandler {
    (e): void;
}
type DatasetProps = {
    tableRecords: string[];
    onChange?: OnChangeHandler;
    reviewPage?: boolean;
    setMLEnhancementRecords?: any;
};
type DsObj = {
    urn: string;
    displayName: string;
    technicalName: string;
    removed: boolean;
    exists: boolean;
};
type PredictionAttributeProps = {
    status: string;
    count: number;
};
type PredictionAttributePropsMap = {
    [key: string]: PredictionAttributeProps[];
};
enum DatasetPredictionStatus {
    PENDING = 'Review Required',
    ACCEPTED = 'Reviewed',
    REJECTED = 'Rejected',
    EDITED = 'Review in Process',
    FAILED = 'Failed',
    PREDICTION_IN_PROCESS = 'Prediction in Progress',
    PREDICTIONS_COMPLETED = 'Prediction in Progress',
    REVIEW_IN_DRAFT = 'Review in Progress',
    REVIEW_COMPLETED = 'Review Completed',
}
const IconMap = {
    [DatasetPredictionStatus.PENDING]: TriangleWarning,
    [DatasetPredictionStatus.ACCEPTED]: Approved,
    [DatasetPredictionStatus.REJECTED]: Denied,
    [DatasetPredictionStatus.FAILED]: Denied,
    [DatasetPredictionStatus.EDITED]: VisibilityOn,
    [DatasetPredictionStatus.PREDICTION_IN_PROCESS]: Pending,
    [DatasetPredictionStatus.REVIEW_IN_DRAFT]: Pending,
    [DatasetPredictionStatus.PREDICTIONS_COMPLETED]: Pending,
    [DatasetPredictionStatus.REVIEW_COMPLETED]: Approved,
};

type DatasetRec = {
    urn: string;
    name: string;
    type: string;
    predictionAttributes: PredictionAttributePropsMap;

};
const getDatasetPredictionStatusKey = (value: string): string | undefined => {
    for (const key in PredictionJobStatusMap) {
        if (PredictionJobStatusMap[key as keyof typeof PredictionJobStatusMap] === value) {
            return key;
        }
    }
    return undefined;
}
const StyledSearchBar = styled(Input)`
    &&& {
        border: 1px solid #595959 !important;
        height: 34px;
        width: 220px;
        border-radius: 4px;
        float: right;
        margin-top: 16px;
        margin-right: 20px;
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

export const DatasetTableRepMLEnrichments = ({ tableRecords, onChange, reviewPage, setMLEnhancementRecords }: DatasetProps): JSX.Element => {

    const entityRegistry = useEntityRegistry();
    const [currentPage, setCurrentPage] = useState(0);
    const pageSize = 10;
    const [tableData, setTableData] = useState([] as DatasetRec[]);
    const [predictionAttributesMap, setPredictionAttributesMap] = useState([] as PredictionAttributePropsMap[]);
    const [searchedText, setSearchedText] = useState<string>('');
    const updatedDatasource = tableData.filter(
        (elem) =>
            elem.name.toLowerCase().includes(searchedText.toLowerCase()) ||
            elem.type.toLowerCase().includes(searchedText.toLowerCase()),
    );
    const platformPrefix = 'urn:li:dataPlatform:';
    const urnPrefix = `urn:li:dataset:(${platformPrefix}`;
    const [dsUrns, setDsUrns] = useState([] as string[]);
    const {data: dataProposalAgg, loading: loadingProposalAgg, error: errorProposalAgg} = useGetDatasetProposalAggregationsQuery(
        {
            variables: {
                input: {
                    urns: dsUrns,
                }
            }, skip: dsUrns.length == 0,
        }
    );
    let newDsUrns = [] as string[];
    const onDeleteProd = (record) => {
        Modal.confirm({
            title: `Are you sure you want to remove ${record.name}?`,
            okText: 'Yes',
            cancelText: 'No',
            closable: true,
            onOk() {
                setTableData((pre) => {
                    const dataset = pre.filter((item) => item.urn !== record.urn);
                    const updatedRecords = dataset?.map((index) =>
                        JSON.stringify({
                            urn: index.urn,
                            displayName: index.name,
                            type: EntityType.Dataset,
                        }),
                    );
                    newDsUrns = dataset.map((index) => index.urn);
                    setDsUrns(newDsUrns);
                    setMLEnhancementRecords && setMLEnhancementRecords(updatedRecords || []);
                    return dataset;
                });
            },
            onCancel() {
                message.error({ content: 'Dataset not deleted', duration: 1 });
            },
        });
    };
    const newTableData = [] as DatasetRec[];

    const columns = [
        {
            title: 'Dataset Name',
            dataIndex: 'name',
            sorter: ({ name: a }, { name: b }) => a.localeCompare(b),
            width: 45,
            ellipsis: true,
            render: (text, record) => (
                <>
                    <Tooltip title={record.name} >
                        <Link to={entityRegistry.getEntityUrl(EntityType.Dataset, record?.urn)} target="_blank">
                            {record.name}
                        </Link>
                    </Tooltip>
                </>
            ),
        },
        {
            title: 'Prediction Status',
            dataIndex: 'predictionAttributes',
            filtered: false,
            width: 45,
            render: (text, record) => {
                const attributeMap = predictionAttributesMap?.find((map) => map?.[record?.urn]);
                const attribute = attributeMap?.[record?.urn];
                return (
                    <div>
                        {attribute?.map((attr) => (
                            attr.status &&(
                                <div style={{width:'400px'}}>
                                    <Link to={`/mlenrichments?dsUrn=${record?.urn}&runStatus=${getDatasetPredictionStatusKey(attr.status)}`} target="_blank" >
                                        <img src={IconMap[attr.status]} alt="icon" className="icon-image" style={{ display: 'inline-block' }} />
                                        {attr.status} [{attr.count}]
                                    </Link>
                                </div>
                            )
                        ))}
                    </div>
                );
            },
        },
        {
            title: 'Action',
            key: 'X',
            width: 10,
            render: (record) => (
                <Button
                    type="link"
                    className="dataset-delete-row"
                    hidden={tableData.length === 1}
                    onClick={() => onDeleteProd(record)}
                >
                    <img className="card-delete-icon" src={deleteIcon} alt="delete" />
                </Button>
            ),
        },

    ]

    useEffect(() => {
        tableRecords.forEach((result) => {
            const resultObj: DsObj = JSON.parse(result);
            const rec = resultObj?.urn.split(',');
            const datasetType = rec?.[0]?.replace(urnPrefix, '');
            const dsName = resultObj?.displayName || '';
            const predictionAttributesDummy = {} as PredictionAttributePropsMap;
            predictionAttributesDummy[resultObj.urn] =  [{ status: '', count: 0 }];
            const predictionAttributes =
                predictionAttributesMap?.find((map) => map?.[resultObj.urn]) || predictionAttributesDummy;

            newTableData.push({
                urn: resultObj.urn || '',
                name: dsName,
                type: datasetType || '', // This stores the platform
                predictionAttributes,
            });
            newDsUrns.push(resultObj.urn);
            setDsUrns(newDsUrns);
        });
        setTableData(newTableData);
    }, [tableRecords]);

    useEffect(() => {
        if (dsUrns){
            if (!loadingProposalAgg && errorProposalAgg) {
                message.error(`Error fetching datasets: ${errorProposalAgg.message}`, 5);
            }
            const predictionPropsMap = [] as PredictionAttributePropsMap[];
            dataProposalAgg?.getDatasetProposalAggregations?.datasetProposals?.forEach((datasetProposal) =>{
                let predictionProps = [] as PredictionAttributeProps[];
                const dsUrn = datasetProposal?.datasetUrn || ''
                datasetProposal?.proposalFacets?.aggregations?.forEach((aggregation) =>{
                    const attr = {} as PredictionAttributeProps;
                    const aggValue = aggregation?.value;
                    aggregation?.value && aggregation?.value !== 'None' ? attr.count = aggregation?.count : attr.count = 0;
                    aggregation?.value && aggregation?.value !== 'None' ? attr.status = PredictionJobStatusMap[aggValue] : attr.status = '';

                    if (aggValue === 'INITIATED' || aggValue === 'PROCESSING' || aggValue === 'PREDICTIONS_COMPLETED') {
                        const existingAttr = predictionProps.find(prop => prop.status === 'Prediction in Progress');
                        if (existingAttr) {
                            existingAttr.count += aggregation?.count;
                            predictionProps = predictionProps.filter(prop => prop.status !== 'Prediction in Progress');
                        }
                        attr.count = existingAttr?.count || aggregation?.count;
                    }
                    predictionProps.push(attr);
                })
                predictionPropsMap.push({ [dsUrn]: predictionProps });
                setPredictionAttributesMap(predictionPropsMap);
            })
        }
    }, [dataProposalAgg, loadingProposalAgg, errorProposalAgg, dsUrns]);
    return (
        <div style={{ maxWidth: '900px' }}>
            <div>
                {!reviewPage && (
                    <Form layout="vertical">
                        <Form.Item style={{ paddingTop: '14px' }}>
                            <StyledSearchBar
                                prefix={<SearchIcon style={{ color: '#8C8C8C' }} />}
                                size="large"
                                placeholder="Search in datasets..."
                                style={{ width: '371px', border: '1px solid #5A81AF' }}
                                type="search"
                                value={searchedText}
                                allowClear
                                onChange={(e) => {
                                    setSearchedText(e.target.value);
                                    setCurrentPage(0);
                                }}
                            />
                        </Form.Item>
                    </Form>
                )}
                <StyledTable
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
                    className={!reviewPage ? 'RegisterDatasetsTable' : 'ReviewDatasetsTable'}
                    columns={columns}
                    dataSource={updatedDatasource}
                    size="small"
                    pagination={{
                        simple: true,
                        pageSize,
                        current: currentPage + 1,
                        total: updatedDatasource.length || 0,
                        onChange: (page) => {
                            setCurrentPage(page - 1);
                        },
                    }}
                />
            </div>
        </div>
    );
};