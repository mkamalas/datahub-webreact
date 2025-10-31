import { LoadingOutlined } from '@ant-design/icons';
import { Button, Checkbox, Input, Modal, Spin, notification } from 'antd';
import React, { useState } from 'react';
import { useLocation } from 'react-router';

import analytics, { EventType } from '@app/analytics';
import { useEntityData } from '@app/entity/shared/EntityContext';
import {
    getSearchCsvDownloadHeader,
    transformResultsToCsvRow,
} from '@app/entity/shared/components/styled/search/downloadAsCsvUtil';
import { downloadRowsAsXlsx } from '../../../../../search/utils/csvUtils';
import { DownloadSearchResults, DownloadSearchResultsInput } from '@app/search/utils/types';
import { useEntityRegistry } from '@app/useEntityRegistry';
import { DownloadStyledSpan, getEntityData } from '../../../../../dataforge/shared';

import { AndFilterInput } from '@types';

type Props = {
    downloadSearchResults: (input: DownloadSearchResultsInput) => Promise<DownloadSearchResults | null | undefined>;
    downloadSearchResultsEnhanced: (input: DownloadSearchResultsInput) => Promise<DownloadSearchResults | null | undefined>;
    filters: AndFilterInput[];
    query: string;
    viewUrn?: string;
    totalResults?: number;
    setIsDownloadingCsv: (isDownloadingCsv: boolean) => any;
    showDownloadAsCsvModal: boolean;
    setShowDownloadAsCsvModal: (showDownloadAsCsvModal: boolean) => any;
};

const SEARCH_PAGE_SIZE_FOR_DOWNLOAD = 200;

export default function DownloadAsCsvModal({
    downloadSearchResults,
    downloadSearchResultsEnhanced,
    filters,
    query,
    viewUrn,
    totalResults,
    setIsDownloadingCsv,
    showDownloadAsCsvModal,
    setShowDownloadAsCsvModal,

}: Props) {
    const { entityData: entitySearchIsEmbeddedWithin } = useEntityData();
    const location = useLocation();

    const [saveAsTitle, setSaveAsTitle] = useState(
        entitySearchIsEmbeddedWithin ? `${entitySearchIsEmbeddedWithin.name}_impact.xlsx` : 'results.xlsx',
    );
    const entityRegistry = useEntityRegistry();
    const [schemaFields, setSchemaFields] = useState(false);
    const [productSubscriptionFields, setProductSubscriptionFields] = useState(false);

    const handleCheckboxChange = (field, value) => {
        if (field === 'schemaFields') setSchemaFields(value);
        if (field === 'productSubscriptionFields') setProductSubscriptionFields(value);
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

    const triggerCsvDownload = (filename) => {
        setIsDownloadingCsv(true);
        openNotification();

        let nextScrollId: string | null = null;
        let downloadPage = 0;
        // let total = 0;
        let accumulatedResults: string[][] = [];
        let datasetsData: string[][] = [];
        let productsData: string[][] = [];
        let subscriptionsData: string[][] = [];
        const additionalFields = schemaFields || productSubscriptionFields || false;
        const downloadSearchResultFunction = additionalFields ? downloadSearchResultsEnhanced : downloadSearchResults;
        analytics.event({
            type: EventType.DownloadAsCsvEvent,
            query,
            entityUrn: entitySearchIsEmbeddedWithin?.urn,
            path: location.pathname,
        });

        function fetchNextPage() {
            downloadSearchResultFunction({
                    scrollId: nextScrollId,
                    query,
                    count: SEARCH_PAGE_SIZE_FOR_DOWNLOAD,
                    orFilters: filters,
                    viewUrn,
            }).then((refetchData) => {
                accumulatedResults = [
                    ...accumulatedResults,
                    ...transformResultsToCsvRow(refetchData?.searchResults || [], entityRegistry),
                ];
                if (additionalFields) {
                    datasetsData = [...datasetsData, ...getEntityData(refetchData, 'DATASET')];
                    productsData = [...productsData, ...getEntityData(refetchData, 'DATA_PRODUCT')];
                    subscriptionsData = [...subscriptionsData, ...getEntityData(refetchData, 'DF_SUBSCRIPTION')];
                }
                if (refetchData?.nextScrollId) {
                    downloadPage += 1;
                    // total = refetchData?.total;
                    nextScrollId = refetchData?.nextScrollId;
                    fetchNextPage();
                } else {
                    setIsDownloadingCsv(false);
                    closeNotification();
                    downloadRowsAsXlsx(
                        getSearchCsvDownloadHeader(refetchData?.searchResults[0]),
                        accumulatedResults,
                        filename,
                        datasetsData,
                        productsData,
                        subscriptionsData,
                        schemaFields,
                        productSubscriptionFields,
                    );
                    setSchemaFields(false);
                    setProductSubscriptionFields(false);
                }
            }).catch((_) => {
                setIsDownloadingCsv(false);
                showFailedDownloadNotification();
            });
        }
        fetchNextPage();
    };

    return (
        <Modal
            centered
            onCancel={() => setShowDownloadAsCsvModal(false)}
            title="Download settings"
            open={showDownloadAsCsvModal}
            footer={
                <>
                    <Button onClick={() => setShowDownloadAsCsvModal(false)} type="text" id="search-download-cancel">
                        <DownloadStyledSpan weight={500}>Cancel</DownloadStyledSpan>
                    </Button>
                    <Button
                        type="primary"
                        data-testid="csv-modal-download-button"
                        onClick={() => {
                            setShowDownloadAsCsvModal(false);
                            triggerCsvDownload(saveAsTitle);
                        }}
                        disabled={saveAsTitle.length === 0}
                        id="search-download-confirm"
                    >
                        <DownloadStyledSpan weight={500}>Download</DownloadStyledSpan>
                    </Button>
                </>
            }
        >
            <DownloadStyledSpan weight={700} lineHeight="24px">
                File name
            </DownloadStyledSpan>
            <Input
                data-testid="download-as-csv-input"
                placeholder="datahub.xlsx"
                value={saveAsTitle}
                onChange={(e) => {
                    setSaveAsTitle(e.target.value);
                }}
            />
            <div style={{ marginTop: '20px' }}>
                <DownloadStyledSpan weight={700} lineHeight="32px">
                    Optional inclusions
                </DownloadStyledSpan>
                <div>
                    <Checkbox
                        checked={schemaFields}
                        onChange={(e) => handleCheckboxChange('schemaFields', e.target.checked)}
                    >
                        <DownloadStyledSpan weight={400}>Schema fields</DownloadStyledSpan>
                    </Checkbox>
                </div>
                <div>
                    <Checkbox
                        checked={productSubscriptionFields}
                        onChange={(e) => handleCheckboxChange('productSubscriptionFields', e.target.checked)}
                    >
                        <DownloadStyledSpan weight={400} lineHeight="32px">
                            Data product and subscription fields
                        </DownloadStyledSpan>
                    </Checkbox>
                </div>
            </div>
        </Modal>
    );
}
