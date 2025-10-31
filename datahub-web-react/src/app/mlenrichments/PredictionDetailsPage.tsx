/* eslint-disable no-nested-ternary */
import React, {useEffect, useState} from "react";
import { Link } from "react-router-dom";
import { useParams } from "react-router";
import styled from "styled-components/macro";
import { SearchOutlined } from '@ant-design/icons';
import { Row, TableColumnsType, Popover, Form, Input, Tooltip, message } from "antd";
import moment from "moment/moment";
import {useGetSearchResultsWithRelationshipsQuery} from "../../graphql/search.generated";
import {
    EntityType, MlEnrichmentsRunJobStatus,
    MetadataProposalInput,
    MlEnrichmentsRun,
    ProposalStatus
} from "../../types.generated";
import LeftArrow from "../../images/Left-Arrow.svg";
import Accept from "../../images/Accept.svg";
import Accepted from "../../images/Accepted.svg";
import Modify from "../../images/Modify.svg";
import Modified from "../../images/Modified.svg";
import DenyNew from "../../images/DenyNew.svg";
import Denied from "../../images/Denied.svg";
import xicon from "../../images/xicon.svg";
import QuestionCircle from "../../images/QuestionCircle.svg";
import TickIcon from "../../images/TickIcon.svg";
import './MLEnrichmentsPage.less';
import Warning from "../../images/warning.svg";
import File from "../../images/File.svg";

import {ProposalRunStatus} from "./components/ProposalRunStatus";
import { StyledMlModal } from './components/StyledMlModal';
import { MlBanner } from './components/MlBanner';
import { useUpdateMlEnrichmentsRunMutation, useUpdateMlEnrichmentsRunInfoMutation } from "../../graphql/mlEnrichments.generated";
import { useGetAuthenticatedUser } from "../useGetAuthenticatedUser";
import { useEntityRegistry } from '../useEntityRegistry';
import { StyledTable } from '../entity/shared/components/styled/StyledTable';
import { NewStyledButton } from '../shared/styleUtils';
import { OwnerPreview } from '../dataforge/components/OwnerPreview';
import { EntityTitle } from "../entity/shared/containers/profile/header/EntityName";
import { DirectIdentifierSelect } from "./components/DirectIdentifierSelect";
import { QuestionIconToolTip } from "./components/QuestionIconToolTip";
import AISparkleBlueIcon from '../../images/AISparkleBlueIcon.svg';
import { GetGlossaryNameForDataProtection } from "@app/dataforge/shared";

interface EntityNameProps{
    key: string;
    proposalUrn: string;
    entityTechName: string;
    fieldTechName: string | any;
    entityExistingName: string | any;
    entityPredictedName: string | any;
    accepted?: boolean;
    denied?: boolean;
    modified?: boolean;
    takeInput?: boolean;
    disableAccept?: boolean;
    disableModify?: boolean;
    disableDeny?: boolean;
    autoPredictionFlow?: boolean;
    entityUrn?: string;
}

const StyledSearchBar = styled(Input)`
    &&& {
        border: 1px solid #595959 !important;
        height: 34px;
        width: 220px !important;
        border-radius: 4px;
        float: right;
        margin-top: 8px;
        margin-right: 16px;
        margin-bottom: -16px;
    }
    > .ant-input {
        font-size: 14px;
    }
`;
const sharedInputStyles = `
    padding-top: 7px;
    margin-top: -8px;
    background: #FFFFFF;
    border: 1px solid #595959;
    border-radius: 4px;
    font-size: 14px;
`;


const StyledColInput = styled(Input)`
    &&& {
        ${sharedInputStyles}
        width: 210px;
    }
    > .ant-input {
        height: 32px !important;
    }
`;

const StyledColTextArea = styled(Input.TextArea)`
    &&& {
        ${sharedInputStyles}
        width: 350px;
        height: 82px !important;
        border: 1px solid black;
    }
    > .ant-input {
        height: 32px !important;
    }
`;
const SearchIcon = styled(SearchOutlined)`
    svg {
        height: 15px;
        width: 15px;
    }
`;
const PredictionInformationDivParent = styled.div `
    display: flex;
    flex-direction: row;
    justify-content: space-between;
    width: 87%;
    margin-top: -6px;
`;
const PredictionInformationDivChild = styled.div `
    display: flex;
    align-items: center;
    flex-direction: row;
`;

export const PredictionDetails=(): JSX.Element => {

    const { urn } = useParams<{ urn: string }>();
    const [filterText, setFilterText] = useState<string>('');
    const [originalPredictedNameProps, setOriginalPredictedNameProps] = useState<EntityNameProps[]>([]);
    const [predictionDetails, setPredictionDetails] = useState<any>(null);
    const [modifiedPredictedNameProps, setModifiedPredictedNameProps] = useState<EntityNameProps[]>([]);
    const [emptyPredictedValuesCount, setEmptyPredictedValuesCount] = useState<number>(0);
    const [form] = Form.useForm()
    const [modalVisible, setModalVisible] = useState(false);
    const [updatePredictions] = useUpdateMlEnrichmentsRunMutation();
    const [updatePredictionsInfo] = useUpdateMlEnrichmentsRunInfoMutation();
    const user = useGetAuthenticatedUser();
    const [currentPage, setCurrentPage] = useState(0);
    const [pageSize, setPageSize ]= useState(10);
    const entityRegistry = useEntityRegistry();
    const [modalTitle, setModalTitle] = useState<string>();
    const [actionType, setActionType] = useState<string>('');
    const [modalOkText, setModalOkText] = useState<string>();
    const [modalCancelText, setModalCancelText] = useState('Go to "Predictions"');
    const [modalMessage, setModalMessage] = useState<string>();
    const proposalUrnPrefix = 'urn:li:metadataProposal:';
    const mlEnrichmentsRunPrefix = 'urn:li:mlEnrichmentsRun:';
    const [isPredictedNameFound, setIsPredictedNameFound] = useState<boolean>(true);
    const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
    const [resetPredictions, setResetPredictions] = useState<boolean>(false);
    const [isEditing, setIsEditing] = useState(false);
    const predictionName = predictionDetails && (predictionDetails[0]?.proposalName ? predictionDetails[0]?.proposalName : predictionDetails[0]?.predictionId);
    const [updatedPredictionName, setUpdatedPredictionName] = useState(predictionName);

    const { data, loading , error } = useGetSearchResultsWithRelationshipsQuery({
        variables: {
            input: {
                type: EntityType.MlenrichmentsRun,
                query: '*',
                start: 0,
                count: 1,
                orFilters:[{
                    and:[{
                        field:"urn",
                        values:[urn]
                    }]
                }]
            },
        }, skip: !urn
    });

    const onSaveDraft = (values) => {
        const metadataProposals = [] as MetadataProposalInput[];
        modifiedPredictedNameProps.forEach(value => {
            const metadataProposal = {
                id: value.proposalUrn.substring(proposalUrnPrefix.length, urn.length),
                entityUrn: value.entityUrn || value.key,
                existingValue: value.entityExistingName,
                proposalStatus: value.accepted? ProposalStatus.Accepted : value.denied? ProposalStatus.Rejected : value.modified? ProposalStatus.Edited : ProposalStatus.PredictionInProcess,
                proposalValue: originalPredictedNameProps.find((dsName) => dsName.key === value.key)?.entityPredictedName || '',
                modifiedProposalValue: value.modified? value.entityPredictedName : '',
                autoPredictionFlow: value.autoPredictionFlow,
            }
            metadataProposals.push(metadataProposal);
        })
        const predictedValueReviewed = metadataProposals.filter((metadataProposal) => metadataProposal.proposalStatus !== ProposalStatus.PredictionInProcess);
        if (predictedValueReviewed.length === 0) {
            setModalAttributes(true,  'Attention: Nothing for Save draft!', 'Ok', '', 'Atleast one of the predicted values require review before save draft.');
            return;
        }
        updatePredictions({
            variables: {
                urn,
                input: {
                    id: urn.substring(mlEnrichmentsRunPrefix.length, urn.length).replace(/:description|:glossary_term/g, ''),
                    proposalName: updatedPredictionName,
                    mlEnrichmentsRunJobStatus: MlEnrichmentsRunJobStatus.ReviewInDraft,
                    modelUrn: predictionDetails[0]?.modelUrn,
                    requestor: user?.corpUser?.urn,
                    metadataProposals: predictedValueReviewed,
                    proposalRequestId: predictionDetails[0]?.predictionId,
                    proposalAttributeType: predictionDetails[0]?.proposalAttributeType,
                }
            }
        });
        setModalAttributes(true, 'Review saved as draft!', 'Ok', '',
                    `Review of prediction <i>${  predictionDetails[0]?.predictionId  }</i> has been saved.`,
                    'SaveDraft');
    }

    const onSubmit = (values) => {
        const metadataProposalsNew = [] as MetadataProposalInput[]
        modifiedPredictedNameProps.forEach(value => {
            const metadataProposal = {
                id: value.proposalUrn.substring(proposalUrnPrefix.length, urn.length),
                entityUrn: value.entityUrn || '',
                existingValue: value.entityExistingName,
                proposalStatus: value.accepted? ProposalStatus.Accepted : value.denied? ProposalStatus.Rejected : value.modified? ProposalStatus.Edited : ProposalStatus.PredictionInProcess,
                proposalValue: originalPredictedNameProps.find((dsName) => dsName.key === value.key)?.entityPredictedName || '',
                modifiedProposalValue: value.modified? value.entityPredictedName : '',
                autoPredictionFlow: value.autoPredictionFlow,
            }
            metadataProposalsNew.push(metadataProposal);
        })
        const predictionNotReviewed = metadataProposalsNew.find((metadataProposal) => metadataProposal.proposalStatus === ProposalStatus.PredictionInProcess);
        if (predictionNotReviewed) {
            setResetPredictions(false);
            setModalAttributes(true,  'Attention: Prediction Review in progress!', 'Ok', '', 'All the predicted values require review before submission.', undefined);
            return;
        }
        updatePredictions({
            variables: {
                urn,
                input: {
                    id: urn.substring(mlEnrichmentsRunPrefix.length, urn.length).replace(/:description|:glossary_term/g, ''),
                    proposalName: updatedPredictionName,
                    mlEnrichmentsRunJobStatus: MlEnrichmentsRunJobStatus.Reviewed,
                    modelUrn: predictionDetails[0]?.modelUrn,
                    requestor: user?.corpUser?.urn,
                    metadataProposals: metadataProposalsNew,
                    proposalRequestId: predictionDetails[0]?.predictionId,
                    proposalAttributeType: predictionDetails[0]?.proposalAttributeType,
                }
            }
        });
        setModalAttributes(true, 'Review completed!', 'Ok', 'Go to "Predictions"',
                    `Review of prediction <i>${  predictionDetails[0]?.predictionId  }</i> has been completed. <br><br> All the predicted values have been reviewed and submitted successfully.`,
                    'DatasetBusinessNameReviewed');
    }
    function setModalAttributes(visible, title, okText, cancelText, messageNew, type?) {
        setModalVisible(visible);
        setModalTitle(title);
        setModalOkText(okText);
        setModalCancelText(cancelText);
        setModalMessage(messageNew);
        setActionType(type);
    }
    const getFieldTechNameFromUrn = (urnInput) => {
        let fieldTechName = '';
        if (urnInput.includes('schemaField')) {
            const tempStr = urnInput.substring(urnInput.lastIndexOf(':') + 1, urnInput.length);
            fieldTechName = tempStr.substring(tempStr.indexOf(')') + 2, tempStr.lastIndexOf(')'));
        }
        return fieldTechName;
    }
    const getEntityNameProps = (result) => {
        const resultJson = JSON.stringify(result);
        const resultJsonParsed = JSON.parse(resultJson);
        const dsNames: EntityNameProps[] = [];
        resultJsonParsed.entity?.metadataProposals?.relationships?.forEach((relationship) => {
            const fieldName = getFieldTechNameFromUrn(relationship?.entity?.info.entityUrn);
            dsNames.push({
                key: relationship?.entity?.info?.entityUrn +":"+relationship?.entity?.info?.proposalValue || relationship?.entity?.info?.entityUrn || '',
                entityUrn: relationship?.entity?.info?.entityUrn || '',
                proposalUrn: relationship?.entity?.urn || '',
                entityTechName: relationship?.entity?.info?.entity?.name?.toLowerCase() || '',
                fieldTechName: fieldName,
                entityExistingName: relationship?.entity?.info?.existingValue || '',
                accepted: relationship?.entity?.info?.proposalStatus === ProposalStatus.Accepted,
                denied: relationship?.entity?.info?.proposalStatus === ProposalStatus.Rejected,
                modified: relationship?.entity?.info?.proposalStatus === ProposalStatus.Edited,
                entityPredictedName: (relationship?.entity?.info?.proposalStatus === ProposalStatus.Edited) ?
                    relationship?.entity?.info?.modifiedProposalValue : relationship?.entity?.info?.proposalValue,
                autoPredictionFlow: relationship?.entity?.info?.autoPredictionFlow || false,

            });
        });
        return dsNames;
    }
    
    const getDatasetUrnFromSchemaFieldUrn = (urnInput) => {
        let datasetUrn = urnInput;
        if (urnInput.includes('schemaField')) {
            datasetUrn = urnInput.substring(urnInput.indexOf('(') + 1, urnInput.lastIndexOf(','));
        }
        return datasetUrn;
    }
    const getEmptyPredictedValuesCount = (result) => {
        const resultJson = JSON.stringify(result);
        const resultJsonParsed = JSON.parse(resultJson);
        const emptyPredictedValues = resultJsonParsed.entity?.metadataProposals?.relationships?.filter((relationship) => relationship?.entity?.info?.proposalValue === '');
        return emptyPredictedValues?.length;

    }
    useEffect(() => {
        if (!error && !loading && data?.search?.searchResults) {
            const newDataSource = data?.search?.searchResults.map((result) => {
                const record = result?.entity as MlEnrichmentsRun;
                const resultJson = JSON.stringify(result);
                const resultJsonParsed = JSON.parse(resultJson);
                setOriginalPredictedNameProps(getEntityNameProps(resultJsonParsed));
                setModifiedPredictedNameProps(getEntityNameProps(resultJsonParsed));
                setEmptyPredictedValuesCount(getEmptyPredictedValuesCount(resultJsonParsed));
                return {
                    proposalName: record?.info?.proposalName || '',
                    predictionId: record?.info?.proposalRequestId || '',
                    status: record?.info?.mlEnrichmentsRunJobStatus || '',
                    statusDate: record?.info?.lastModified?.time || 0,
                    modelName: record?.info?.model?.name || '',
                    modelType: record?.info?.model?.properties?.mlModelType?.split('-')[1] || 'Generic',
                    proposalAttributeType: record.info?.proposalAttributeType || '',
                    modelUrn: record?.info?.model?.urn || '',
                    requestor: record?.info?.requestor || '',
                };
            });
            setPredictionDetails(newDataSource);
        }
    }, [data, loading, error]);

    const getPredictionName = (predictionDetailsInput) => {
        return predictionDetailsInput && (predictionDetailsInput[0]?.proposalName ? predictionDetailsInput[0]?.proposalName : predictionDetailsInput[0]?.predictionId);
    }
    useEffect(() => {
        setUpdatedPredictionName(getPredictionName(predictionDetails));
    }, [predictionDetails]);

    const disableFields = (dsName:EntityNameProps, flag:boolean, enableModify?:boolean) => {
        return {
            ...dsName,
            disableAccept: flag,
            disableModify: enableModify ? false : flag,
            disableDeny: flag,
        };
    }
    const matchWithPredictedValue = (key, predictedValue) => {
        const predictedNameFound = !!originalPredictedNameProps.find((dsName) =>
            dsName.entityPredictedName === predictedValue && dsName.key === key);

        return predictedNameFound;
    }
    const setPredictedValueFlags = (dsName, accepted, modified, denied) => {
        dsName.accepted = accepted;
        dsName.modified = modified;
        dsName.denied = denied;
    }
    
    useEffect(() => {

    }, [form]);
    const setDecision = (action, record?) => {
        const newDatasetNames = modifiedPredictedNameProps.map((dsProps) => {
            if (action === 'acceptAll' || action === 'declineAll') {
                if (selectedRowKeys.length === 0 || selectedRowKeys.includes(dsProps.key)){
                    return {
                        ...dsProps,
                        accepted: dsProps.modified ? false : (action === 'acceptAll'),
                        denied: dsProps.modified ? false : (action === 'declineAll'),
                    };
                }
            } else if (dsProps.key === record.key) {
                    switch (action) {
                        case 'accept':
                            dsProps.entityPredictedName = originalPredictedNameProps.find((dn) => dn.key === record.key)?.entityPredictedName;
                            dsProps.accepted? setPredictedValueFlags(dsProps, false, false, false): setPredictedValueFlags(dsProps, true, false, false);
                            form.setFieldsValue({[record.key]: dsProps.entityPredictedName});
                            break;
                        case 'modify':
                            setPredictedValueFlags(dsProps, false, false, false);
                            dsProps.takeInput = true;
                            break;
                        case 'deny':
                            dsProps.entityPredictedName = originalPredictedNameProps.find((dn) => dn.key === record.key)?.entityPredictedName;
                            dsProps.denied? setPredictedValueFlags(dsProps, false, false, false): setPredictedValueFlags(dsProps, false, false, true);
                            form.setFieldsValue({[record.key]: dsProps.entityPredictedName});
                            break;
                        case 'save':
                            const predictedValue = form.getFieldValue(record.key);
                            const predictedNameFound = matchWithPredictedValue(record.key, predictedValue);
                            setIsPredictedNameFound(predictedNameFound);
                            if (!predictedNameFound) {
                                dsProps.entityPredictedName = predictedValue;
                                setPredictedValueFlags(dsProps, false, true, false);
                                dsProps.takeInput = false;
                            } else {
                                dsProps = disableFields(dsProps, false);
                                dsProps.entityPredictedName = predictedValue;
                                setPredictedValueFlags(dsProps, false, false, false);
                                dsProps.takeInput = false;
                            }
                            break;
                        case 'cancel':
                            dsProps = disableFields(dsProps, false);
                            dsProps.takeInput = false;
                            isPredictedNameFound? setPredictedValueFlags(dsProps, false, false, false): setPredictedValueFlags(dsProps, false, true, false);
                            break;
                    }
                } else {
                    (action === 'modify') ? dsProps = disableFields(dsProps, true) : dsProps = disableFields(dsProps, false);
                }
            return dsProps;
        });
        if(newDatasetNames && newDatasetNames.length > 0) {
            setModifiedPredictedNameProps(newDatasetNames);
            handleUnCheckRows();
        }
    }
    const handleKeyDown = (event, record) => {
        if (event.key === 'Escape') {
            setDecision('cancel', record);
        } else if (event.key === 'Enter') {
            setDecision('save', record);
        }
    };
    const getBackGroundColor = (record) => {
        if (record.accepted || record.modified || record.denied) {
            return '#FFFFFF';
        }
        return '#FFE7BA';
    }

    const columnTitleType = (predictionDetails && predictionDetails[0]?.proposalAttributeType === 'DATASET_BUSINESS_NAME') ? 'Dataset' : 'Field';
    const getTitle = () => {
        if (!predictionDetails || !predictionDetails[0]) return null;
        return (
            <>
                {predictionDetails && predictionDetails[0]?.proposalAttributeType === "FIELD_DIRECT_IDENTIFIERS" && (
                    <p>{columnTitleType} Direct Identifiers <QuestionIconToolTip/></p>
                )}
                {predictionDetails && predictionDetails[0]?.proposalAttributeType === "BUSINESS_NAME" && (
                    <p>Dataset/Field Business Name</p>
                )}
                {predictionDetails && predictionDetails[0]?.proposalAttributeType === "DESCRIPTION" && (
                    <p>Dataset/Field Description</p>
                )}
                {(predictionDetails && predictionDetails[0]?.proposalAttributeType === "FIELD_BUSINESS_NAME" || predictionDetails && predictionDetails[0]?.proposalAttributeType === "DATASET_BUSINESS_NAME") && (
                    <p>{columnTitleType} Business Name</p>
                )}
            </>
        );
    };

    function getPredictedElement(record: EntityNameProps, strikeThrough?: boolean) {
        return (
                <Tooltip className="prediction-details-predicted-name" title={record.entityPredictedName}>
                <div style={predictionDetails && predictionDetails[0]?.proposalAttributeType === "DESCRIPTION" ? {
                    textDecorationLine: strikeThrough ? "line-through" : "none",
                    width: '350px',
                    display: '-webkit-box',
                    WebkitBoxOrient: 'vertical',
                    WebkitLineClamp: 3,
                    overflow: 'hidden',
                    whiteSpace: 'normal',
                } : { textDecorationLine: strikeThrough ? "line-through" : "none" }}>
                        {record.entityPredictedName}
                    </div>
                </Tooltip>
        )
    }

    function getPredictedGlossary(record: EntityNameProps, strikeThrough?: boolean) {
        return (
            <Tooltip className="prediction-details-predicted-name" title={record.entityPredictedName}>
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        backgroundColor: '#FFFFFF',
                        padding: '4px',
                        borderRadius: '12px',
                    }}
                >
                    <img
                        src={AISparkleBlueIcon}
                        alt="AISparkle"
                        style={{ marginRight: '4px' }}
                    />
                    <div style={{ textDecorationLine: strikeThrough ? 'line-through' : 'none' }}>
                        {GetGlossaryNameForDataProtection(record.entityPredictedName)}
                    </div>
                </div>
            </Tooltip>
        );
    }
    const columns: TableColumnsType<EntityNameProps> = [
        {
            title: 'Dataset Tech Name',
            sorter: (a, b) => a?.entityTechName?.localeCompare(b?.entityTechName),
            children: [
                {
                    dataIndex: 'entityTechName',
                    width: '40%',
                    key: 'entityTechName',
                    ellipsis: true,
                    
                    render: (_, record) =>(
                        <Tooltip title={record.entityTechName}>
                            <Link to={entityRegistry.getEntityUrl(EntityType.Dataset, getDatasetUrnFromSchemaFieldUrn(record?.key))} style={{ color: '#0066F5' }} target="_blank">
                                {record.entityTechName}
                            </Link>
                        </Tooltip>
                    ),
                },
           ],
        },
        ...(predictionDetails && (predictionDetails[0]?.proposalAttributeType === 'GLOSSARY_TERM') ?[
            {
                title: 'Predicted Glossary Term',
                width: '50%',
                dataIndex: 'entityPredictedName',
                key: 'entityPredictedName',
                ellipsis: true,
                sorter: (a, b) => a?.entityPredictedName?.localeCompare(b?.entityPredictedName),
                render: (_, record) => {
                    if (
                        predictionDetails &&
                        (predictionDetails[0]?.status === 'REVIEW_REQUIRED' || predictionDetails[0]?.status === 'REVIEW_IN_DRAFT')
                    ) {
                        return {
                            props: {
                                style: { background: getBackGroundColor(record) },
                            },
                            children: (
                                <div
                                    style={
                                        predictionDetails[0]?.proposalAttributeType === 'GLOSSARY_TERM'
                                            ? { display: 'flex', color: '#31629B', whiteSpace: 'normal' }
                                            : { display: 'flex', height: '25px', color: '#31629B' }
                                    }
                                >
                                    {record.denied
                                        ? getPredictedGlossary(record, true)
                                        : getPredictedGlossary(record)}
                                    <div className="decision-box">
                                        <input
                                            type="image"
                                            disabled={record.disableAccept}
                                            src={record.accepted ? Accepted : Accept}
                                            alt="Accept predicted value"
                                            onClick={() => setDecision('accept', record)}
                                        />
                                        <input
                                            type="image"
                                            disabled={record.disableDeny}
                                            src={record.denied ? Denied : DenyNew}
                                            alt="Deny predicted value"
                                            onClick={() => setDecision('deny', record)}
                                        />
                                    </div>
                                </div>
                            ),
                        };
                    } else {
                        return record.denied
                            ? getPredictedGlossary(record, true)
                            : getPredictedGlossary(record);
                    }
                },
            },
        ] : []),
        ...(predictionDetails && (predictionDetails[0]?.proposalAttributeType !== 'DATASET_BUSINESS_NAME' && predictionDetails[0]?.proposalAttributeType !== 'GLOSSARY_TERM')
            ? [
                {
                    title: 'Field Tech Name',
                    sorter: ({ fieldTechName: a }, { fieldTechName: b }) => (a || '{').localeCompare(b || '{'),
                    children: [
                        {
                            dataIndex: 'fieldTechName',
                            width: '30%',
                            key: 'fieldTechName',
                            ellipsis: true,
                            render: (_, record) => (
                                <Tooltip title={record.fieldTechName}>
                                    {record.fieldTechName}
                                </Tooltip>
                            ),
                        }
                   ],
                },
              ]
            : []),
        ...(predictionDetails && (predictionDetails[0]?.proposalAttributeType !== 'GLOSSARY_TERM')
            ? [
        {
            title: getTitle,
            children: [
                {
                    title: 'Existing Value',
                    dataIndex: 'entityExistingName',
                    width: '30%',
                    key: 'entityExistingName',
                    ellipsis: true,
                    sorter: (a, b) => a?.entityExistingName?.localeCompare(b?.entityExistingName),
                    render: (_, record) => (
                        <Tooltip title={record.entityExistingName}>
                            {record.entityExistingName}
                        </Tooltip>
                    ),
                },
                {
                    title: 'Predicted Value',
                    width: (predictionDetails && predictionDetails[0]?.proposalAttributeType === "DESCRIPTION") ? '50%' : '30%',
                    dataIndex: 'entityPredictedName',
                    key: 'entityPredictedName',
                    ellipsis: true,
                    sorter: (a, b) => a?.entityPredictedName?.localeCompare(b?.entityPredictedName),
                    render: (_, record) => (
                        predictionDetails && (predictionDetails[0]?.status === 'REVIEW_REQUIRED' || predictionDetails[0]?.status === 'REVIEW_IN_DRAFT') ? ({
                            props: {
                                style: {background: getBackGroundColor(record)}
                            },
                            children:
                            <div style={(predictionDetails && predictionDetails[0]?.proposalAttributeType === "DESCRIPTION") ? { display: "flex", color: '#31629B;', whiteSpace: 'normal'} : { display: "flex", height: '25px', color: '#31629B;' }}>
                                            {(record.takeInput)? (
                                                <>
                                                    <Form.Item name={record.key}>
                                                {(predictionDetails && predictionDetails[0]?.proposalAttributeType === 'FIELD_DIRECT_IDENTIFIERS') ? <DirectIdentifierSelect modelType={predictionDetails[0]?.modelType} /> :
                                                    (predictionDetails && predictionDetails[0]?.proposalAttributeType === 'DESCRIPTION') ? <StyledColTextArea defaultValue={record.entityPredictedName} autoFocus onKeyDown={(event) => handleKeyDown(event, record)} /> :
                                                        <StyledColInput defaultValue={record.entityPredictedName} autoFocus
                                                            onKeyDown={(event) => handleKeyDown(event, record)} />
                                                }
                                                    </Form.Item> &nbsp;&nbsp;
                                                    <Link onClick={()=>setDecision('save', record)} style={{ color: '#0066F5' }}>Save</Link>&nbsp;&nbsp;
                                                    <Link onClick={()=>setDecision('cancel', record)} style={{ color: '#0066F5' }}>Cancel</Link>
                                                </>): (record.denied) ? getPredictedElement(record, true): getPredictedElement(record)
                                            }
                                            { !record.takeInput && <div className='decision-box'>
                                                <input type="image" disabled={record.disableAccept}
                                                       src={record.accepted ? Accepted : Accept}
                                                       alt="Accept predicted value"
                                                       onClick={() => setDecision('accept', record)}/>
                                                <input type="image" disabled={record.disableModify}
                                                       src={record.modified ? Modified : Modify}
                                                       alt="Modify predicted value"
                                                       onClick={() => setDecision('modify', record)}/>
                                                <input type="image" disabled={record.disableDeny}
                                                       src={record.denied ? Denied : DenyNew} alt="Deny predicted value"
                                                       onClick={() => setDecision('deny', record)}/>
                                                </div>
                                            }
                                    </div>
                        }) : (record.denied) ? getPredictedElement(record, true): getPredictedElement(record)
                    ),
                },
            ],
        },
        ] : []),
    ];
    const hint = "Accepting blank values replaces the existing value while declining retains it."

    const updatedPredictionDsNames = modifiedPredictedNameProps.filter(
        (elem) =>
        elem?.entityTechName?.toLowerCase().includes(filterText.toLowerCase()) ||
        elem?.fieldTechName?.toLowerCase().includes(filterText.toLowerCase()) ||
        elem?.entityPredictedName?.toLowerCase().includes(filterText.toLowerCase())
    );
    const displayPopover = (attributeType) => {
        let msg = emptyPredictedValuesCount === 1 ? " NOTE: 1 predicted value is blank." : ` NOTE: ${  emptyPredictedValuesCount  } predicted values are blank.`;
        msg = attributeType === 'FIELD_DIRECT_IDENTIFIERS' ? msg.replace('blank.','not Direct Identifiers.') : msg;
        return emptyPredictedValuesCount >= 1 && (
             <> {msg}
                 <Popover content={<div>{hint}</div>} >
                     <img src={QuestionCircle} alt="Hint" style={{paddingRight:'5px', display:"inline-flex" }}/>
                 </Popover>
             </>
         )
     }
    const rowSelection = {
        selectedRowKeys,
        onChange: (selectedKeys) => {
            setSelectedRowKeys(selectedKeys);
        },
        columnWidth: 40,
    };
    const handleUnCheckRows = () => {
        setSelectedRowKeys([]);
    }
    const resetPredictionDetails = () => {
        setResetPredictions(true)
        setModalAttributes(true, 'Attention: Prediction review in process!', 'Ok', 'Cancel', 'Resetting the review will clear all the changes made including manually added predicted values.<br><br>Are you sure you want to reset?');
        // setResetForm(true);
    }
    const onReset = () => {
        const newDsNames = originalPredictedNameProps.map((dsName) => {
            return {
                ...dsName,
                accepted: false,
                denied: false,
                takeInput: false,
            }
        });
        setModifiedPredictedNameProps(newDsNames);
    }
    const updatedPredictionSorted = updatedPredictionDsNames.sort((a, b) => {
        if (a.fieldTechName?.trim() === '' || !a.fieldTechName) return -1;
        if (b.fieldTechName?.trim() === '' || !b.fieldTechName) return 1;
        if (a.entityTechName < b.entityTechName) {
            return -1;
        }
        if (a.entityTechName > b.entityTechName) {
            return 1;
        }
    
        if(predictionDetails && predictionDetails[0]?.proposalAttributeType === 'FIELD_BUSINESS_NAME') {
            if (a.fieldTechName < b.fieldTechName) {
                return -1;
            }
            if (a.fieldTechName > b.fieldTechName) {
                return 1;
            }
        }
        return 0;
    });
    const handleStartEditing = () => {
        setIsEditing(true);
    };
    
    const updateEditableName = (updatedName, urnInput) => {

        updatePredictionsInfo({
            variables: {
                urn:  urnInput,
                input: {
                    proposalName: updatedName,
                }
            }
        });
    };
    const saveName = async (name, urnInput) => {
        updateEditableName(name, urnInput);
    };
    const handleChangeName = (name: string) => {
        if (name === getPredictionName()) {
            setIsEditing(false);
            return;
        }
        setUpdatedPredictionName(name);
        saveName(name, urn)
            ?.then(() => {
                setIsEditing(false);
                message.success({ content: 'Name Updated', duration: 2 });
            })
            .catch((e: unknown) => {
                message.destroy();
                if (e instanceof Error) {
                    message.error({ content: `Failed to update name: \n ${e.message || ''}`, duration: 3 });
                }
            });
    };
    function getHeader() {
        if (!predictionDetails || !predictionDetails[0]) return null;
        let link = '/data-forge/mlenrichments/predictions';
        let title = "Back to predictions";
        const attributeType = predictionDetails[0]?.proposalAttributeType;
        if(attributeType === 'BUSINESS_NAME' || attributeType === 'DESCRIPTION' || attributeType === 'GLOSSARY_TERM') {
            link = entityRegistry.getEntityUrl(
                EntityType.Dataset,
                urn?.substring(mlEnrichmentsRunPrefix.length, urn.length).replace(/:description|:glossary_term/g, '')
            );            title = "Back to dataset";
        }
        return (
            <>
                <Link
                to={link}>
                    <img src={LeftArrow} alt="back to predictions" style={{paddingRight:'5px', display:"inline-flex" }} />
                    {title}
                </Link>
            </>)
        }
        
    

    return (
        <Form form={form}>
            <div className='prediction-details-main'>
                <div className='back-to-predictions'>
                  {getHeader()}
                </div>
                <div className='prediction-details-container'>
                    <div className='prediction-details-header'>
                      {predictionDetails && predictionDetails[0]?.proposalAttributeType !== 'BUSINESS_NAME' && predictionDetails[0]?.proposalAttributeType !== 'DESCRIPTION' && predictionDetails[0]?.proposalAttributeType !== 'GLOSSARY_TERM' &&
                           (<div className='prediction-details-header-container'>
                            <div className='prediction-details-sub-title'>
                                <img src={File} alt="prediction" style={{paddingRight:'5px', display:"inline-flex" }} /> Prediction
                            </div>
                           <EntityTitle level={4}
                                        editable={{
                                            editing: isEditing,
                                            onChange: handleChangeName,
                                            onStart: handleStartEditing,
                                        }} >{updatedPredictionName}</EntityTitle>
                            <div className='prediction-details-id'>
                                {predictionDetails && predictionDetails[0]?.predictionId}
                            </div>
                        </div>)}
                        <StyledMlModal
                        actionType={actionType}
                        modalTitle={modalTitle}
                        modalOkText={modalOkText}
                        modalCancelText={modalCancelText}
                        modalVisible={modalVisible}
                        setModalVisible={setModalVisible}
                        modalMessage={modalMessage}
                        onActionCallback={resetPredictions? onReset : undefined}
                        />

                        {predictionDetails && (predictionDetails[0]?.status === 'REVIEW_REQUIRED' || predictionDetails[0]?.status === 'REVIEW_IN_DRAFT') && (
                            <div className='prediction-details-buttons-container'>
                                    <NewStyledButton
                                        isPrimary={false}
                                        baseColor='#0066F5'
                                        className="prediction-details-reset-button"
                                        onClick={() => {resetPredictionDetails()}}
                                        size="large"
                                    >
                                        Reset
                                    </NewStyledButton>
                                    <NewStyledButton
                                        isPrimary={false}
                                        baseColor='#0066F5'
                                        className="prediction-details-save-as-button"
                                        onClick={() => {onSaveDraft(form.getFieldsValue())}}
                                        size="large"
                                    >
                                        Save Draft
                                    </NewStyledButton>
                                    <NewStyledButton
                                        isPrimary
                                        baseColor='#0066F5'
                                        className="prediction-details-submit-button"
                                        onClick={() => onSubmit(form.getFieldsValue())}
                                        size="large"
                                    >
                                        Submit
                                    </NewStyledButton>
                                </div>
                        )}
                    </div>
                    {predictionDetails && (predictionDetails[0]?.status === 'INITIATED' || predictionDetails[0]?.status === 'PROCESSING' || predictionDetails[0]?.status === 'PREDICTIONS_COMPLETED') && (
                        <MlBanner/>
                    )}
                    <div className='prediction-details-body'>
                        <PredictionInformationDivParent>
                            <PredictionInformationDivChild>
                                {predictionDetails && (predictionDetails[0]?.status === 'REVIEW_REQUIRED' ||  predictionDetails[0]?.status === 'REVIEW_IN_DRAFT') && (
                                    <>
                                        <img src={Warning} alt="warning" style={{paddingRight:'8px', height: '16px'}} /> {originalPredictedNameProps.length} values to be reviewed.
                                        {displayPopover(predictionDetails[0]?.proposalAttributeType)}
                                    </>
                                )}
                            </PredictionInformationDivChild>
                            <div>
                                <Form.Item>
                                    <StyledSearchBar
                                        prefix={<SearchIcon style={{ color: '#8C8C8C' }} />}
                                        placeholder="Search in prediction..."
                                        value={filterText}
                                        type="search"
                                        onChange={(val) => {
                                            setFilterText(val.target.value);
                                            setCurrentPage(0);
                                        }}
                                        allowClear
                                    />
                                </Form.Item>
                            </div>
                        </PredictionInformationDivParent>
                        <StyledTable
                            className="prediction-details-table"
                            loading={loading}
                            columns={columns}
                            dataSource={updatedPredictionSorted}
                            size="middle"
                            rowSelection={predictionDetails && (predictionDetails[0]?.status === 'REVIEW_REQUIRED' || predictionDetails[0]?.status === 'REVIEW_IN_DRAFT') ? rowSelection: undefined}
                            pagination={{
                                position: ['bottomRight'],
                                size: 'default',
                                showSizeChanger: true,
                                pageSize,
                                current: currentPage + 1,
                                total: updatedPredictionSorted.length || 0,
                                onChange: (page, pageSizeChange) => {
                                    setCurrentPage(page - 1);
                                    setPageSize(pageSizeChange);
                                }
                        }}/>
                        {predictionDetails && (predictionDetails[0]?.status === 'REVIEW_REQUIRED' || predictionDetails[0]?.status === 'REVIEW_IN_DRAFT')  && (
                            <div className="floating-buttons-container" >
                                <div className='floating-buttons-layout' >
                                    <NewStyledButton
                                        isPrimary={false}
                                        baseColor='#0066F5'
                                        style={{flex: 1}}
                                        onClick={() => setDecision('acceptAll')}
                                        id='ml-predictions-accept'
                                    >
                                    <img src={TickIcon} alt="prediction" style={{
                                        paddingRight: '5px',
                                        display: "inline-flex"
                                    }}/>
                                        {selectedRowKeys.length > 0?  `Accept ${  selectedRowKeys.length  } selected`: 'Accept All'}
                                </NewStyledButton>
                                <NewStyledButton
                                    isPrimary={false}
                                    baseColor='#0066F5'
                                    style={{flex: 1}}
                                    onClick={() => setDecision('declineAll')}
                                    id='ml-predictions-decline'
                                >
                                        <img src={xicon} alt="prediction" style={{paddingRight:'5px', display:"inline-flex" }} />
                                    {selectedRowKeys.length > 0?  `Decline ${  selectedRowKeys.length  } selected`: 'Decline All'}
                                </NewStyledButton>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
                <div className='prediction-details-sidebar'>
                    <div className='content-boxes'>
                        <Row className='prediction-details-sidebar-title' gutter={4}>Status</Row>
                        <Row className='prediction-details-sidebar-content'>{predictionDetails &&
                            <ProposalRunStatus status={predictionDetails[0]?.status} /> }</Row>
                        <div className='content-separator'/>
                    </div>
                    <div className="content-boxes">
                        <Row className="prediction-details-sidebar-title" gutter={4}>Status Date</Row>
                        <Row className="prediction-details-sidebar-content">{predictionDetails && predictionDetails[0]?.statusDate ? moment(predictionDetails[0]?.statusDate).format('MM/DD/YYYY') : '-'} </Row>
                        <div className="content-separator"/>
                    </div>
                    <div className="content-boxes">
                        <Row className="prediction-details-sidebar-title" gutter={4}>Model</Row>
                        <Row className="prediction-details-sidebar-content">{predictionDetails && predictionDetails[0]?.modelName}</Row>
                        <div className="content-separator"/>
                    </div>
                    <div className="content-boxes">
                        <Row className="prediction-details-sidebar-title" gutter={4}>Owner</Row>
                        <Row className="prediction-details-sidebar-content">{predictionDetails && (<OwnerPreview
                                owner={{
                                    associatedUrn: urn,
                                    owner: predictionDetails[0]?.requestor || '',
                                }}
                            />)}</Row>
                    </div>
                </div>
            </div>
        </Form>
    );
}