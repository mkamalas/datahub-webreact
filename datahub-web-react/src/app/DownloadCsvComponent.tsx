import { LoadingOutlined, InfoCircleOutlined, QuestionCircleOutlined } from "@ant-design/icons";
import { notification, Spin, Modal, Button, Input, Radio, Space, Alert, Tooltip, Typography, Form, FormInstance } from "antd";
import React, { useState, useRef } from "react";
import { useLocation } from "react-router";
import styled from 'styled-components';
import {useGetDownloadScrollResultsSkipSubscriptions} from "@app/search/utils/useDownloadScrollResultsSkipSubscriptions";
import { SearchCfg } from "../conf";
import analytics, { EventType } from './analytics';
import { useDownloadAsCsvContext } from "../providers/DownloadCsvContext";
import {
    getEntityData,
    DownloadStyledSpan,
    datasetEnrichmentHeader,
    datasetFieldEnrichmentHeader,
    lineageEnrichmentHeader,
    joinEnrichmentHeader,
    DownloadType,
} from './dataforge/shared';
import { useEntityData } from "./entity/shared/EntityContext";
import { transformResultsToCsvRow, getSearchCsvDownloadHeader } from "./entity/shared/components/styled/search/downloadAsCsvUtil";
import { downloadRowsAsCsv, downloadRowsAsXlsx } from "./search/utils/csvUtils";
import { DownloadSearchResultsInput, DownloadSearchResults } from './search/utils/types';
import { useDownloadScrollAcrossEntitiesSearchResults } from './search/utils/useDownloadScrollAcrossEntitiesSearchResults';
import { useDownloadScrollAcrossEntitiesSearchResultsEnhanced } from './search/utils/useDownloadScrollAcrossEntitiesSearchResultsEnhanced';
import { useDownloadAllLineageContainerResults } from './search/utils/useDownloadAllLineageContainerResults';
import { useDownloadAllJoinContainerResults } from "./search/utils/useDownloadAllJoinContainerResults";
import { EntityType } from '../types.generated';
import useEntityRegistry from "./useEntityRegistry";
import { useGetAuthenticatedUser } from "./useGetAuthenticatedUser";

/**
 * Container for all views behind an authentication wall.
 *
 * [Oct 2023] - We are adding the downloadAsCsvModal component logic here in protected routes to allow continuous download
 * while traversing the Data platform catalog site without fail.
 */

const StyledLink = styled.footer`
    color: #0066f5;
    font-family: 'Graphik UHG';
    font-size: 12px;
    text-align: left;
    gap: 6px;
    align-items: center;
    display: flex;
    position: fixed;
    line-height: 20px;
    font-weight: 600;
    justify-content: center;
    padding-top: 5px;
`;

const StyledCancelButton = styled(Button)`
    background-color: white;
    color: #0066f5;
    border: 1px solid #0066f5;
    box-shadow: 0px 2px 0px 0px #0000000a;
    border-radius: 360px;
`;

const StyledDownloadButton = styled(Button)`
    background-color: #0066f5;
    color: white;
    border: 1px solid #0066f5;
    box-shadow: 0px 2px 0px 0px #0000000a;
    border-radius: 360px;
`;
const StyledSection = styled.div`
    padding: 20px 0;
`;
const { Item } = Form;
const { Link } = Typography;
const SEARCH_PAGE_SIZE_FOR_DOWNLOAD = 40;
const SEARCH_PAGE_SIZE_FOR_FIELD_ENRICHMENT_DOWNLOAD = 10;

export const DownloadCsvComponent = (): JSX.Element => {
    const { setIsDownloadingCsv,
        totalResults,
        orFilters,
        query,
        viewUrn,
        setShowDownloadAsCsvModal,
        showDownloadAsCsvModal,
        isGlobal,
        isParentContainer,
    } = useDownloadAsCsvContext();
    const entityRegistry = useEntityRegistry();
    const user = useGetAuthenticatedUser();
    const { entityData: entitySearchIsEmbeddedWithin } = useEntityData();
    const location = useLocation();
    // Skip subscriptions if downloading datasets within a data product context
    const skipSubscriptions = location.pathname.includes('/dataProduct/');
    const formRef = useRef<FormInstance<any>>(null);
    const isLineagePermissionEnabled =
        (user && user?.platformPrivileges?.enableLineageEnrichmentFromUI) || false;
    const isStructuredPropertyEnabled=
        (user && user?.platformPrivileges?.enableStructuredPropertyFromUI) || false;
    const isJoinPermissionEnabled = (user && user?.platformPrivileges?.enableJoinEnrichmentFromUI) || false;

    const [saveAsTitle, setSaveAsTitle] = useState(
        entitySearchIsEmbeddedWithin ? `${entitySearchIsEmbeddedWithin.name}_impact.xlsx` : 'standard_download.xlsx',
    );

    const [downloadType, setDownloadType] = useState('');
    const originalDatasetEnrichmentHeader = [...datasetEnrichmentHeader];
    const originalDatasetFieldEnrichmentHeader = [...datasetFieldEnrichmentHeader];
    const businessEnrichmentTypes = [
        {
            name: 'Dataset enrichment',
            type: 'DATASET_ENRICHMENT',
            tooltip: 'This option can be used to download enrichments at Dataset level only',
            value: DownloadType.DatasetEnrichment,
        },
        {
            name: 'Dataset Field enrichment',
            type: 'DATASET_FIELD_ENRICHMENT',
            tooltip: 'This option can be used to download enrichments at Field level only',
            value: DownloadType.DatasetFieldEnrichment,
        }
    ];

    if (isLineagePermissionEnabled) {
        businessEnrichmentTypes.push({
            name: 'Lineage',
            type: 'LINEAGE',
            tooltip: 'This option can be used to download Lineage information in bulk',
            value: DownloadType.Lineage,
        });
    }

    if (isJoinPermissionEnabled) {
        businessEnrichmentTypes.push({
            name: 'Join',
            type: 'JOIN',
            tooltip: 'This option can be used to download Join information in bulk',
            value: DownloadType.Join,
        });
    }

    const defaultFileNames = {
        [DownloadType.StandardDownload]: 'standard_download.xlsx',
        [DownloadType.DatasetEnrichment]: 'dataset_enrichment.csv',
        [DownloadType.DatasetFieldEnrichment]: 'dataset_field_enrichment.csv',
        [DownloadType.Lineage]: 'lineage_enrichment.csv',
        [DownloadType.Join]: 'join_enrichment.csv',
    };

    const openNotification = () => {
        notification.info({
            message: 'Preparing Download',
            description: totalResults
                ? `Creating CSV with ${totalResults} entities to download`
                : 'Creating CSV to download',
            placement: 'bottomRight',
            duration: null,
            icon: <Spin indicator={<LoadingOutlined style={{ fontSize: 24 }} spin />} />,
        });
    };

    const closeNotification = () => {
        setTimeout(() => {
            notification.destroy();
        }, 3000);
    };

    const showFailedDownloadNotification = () => {
        notification.destroy();
        notification.error({
            message: 'Download Failed',
            description: 'The CSV file could not be downloaded',
            placement: 'bottomRight',
            duration: 3,
        });
    };

    const handleRadioChange = (selection) => {
        setDownloadType(selection.downloadType);
        setSaveAsTitle(defaultFileNames[selection.downloadType]);
    };

    const { refetch: refetchForDownloadEnhanced } = useDownloadScrollAcrossEntitiesSearchResultsEnhanced({
        variables: {
            input: {
                types: [],
                query,
                count: SearchCfg.RESULTS_PER_PAGE,
                orFilters,
                scrollId: null,
            },
        },
        skip: true,
    });

    const { refetch: refetchForDownloadSkipSubscriptions } = useGetDownloadScrollResultsSkipSubscriptions({
        variables: {
            input: {
                types: [],
                query,
                count: SearchCfg.RESULTS_PER_PAGE,
                orFilters,
                scrollId: null,
            },
        },
        skip: true,
    });

    const { refetch: refetchForDownload } = useDownloadScrollAcrossEntitiesSearchResults({
        variables: {
            input: {
                types: [],
                query,
                count: SearchCfg.RESULTS_PER_PAGE,
                orFilters,
                scrollId: null,
            },
        },
        skip: true,
    });

    const { refetch: refetchForDownloadLineage } = useDownloadAllLineageContainerResults({
        variables: {
            input: {
                types: [EntityType.Dataset],
                query,
                count: SearchCfg.RESULTS_PER_PAGE,
                orFilters,
                scrollId: null,
            },
        },
        skip: true,
    });

    const { refetch: refetchForDownloadJoin } = useDownloadAllJoinContainerResults({
        variables: {
            input: {
                types: [EntityType.Dataset],
                query,
                count: SearchCfg.RESULTS_PER_PAGE,
                orFilters,
                scrollId: null,
            },
        },
        skip: true,
    });

    const downloadSearchResults = (
        input: DownloadSearchResultsInput,
    ): Promise<DownloadSearchResults | null | undefined> => {
        return refetchForDownload(input);
    };

    const downloadSearchResultsEnhanced = (
        input: DownloadSearchResultsInput,
    ): Promise<DownloadSearchResults | null | undefined> => {
        return refetchForDownloadEnhanced(input);
    };

    const downloadSearchResultsSkipSubscriptions = (
        input: DownloadSearchResultsInput,
    ): Promise<DownloadSearchResults | null | undefined> => {
        return refetchForDownloadSkipSubscriptions(input);
    };

    const downloadAllLineageResults = (
        input: DownloadSearchResultsInput,
    ): Promise<DownloadSearchResults | null | undefined> => {
        return refetchForDownloadLineage(input);
    };

    const downloadAllJoinResults = (
        input: DownloadSearchResultsInput,
    ): Promise<DownloadSearchResults | null | undefined> => {
        return refetchForDownloadJoin(input);
    };

    const triggerCsvDownload = (filename) => {
        setIsDownloadingCsv(true);
        openNotification();

        let nextScrollId: string | null = null;
        let downloadPage = 0;
        let accumulatedResults: string[][] = [];
        let datasetEnrichmentData: string[][] = [];
        let datasetFieldEnrichmentData: string[][] = [];
        let productsData: string[][] = [];
        let subscriptionsData: string[][] = [];
        const downloadFunctionNames = {
            [DownloadType.StandardDownload]: skipSubscriptions ? downloadSearchResultsSkipSubscriptions : downloadSearchResultsEnhanced,
            [DownloadType.DatasetEnrichment]: downloadSearchResults,
            [DownloadType.DatasetFieldEnrichment]: downloadSearchResultsEnhanced,
            [DownloadType.Lineage]: downloadAllLineageResults,
            [DownloadType.Join]: downloadAllJoinResults,
        };
        const callDownloadFunction = downloadFunctionNames[downloadType];

        analytics.event({
            type: EventType.DownloadAsCsvEvent,
            query,
            entityUrn: entitySearchIsEmbeddedWithin?.urn,
            path: location.pathname,
        });

        function fetchNextPage() {
            if (downloadType === DownloadType.Lineage || downloadType === DownloadType.Join) {
                callDownloadFunction({
                    types: [],
                    scrollId: nextScrollId,
                    query,
                    count: SEARCH_PAGE_SIZE_FOR_DOWNLOAD,
                    orFilters,
                    viewUrn,
                })
                    .then((refetchData) => {
                        accumulatedResults = [
                            ...accumulatedResults,
                            ...getEntityData(refetchData?.searchResults, downloadType === DownloadType.Lineage ? 'LINEAGE_ENRICHMENT' : 'JOIN_ENRICHMENT'),
                        ];
                        if (refetchData?.nextScrollId) {
                            downloadPage += 1;
                            nextScrollId = refetchData?.nextScrollId;
                            fetchNextPage();
                        } else {
                            setIsDownloadingCsv(false);
                            closeNotification();

                            downloadRowsAsCsv(
                                downloadType === DownloadType.Lineage ? lineageEnrichmentHeader : joinEnrichmentHeader,
                                Array.from(new Set(accumulatedResults.map((item) => JSON.stringify(item)))).map(
                                    (item) => JSON.parse(item),
                                ),
                                filename,
                            );
                        }
                    })
                    .catch((err) => {
                        console.error('Error downloading lineage or join data:', err);
                        setIsDownloadingCsv(false);
                        showFailedDownloadNotification();
                    });
                return;
            }

            callDownloadFunction({
                scrollId: nextScrollId,
                query,
                count: downloadType === DownloadType.DatasetFieldEnrichment ? SEARCH_PAGE_SIZE_FOR_FIELD_ENRICHMENT_DOWNLOAD : SEARCH_PAGE_SIZE_FOR_DOWNLOAD,
                orFilters,
                viewUrn,
                searchFlags: {
                    skipHighlighting: true
                }
            })
                .then((refetchData) => {
                    accumulatedResults = [
                        ...accumulatedResults,
                        ...transformResultsToCsvRow(refetchData?.searchResults || [], entityRegistry),
                    ];
                    
                    datasetEnrichmentData = [...datasetEnrichmentData, ...getEntityData(refetchData, 'DATASET_ENRICHMENT', datasetEnrichmentHeader, isStructuredPropertyEnabled)];
                    datasetFieldEnrichmentData = [...datasetFieldEnrichmentData, ...getEntityData(refetchData, 'DATASET_FIELD_ENRICHMENT', datasetFieldEnrichmentHeader, isStructuredPropertyEnabled)];
                    productsData = [...productsData, ...getEntityData(refetchData, 'DATA_PRODUCT')];
                    subscriptionsData = [...subscriptionsData, ...getEntityData(refetchData, 'DF_SUBSCRIPTION')];

                    if (refetchData?.nextScrollId) {
                        downloadPage += 1;
                        nextScrollId = refetchData?.nextScrollId;
                        fetchNextPage();
                    } else {
                        setIsDownloadingCsv(false);
                        closeNotification();

                        if (downloadType === DownloadType.StandardDownload) {
                            downloadRowsAsXlsx(
                                getSearchCsvDownloadHeader(refetchData?.searchResults[0]),
                                accumulatedResults,
                                filename,
                                undefined,
                                productsData,
                                subscriptionsData,
                                false,
                                !skipSubscriptions,
                            );
                        }
                        if (downloadType === DownloadType.DatasetEnrichment) {
                            downloadRowsAsCsv(datasetEnrichmentHeader, datasetEnrichmentData, filename);
                            datasetEnrichmentHeader.length = 0; 
                            datasetEnrichmentHeader.push(...originalDatasetEnrichmentHeader);
                        }
                        if (downloadType === DownloadType.DatasetFieldEnrichment) {
                            downloadRowsAsCsv(datasetFieldEnrichmentHeader, datasetFieldEnrichmentData, filename);
                            datasetFieldEnrichmentHeader.length = 0; 
                            datasetFieldEnrichmentHeader.push(...originalDatasetFieldEnrichmentHeader);
                        }

                    }
                })
                .catch((_) => {
                    setIsDownloadingCsv(false);
                    showFailedDownloadNotification();
                });
        }
        fetchNextPage();
    };

    const handleClose = () => {
        formRef.current?.resetFields();
        setShowDownloadAsCsvModal(false);
        setDownloadType('');
        setSaveAsTitle(entitySearchIsEmbeddedWithin ? `${entitySearchIsEmbeddedWithin.name}_impact.xlsx` : 'standard_download.xlsx');
    };

    return (
        <Modal
            centered
            onCancel={handleClose}
            title="Download settings"
            visible={showDownloadAsCsvModal}
            footer={
                <>
                    <StyledLink>
                        <QuestionCircleOutlined />
                        <Link
                            href="https://docs.hcp.uhg.com/data-catalog/introduction-to-web-interface-upload-and-download-"
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            Learn more
                        </Link>
                    </StyledLink>
                    <StyledCancelButton onClick={handleClose} type="text" id="search-download-cancel">
                        <DownloadStyledSpan weight={500}>Cancel</DownloadStyledSpan>
                    </StyledCancelButton>
                    <StyledDownloadButton key="upload" type="primary" htmlType="submit" form="downloadForm" id="search-download-confirm">
                        <DownloadStyledSpan weight={500}>Download</DownloadStyledSpan>
                    </StyledDownloadButton>
                </>
            }
        >
            <DownloadStyledSpan weight={700} lineHeight="24px">
                File name
            </DownloadStyledSpan>
            <Input
                placeholder="datahub"
                value={saveAsTitle}
                onChange={(e) => {
                    setSaveAsTitle(e.target.value);
                }}
            />
            <StyledSection>
                <Form
                    ref={formRef}
                    id="downloadForm"
                    onFinish={() => {
                        triggerCsvDownload(saveAsTitle);
                        handleClose();
                    }}
                    onValuesChange={handleRadioChange}
                >
                    <Item  name="downloadType" rules={[{ required: true, message: 'Please select the type of download to be able to proceed.' }]}>
                        <Radio.Group value={downloadType}>
                            <Space direction="vertical">
                                <DownloadStyledSpan weight={700}>
                                    Standard Download
                                </DownloadStyledSpan>
                                <Radio value={DownloadType.StandardDownload} style ={{paddingBottom: '48px'}}>
                                    <DownloadStyledSpan weight={400} style={{ display: 'flex', alignContent: 'center' }}>
                                        Download filtered results (.xlsx){' '}
                                        <Tooltip
                                            title="This table will contain three tabs: Entity, Data Products and Subscription"
                                            placement="right"
                                        >
                                            <InfoCircleOutlined
                                                style={{
                                                    paddingLeft: '5px',
                                                    margin: 'auto',
                                                    color: '#0066F5',
                                                }}
                                            />
                                        </Tooltip>
                                    </DownloadStyledSpan>
                                </Radio>
                                <DownloadStyledSpan weight={700}>
                                    Business Enrichment
                                </DownloadStyledSpan>
                                {isGlobal || isParentContainer ? (
                                    <Alert
                                        message="For Business Enrichment download you have to navigate to container level first."
                                        type="info"
                                        showIcon
                                    />
                                ) : isParentContainer ? null : (
                                    <>
                                        {businessEnrichmentTypes.map((type) => (
                                            <Radio value={type.value}>
                                                <DownloadStyledSpan
                                                    weight={400}
                                                    style={{ display: 'flex', alignContent: 'center' }}
                                                >
                                                    {type.name} (.csv){' '}
                                                    <Tooltip title={type.tooltip} placement="right">
                                                        <InfoCircleOutlined
                                                            style={{
                                                                paddingLeft: '5px',
                                                                margin: 'auto',
                                                                color: '#0066F5',
                                                            }}
                                                        />
                                                    </Tooltip>
                                                </DownloadStyledSpan>
                                            </Radio>
                                        ))}
                                    </>
                                )}
                            </Space>
                        </Radio.Group>
                    </Item>
                </Form>
            </StyledSection>
        </Modal>
    );
}
