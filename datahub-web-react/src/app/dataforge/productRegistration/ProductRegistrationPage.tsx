/* eslint-disable @typescript-eslint/dot-notation */
import { Button, Divider, Image, Result, Space, Spin, Tabs, Row, Col } from 'antd';
import { isEmptyJson } from '../shared';
import { NewStyledButton } from '../../shared/styleUtils';
import React, { useEffect, useMemo, useState } from 'react';
import { Prompt, useParams } from 'react-router';
import { useLocation, useRouteMatch } from 'react-router-dom';
import styled from 'styled-components/macro';
import { useGetDataProductQuery } from '../../../graphql/dataproduct.generated';
import { useGetEntitiesOptimizedQuery } from '../../../graphql/hcpDataCatalog.generated';
import { useGetSearchResultsQuery } from '../../../graphql/search.generated';
import questionMark from '../../../images/wrapper.svg';
import { Dataset, EntityType, ProductAccess } from '../../../types.generated';
import { UnauthorizedPage } from '../../authorization/UnauthorizedPage';
import { useEntityRegistry } from '../../useEntityRegistry';
import { useGetAuthenticatedUser } from '../../useGetAuthenticatedUser';
import { defaultMarkdownValue } from '../shared';
import { DatasetsForm } from './DatasetsForm';
import { ExitProductModal } from './ExitProductModal';
import { InstructionsModal } from './InstructionsModal';
import { PackagesOwners } from './PackagesOwners';
import DataProductContext, { DataProduct, formInputRules, queryResultToDataProduct, mergeDataAssetsInContext } from './ProductContext';
import { ProductForm } from './ProductForm';
import './ProductRegistrationPage.less';
import { ReviewProduct } from './ReviewProduct';
import { SaveProductAsDraft } from './SaveProductAsDraft';
import { TagsAndClassifications } from './TagsAndClassifications';
import { DataAccessPoliciesTab, useDatasetDcapDetails, getDatasetUrns } from '../../entity/shared/tabs/Dataset/DataAccessPolicies/DataAccessPoliciesTab';
import { Package } from 'phosphor-react';
import { CertificationScore } from './CertificationScore';

export const ProductRegistrationPage = () => {
    const maxBatchSize = 200;
    const { url } = useRouteMatch();
    const { urn, previousUrn } = useParams<{ urn: string; previousUrn: string }>();
    const location = useLocation();
    const { loading, error, data, refetch } = useGetDataProductQuery({
        variables: { urn: previousUrn || urn },
        skip: urn === 'new' && !previousUrn,
    });
    const entityRegistry = useEntityRegistry();
    const [activeTabKey, setActiveTabKey] = useState(location.state?.activeTab || 'aboutProduct');
    const [showSaveDraftModal, setShowSaveDraftModal] = useState(false);
    const [showExitModal, setShowExitModal] = useState(false);
    const [allowEdit, setAllowEdit] = useState(false);
    const [isPublished, setIsPublished] = useState(false);
    const [title, setPageTitle] = useState('');
    const [datasetUrns, setDatasetUrns] = useState([] as string[]);
    const [batchSize, setBatchSize] = useState(0);
    const [mapRecords, setMapRecords] = useState(new Map());
    const [saving, setSaving] = useState(false);
    const [latestDPUrn, setLatestDPUrn] = useState<string | undefined>(undefined);
    const [latestDataProduct, setLatestDataProduct] = useState<any>(undefined);
    const [datasetLoadingDone, setDatasetLoadingDone] = useState(false);

    const {
        loading: loadingDS,
        error: errorDS,
        data: dataDS,
    } = useGetEntitiesOptimizedQuery({
        variables: {
            urns: datasetUrns,
        },
        skip: !datasetUrns || datasetUrns.length == 0,
    });
    const user = useGetAuthenticatedUser();
    const isProductVersionEnabled = (user && user?.platformPrivileges?.enableProductVersioning) || false;

    const dataProductOriginal = useMemo<DataProduct | undefined>(() => {
        if (urn === 'new' && !previousUrn) {
            setDatasetLoadingDone(true);
            setAllowEdit(true);
            return {
                name: '',
                uniqueId: '',
                briefDescription: '',
                description: defaultMarkdownValue,
                isDescriptionJson: true,
                datasets: [],
                modalities: [],
                hcpPackage: null,
                subpackage: null,
                domainSubDomains: [],
                hasPIIData: '',
                hasPHIData: '',
                hasPCIData: '',
                isUAISCompatible: '',
                isPublic: 'true',
                owners: [],
                tags: {},
                terms: {},
                lob: [],
                population: [],
                appID: null,
                technicalOwner: [],
                technicalSteward: [],
                businessSteward: [],
                hasOffshore: 'true', // default to true
                hasExternalAccess: 'false', // default to false for external access radio button
                deIdentificationQ: 'true',
                aggregationQ: 'true',
                researchQ: 'true',
                confidentialProprietaryQ: 'true',
                productStatus: '',
                productAccess: ProductAccess.Public,
                productVersion: '',
                hasActiveSubscriptions: '',
                isDeidentificationRestrictionAttested: false,
                isAggregationRestrictionAttested: false,
                isResearchRestrictionAttested: false,
                isOffshoreRestrictionAttested: false,
                isExternalAccessAttested: false,
                versionSummary: '',
                profileLinks: [],
                profileReports: [],
                MovementServicesQ: 'false', 
                dataIngestionQ: 'false',
                dataTransformationQ: 'false',
                dataOrchestrationQ: 'false',
                dataQualityQ: 'false',
                dataProtectionQ: 'false',
                monitoringQ: 'false',
                businessOwnerQ: 'false',
                subscriptionID: 'false',
                medallionArchitectureQ: 'false',
                icebergFormatQ: 'false',
                cloudStorageQ: 'false',
                securityScoreQ: 'false',
                subscriptionRequiredQ: 'false',
                masterDataRestrictionQ: 'false',
                platformSecurityQ: 'false',
                referenceDataCodesQ: 'false',
                masterDataIdentifiersQ: 'false',
            };
        }
        if (loading || !data?.dataProduct) {
            return undefined;
        }

        if (loadingDS) {
            return undefined;
        }

        const owners = data?.dataProduct?.ownership?.owners || [];
        const isOwner = owners.some((owner) => owner?.owner?.urn === user?.corpUser.urn);
        if (isOwner) {
            setAllowEdit(owners?.length > 0 ? isOwner : true);
        }
        return queryResultToDataProduct(data.dataProduct, entityRegistry, mapRecords);
    }, [loading, urn, data, loadingDS, errorDS, dataDS, user]);

    const { data: latestDPUrnData, loading: latestDPUrnDataLoading } = useGetSearchResultsQuery({
        variables: {
            input: {
                type: EntityType.DataProduct,
                start: 0,
                count: 1,
                query: '*',
                orFilters: [
                    {
                        and: [
                            {
                                field: 'uniqueId',
                                values: [dataProductOriginal?.uniqueId || ''],
                            },
                            {
                                field: 'latestVersion',
                                values: ['true'],
                            },
                            {
                                field: 'productStatus',
                                values: ['PUBLISHED'],
                            },
                        ],
                    },
                ],
            },
        },
        skip: !dataProductOriginal?.uniqueId || latestDPUrn !== undefined,
    });
    const {
        loading: latestDPLoading,
        error: latesDPError,
        data: latestDPData,
        refetch: latestDPRefetch,
    } = useGetDataProductQuery({
        variables: { urn: latestDPUrn || '' },
        skip: latestDPUrn === undefined || latestDPUrn === '' || (urn === 'new' && !previousUrn),
    });

    useEffect(() => {
        if (latestDPUrnDataLoading || !dataProductOriginal?.uniqueId || latestDPUrn !== undefined) {
            return;
        }
        const newLatestDPUrn = dataProductOriginal?.uniqueId
            ? latestDPUrnData?.search?.searchResults?.[0]?.entity?.urn || ''
            : previousUrn || '';
        setLatestDPUrn(newLatestDPUrn);
    }, [dataProductOriginal?.uniqueId, latestDPUrnDataLoading, latestDPUrnData]);

    useEffect(() => {
        if (latestDPLoading || latestDPUrn === undefined || latestDPUrn === '' || (urn === 'new' && !previousUrn)) {
            return;
        }
        setLatestDataProduct(latestDPData?.dataProduct || undefined);
    }, [latestDPData, latestDPLoading]);

    useEffect(() => {
        // Check if either latestDataProduct is not fetched or if latestDataProduct is fetched
        const latestDPCheck = latestDataProduct || latestDPUrn === '' || (urn === 'new' && !previousUrn);
        if (data && latestDPCheck) {
            let allRecords =
                data.dataProduct?.modalities?.modalities?.flatMap((modality) => modality?.datasets || '') || [];
            const latestRecords =
                latestDataProduct?.modalities?.modalities?.flatMap((modality) => modality?.datasets || '') || [];
            allRecords = allRecords.concat(latestRecords.filter((latestRecord) => !allRecords.includes(latestRecord)));
            const allRecordsLen = allRecords?.length;

            const currentBatchSize = batchSize;

            if (allRecordsLen > 0) {
                // Below condition is to parse and set Dataset URNs and Batch size if all Records array size is greater than batch size
                // Also, handling the last call with less than 200 records
                if (allRecordsLen + maxBatchSize - 1 >= currentBatchSize) {
                    if (currentBatchSize == 0) {
                        setDatasetUrns(allRecords.slice(batchSize, batchSize + maxBatchSize));
                        setBatchSize(batchSize + maxBatchSize);
                    } else if (dataDS?.entities) {
                        dataDS?.entities?.map((entity) => [mapRecords.set(entity?.urn, entity as Dataset)]);
                        setDatasetUrns(allRecords.slice(batchSize, batchSize + maxBatchSize));
                        setBatchSize(batchSize + maxBatchSize);

                        // Below condition to return undefined for last batch with less than 200 records
                        if (allRecordsLen < currentBatchSize) {
                            return undefined;
                        }
                    }
                } else {
                    setDatasetLoadingDone(true);
                }
            } else {
                setDatasetLoadingDone(true);
            }
        }
    }, [data, dataDS, latestDataProduct, latestDPUrn]);

    const disableDraft = (isProductVersionEnabled, dataProductOriginal, urn) => {
        return !isProductVersionEnabled
            ? dataProductOriginal?.productStatus !== 'DRAFT' && urn !== 'new'
            : !(dataProductOriginal?.productStatus === 'PUBLISHED' || dataProductOriginal?.productStatus === 'DRAFT') &&
                  urn !== 'new';
    };

    const latestVersionDataProduct = useMemo<DataProduct | undefined>(() => {
        if (urn === 'new' && !previousUrn) {
            return {
                name: '',
                uniqueId: '',
                briefDescription: '',
                description: '',
                datasets: [],
                modalities: [],
                hcpPackage: null,
                subpackage: null,
                domainSubDomains: [],
                hasPIIData: '',
                hasPHIData: '',
                hasPCIData: '',
                isUAISCompatible: '',
                isPublic: 'true',
                owners: [],
                tags: {},
                terms: {},
                lob: [],
                population: [],
                appID: null,
                technicalOwner: [],
                technicalSteward: [],
                businessSteward: [],
                hasOffshore: '',
                hasExternalAccess: '',
                deIdentificationQ: '',
                aggregationQ: '',
                researchQ: '',
                confidentialProprietaryQ: '',
                productStatus: '',
                productAccess: '',
                productVersion: '',
                hasActiveSubscriptions: '',
                isDeidentificationRestrictionAttested: false,
                isAggregationRestrictionAttested: false,
                isResearchRestrictionAttested: false,
                isOffshoreRestrictionAttested: false,
                isExternalAccessAttested: false,
                profileLinks: [],
                profileReports: [],
                MovementServicesQ: 'false', 
                dataIngestionQ: 'false',
                dataTransformationQ: 'false',
                dataOrchestrationQ: 'false',
                dataQualityQ: 'false',
                dataProtectionQ: 'false',
                monitoringQ: 'false',
                businessOwnerQ: 'false',
                subscriptionID: 'false',
                medallionArchitectureQ: 'false',
                icebergFormatQ: 'false',
                cloudStorageQ: 'false',
                securityScoreQ: 'false',
                subscriptionRequiredQ: 'false',
                masterDataRestrictionQ: 'false',
                platformSecurityQ: 'false',
                referenceDataCodesQ: 'false',
                masterDataIdentifiersQ: 'false',
            };
        }

        if (!latestDataProduct) {
            return undefined;
        }

        return queryResultToDataProduct(latestDataProduct, entityRegistry, mapRecords);
    }, [latestDataProduct, dataProductOriginal]);

    useEffect(() => {
        if (dataProductOriginal?.productStatus === 'PUBLISHED') {
            setIsPublished(true);
        }
    });
    useEffect(() => {
        if (urn === 'new' && !previousUrn) {
            setPageTitle('Product Registration Form');
        } else if (dataProductOriginal?.productStatus === 'DRAFT') {
            setPageTitle('Product Registration Form');
        } else if (!allowEdit) {
            setPageTitle('View Data Product');
        } else {
            setPageTitle('Product Editing Form');
        }
    }, [data, dataProductOriginal]);

    const [changes, setChanges] = useState<Partial<DataProduct>>({});
    const hasChanges = Object.keys(changes).length > 0;
    const [showDataAccessPoliciesTab, setShowDataAccessPoliciesTab] = useState(false);
    const initialTabCount = showDataAccessPoliciesTab ? 7 : 6;
    const [disableTab, setDisableTab] = useState(Array(initialTabCount).fill(true).map((v, i) => i === 0 ? false : true));
    const RequiredFieldsMap = {
        ProductFormRequiredFields: ['name', 'briefDescription', 'description'],
        DatasetsFormRequiredFields: ['datasets'],
        PackageOwnersRequiredFields: ['domainSubDomains', 'isUAISCompatible', 'technicalOwner', 'technicalSteward', 'businessSteward', 'lob', 'population'],
        TagsAndClassificationsRequiredFields: [
            'hasPIIData', 'hasPHIData', 'hasPCIData', 'confidentialProprietaryQ','deIdentificationQ', 'aggregationQ', 'researchQ', 'hasOffshore', 'hasExternalAccess'],
        CertificationScoreRequiredFields: [],
    };
    const tabFieldsWithoutPolicies = [
        { 0: RequiredFieldsMap['ProductFormRequiredFields'] },
        { 1: RequiredFieldsMap['DatasetsFormRequiredFields'] },
        { 2: RequiredFieldsMap['PackageOwnersRequiredFields'] },
        { 3: RequiredFieldsMap['TagsAndClassificationsRequiredFields'] },
        { 4: RequiredFieldsMap['CertificationScoreRequiredFields'] },
    ]
    const tabFieldsWithPolicies = [
        { 0: RequiredFieldsMap['ProductFormRequiredFields'] },
        { 1: RequiredFieldsMap['DatasetsFormRequiredFields'] },
        { 2: [] },
        { 3: RequiredFieldsMap['PackageOwnersRequiredFields'] },
        { 4: RequiredFieldsMap['TagsAndClassificationsRequiredFields'] },
        { 5: RequiredFieldsMap['CertificationScoreRequiredFields'] },
    ]
    const [tabPageFields, setTabPageFields] = useState(() => showDataAccessPoliciesTab ? tabFieldsWithPolicies : tabFieldsWithoutPolicies);
    // Get dataset URNs from changes or original
    const datasetsArray = changes.datasets ?? dataProductOriginal?.datasets ?? [];
    const datasetUrnsArray = getDatasetUrns(datasetsArray);
    const { loading: datasetLoading, error: datasetError, datasetDcapDetails, policyDetails, refetchGlossaryTerms } = useDatasetDcapDetails(datasetUrnsArray, true);
    // Navigation state pattern: ensures tabs are enabled before navigation occurs
    // to prevent race conditions when clicking "Continue"
    const [navigation, setNavigation] = useState<{
        targetTab: string | null,
        enableTabs: number[]
    }>({ targetTab: null, enableTabs: [] });
    const [pendingDatasetContinue, setPendingDatasetContinue] = useState(false);

    const fieldValues: Array<unknown> = Object.keys(changes)?.map((key) => {
        return { field: key, value: changes[key] };
    });

    function isDescriptionInvalid(description: any, isDescriptionJson: boolean): boolean {
        if (isDescriptionJson) {
            return (!description || isEmptyJson(description, [
                "Overview", "Business Value Proposition / Justification", "Source System of Record",
                "Access Guide", "Data Freshness", "Support Process / Feedback"]));
        }
        return !description || description === '';
    }

    function isDomainSubDomainsEmpty(value: any): boolean {
        if (value === undefined || value === null || value === '') return true;
        try {
            const parsed = typeof value === 'string' ? JSON.parse(value) : value;
            if (Array.isArray(parsed)) {
                return parsed.length === 0;
            }
            if (typeof parsed === 'object') {
                return Object.keys(parsed).length === 0;
            }
        } catch {
            // If parsing fails, treat as empty
            return true;
        }
        return false;
    }

    /*
    function hasEmptyReqFields - check if tab number sent as parameter should be disbaled if previous page's stored
    values are empty.
    return: boolean
    parameter currentTabNumb: integer of the tab in question to disable
    */
    function hasEmptyReqFields(currentTabNumb) {
        if (currentTabNumb === 0) return false; // First tab always enabled
        const tabFields = tabPageFields[currentTabNumb - 1];
        if (!tabFields) return false;
        const requiredFields = Object.values(tabFields)[0] ?? [];
        for (const field of requiredFields) {
            const value = changes[field] !== undefined ? changes[field] : dataProductOriginal?.[field];
            if (field === 'description') {
                const isDescriptionJson = (changes.isDescriptionJson ?? dataProductOriginal?.isDescriptionJson) ?? false;
                if (isDescriptionInvalid(value, isDescriptionJson)) {
                    return true;
                }
            } else if (field === 'domainSubDomains') {
                if (isDomainSubDomainsEmpty(value)) {
                    return true;
                }
            } else if (
                value === '' ||
                value === undefined ||
                value === null ||
                (Array.isArray(value) && value.length === 0) ||
                (typeof value === 'object' && value !== null && !Array.isArray(value) && Object.keys(value).length === 0)
            ) {
                return true;
            }
        }
        return false;
    }

    // 1. Dynamically update showDataAccessPoliciesTab whenever datasets with data access policies change
    useEffect(() => {
        if (datasetDcapDetails.length > 0) {
            setShowDataAccessPoliciesTab(true);
        } else {
            setShowDataAccessPoliciesTab(false);
            // If user is currently on Data Access Policies tab, move them to PackageOwner
            if (activeTabKey === 'dataAccessPolicies') {
                setActiveTabKey('PackageOwner');
            }
        }
    }, [datasetDcapDetails.length]);

    // 2. Dynamically update tabPageFields and disableTab whenever showDataAccessPoliciesTab or datasets with data access policies change
    useEffect(() => {
        const newTabPageFields = showDataAccessPoliciesTab ? tabFieldsWithPolicies : tabFieldsWithoutPolicies;
        const tabCount = showDataAccessPoliciesTab ? 7 : 6;
        const newDisableTab = [false];
        for (let i = 1; i < tabCount; i++) {
            newDisableTab[i] = newDisableTab[i - 1] || hasEmptyReqFields(i);
        }
        // Special logic for Data Access Policies and Domains & Owners:
        // 1. If datasets exist, make Data Access Policies and Domains & Owners enabled/disabled together
        // 2. But they should still be disabled if previous tabs have empty required fields
        if (showDataAccessPoliciesTab && datasetDcapDetails.length > 0) {
            // If Data Access Policies tab should be disabled due to validation
            const shouldDisable = newDisableTab[1]; // Check if Datasets tab validation failed
            
            // Apply the same disabled state to both tabs
            newDisableTab[2] = shouldDisable; // Data Access Policies
            newDisableTab[3] = shouldDisable; // Domains & Owners
        }
        setTabPageFields(newTabPageFields);
        setDisableTab(newDisableTab);
    }, [showDataAccessPoliciesTab, changes, dataProductOriginal, datasetDcapDetails.length, datasetsArray]);

    // Handle coordinated navigation - ensures tabs are enabled before navigation
    useEffect(() => {
        if (navigation.targetTab) {
            // First, enable the required tabs
            setDisableTab((curTabs) => {
                const newTabs = [...curTabs];
                navigation.enableTabs.forEach(tabIndex => {
                    newTabs[tabIndex] = false;
                });
                return newTabs;
            });
            // Then set the active tab
            setActiveTabKey(navigation.targetTab);
            // Reset navigation state
            setNavigation({ targetTab: null, enableTabs: [] });
        }
    }, [navigation]);

    useEffect(() => {
        if (pendingDatasetContinue && !datasetLoading) {
            if (datasetDcapDetails.length > 0) {
                setActiveTabKey('dataAccessPolicies');
            } else {
                setActiveTabKey('PackageOwner');
            }
            setPendingDatasetContinue(false);
        }
    }, [pendingDatasetContinue, datasetLoading, datasetDcapDetails.length]);

    const onTabChange = (activeKey) => {
        setActiveTabKey(activeKey);
    };

    const [showModal, setShowModal] = useState(false);

    const Instructions = () => {
        const LogoImage = styled(Image)`
            display: inline-block;
            height: 10px;
        `;
        LogoImage.defaultProps = {
            preview: false,
        };
        return (
            <div>
                <Divider className="DividerLarge" />
                <Space>
                    <LogoImage src={questionMark} className="instructions-logo" />
                    <button type="button" onClick={() => setShowModal(true)}>
                        <span className="instructions-link">Instructions</span>
                    </button>
                </Space>
                <InstructionsModal
                    modalTitle="Important Instructions"
                    modalOkText="OK"
                    modalVisible={showModal}
                    setModalVisible={setShowModal}
                    productVersioningFlag={isProductVersionEnabled}
                    isPublished={isPublished}
                    entityType="DataProduct"
                />
            </div>
        );
    };


    if (dataProductOriginal?.productStatus === 'DENIED') {
        return <UnauthorizedPage />;
    }

    return (
        <div className="Product-Registration">
            <Prompt
                message={(loc) => {
                    if (!hasChanges) {
                        return true;
                    }
                    if (loc.state && loc.state?.['success']) {
                        return true;
                    }
                    if (loc.pathname.startsWith(url)) {
                        return true;
                    }
                    if (urn === 'new') {
                        return true;
                    }
                    return 'You have unsaved changes, are you sure you want to leave?';
                }}
            />
            {(error || errorDS) && (
                <Result
                    status="warning"
                    title="There was an error retrieving the data product."
                    extra={error?.message || errorDS?.message}
                />
            )}
            {!error && !errorDS && (
                <Spin spinning={loading || loadingDS || saving || !datasetLoadingDone}>
                    <DataProductContext.Provider
                        value={{
                            urn,
                            raw: data?.dataProduct,
                            original: mergeDataAssetsInContext(dataProductOriginal, latestVersionDataProduct),
                            latestVersion: latestVersionDataProduct,
                            changes,
                            refetch,
                            loading,
                            saving,
                            setSaving: (newSaving) => {
                                setSaving(newSaving);
                            },
                            changeTab: (newTab) => {
                                setActiveTabKey(newTab);
                            },
                            clearChanges: () => {
                                setChanges({});
                            },
                            updateRootField: (k, v) => {
                                const merged = { ...dataProductOriginal, ...changes };
                                if (merged?.[k] !== v) {
                                    setChanges({
                                        ...changes,
                                        [k]: v,
                                    });
                                }
                            },
                            updateDataset: (newChanges) => {
                                setChanges({
                                    ...changes,
                                    ...newChanges,
                                });
                            },
                            resetRootField: (k) => {
                                const { ...newChanges } = changes;
                                delete newChanges[k];
                                setChanges(newChanges);
                            },
                        }}
                    >
                        <>
                            <div className="dataProductHeading">
                                <p className="dataProductTitle">{title}</p>
                                <div>
                                    <SaveProductAsDraft
                                        visible={showSaveDraftModal}
                                        onClose={() => {
                                            setShowSaveDraftModal(false);
                                        }}
                                        urn={urn}
                                        latestDPUrn={latestDPUrn || ''}
                                    />
                                    <ExitProductModal
                                        visible={showExitModal}
                                        onClose={() => {
                                            setShowExitModal(false);
                                        }}
                                    />
                                    <Space>
                                        <Button
                                            className="save-draft-btn"
                                            onClick={() => setShowSaveDraftModal(true)}
                                            disabled={disableDraft(isProductVersionEnabled, dataProductOriginal, urn)}
                                            hidden={!allowEdit}
                                            id="register-product-no-owner-modal-save-draft"
                                        >
                                            Save Draft
                                        </Button>
                                        <Button
                                            className="exit-btn"
                                            onClick={() => setShowExitModal(true)}
                                            id="register-product-no-owner-modal-save-draft"
                                        >
                                            Exit Form
                                        </Button>
                                    </Space>
                                </div>
                            </div>
                            <Divider className="DividerLarge" />
                            <Tabs
                                type="line"
                                tabBarExtraContent={<Instructions />}
                                tabPosition="left"
                                className="data-product-tabs"
                                activeKey={activeTabKey}
                                onChange={onTabChange}
                            >
                                <Tabs.TabPane
                                    tab={
                                        <>
                                            <div className="img-circle-white light-blue">1</div>
                                            <span className="light-blue">Main Information</span>
                                        </>
                                    }
                                    key="aboutProduct"
                                >
                                    <ProductForm
                                        isPublished={isPublished}
                                        isProductVersionEnabled={isProductVersionEnabled}
                                        allowEdit={allowEdit}
                                        onNextClick={() => {}}
                                        origin="registration"
                                        handleCancel={() => {}}
                                    />
                                </Tabs.TabPane>
                                <Tabs.TabPane
                                    tab={
                                        <>
                                            <div className="img-circle-white light-blue">2</div>
                                            <span className="light-blue">Datasets</span>
                                        </>
                                    }
                                    key="dataAndUse"
                                    disabled={
                                        (!isPublished && !isProductVersionEnabled && disableTab[1]) ||
                                        disableTab[1]
                                    }
                                >
                                    <DatasetsForm
                                        urn={urn}
                                        isPublished={isPublished}
                                        isProductVersionEnabled={isProductVersionEnabled}
                                        allowEdit={allowEdit}
                                        datasetUrn={
                                            dataProductOriginal &&
                                            dataProductOriginal?.datasets &&
                                            dataProductOriginal?.datasets.length > 0
                                                ? dataProductOriginal?.datasets[0]
                                                : ''
                                        }
                                        dcapLoading={datasetLoading}
                                        onDatasetsChange={(datasets) => {
                                            setChanges({
                                                ...changes,
                                                datasets,
                                            });
                                            setPendingDatasetContinue(true); // Set intent to navigate after state updates
                                        }}
                                        onNextClick={() => {
                                            if (datasetDcapDetails.length > 0) {
                                                setNavigation({
                                                    targetTab: 'dataAccessPolicies',
                                                    enableTabs: [2, 3] // Data Access Policies and Domains & Owners
                                                });
                                            } else {
                                                setActiveTabKey('PackageOwner');
                                            }
                                        }}
                                        origin="registration"
                                        handleCancel={() => {}}
                                        datasetDcapDetails={datasetDcapDetails}
                                        refetchGlossaryTerms={refetchGlossaryTerms}
                                    />
                                </Tabs.TabPane>
                                {showDataAccessPoliciesTab && (
                                    <Tabs.TabPane
                                        tab={
                                            <>
                                                <div className="img-circle-white light-blue">3</div>
                                                <span className="light-blue">Data Access Policies</span>
                                            </>
                                        }
                                        key="dataAccessPolicies"
                                        disabled={
                                            (!isPublished && !isProductVersionEnabled && disableTab[2]) ||
                                            disableTab[2]
                                        }
                                    >
                                        <div className="AdditionalFields">
                                            <h1 className="heading">Review Data Access Policies</h1>
                                            <Divider className="form-divider-large" />
                                            <div className="new-review-table" style={{ width: '98%', marginTop: '20px', marginBottom: '20px' }}>
                                                {activeTabKey === 'dataAccessPolicies' && (
                                                    <DataAccessPoliciesTab datasetObjects={datasetDcapDetails} policyDetails={policyDetails} />
                                                )}
                                                <div>
                                                    <Row
                                                        style={{
                                                            justifyContent: 'space-between',
                                                            marginRight: '20px',
                                                            marginTop: '50px',
                                                            marginBottom: '100px',
                                                        }}
                                                    >
                                                        <Col>
                                                            <NewStyledButton
                                                                isPrimary={false}
                                                                baseColor="#0066f5"
                                                                onClick={() => setActiveTabKey('dataAndUse')}
                                                                id="register-product-datasets-back-button"
                                                            >
                                                                Back
                                                            </NewStyledButton>
                                                        </Col>
                                                        <Col className="proceed-button-class">
                                                            <NewStyledButton
                                                                isPrimary
                                                                baseColor="#0066f5"
                                                                htmlType="submit"
                                                                id="register-product-datasets-continue-button"
                                                                onClick={() => {
                                                                    setActiveTabKey('PackageOwner');
                                                                }}
                                                            >
                                                                Continue
                                                            </NewStyledButton>
                                                        </Col>
                                                    </Row>
                                                </div>
                                            </div>
                                        </div>

                                </Tabs.TabPane>
                                )}
                                <Tabs.TabPane
                                    tab={
                                        <>
                                            <div className="img-circle-white light-blue">{showDataAccessPoliciesTab ? 4 : 3}</div>
                                            <span className="light-blue">Domains & Owners</span>
                                        </>
                                    }
                                    key="PackageOwner"
                                    disabled={
                                        (!isPublished && !isProductVersionEnabled && disableTab[showDataAccessPoliciesTab ? 3 : 2]) ||
                                        disableTab[showDataAccessPoliciesTab ? 3 : 2]
                                    }
                                >
                                    <PackagesOwners
                                        isPublished={isPublished}
                                        isProductVersionEnabled={isProductVersionEnabled}
                                        onNextClick={() => {
                                            setActiveTabKey('TagClassification');
                                        }}
                                        onBackClick={() => {
                                            if (showDataAccessPoliciesTab) {
                                                setNavigation({
                                                    targetTab: 'dataAccessPolicies',
                                                    enableTabs: [2, 3],
                                                });
                                            } else {
                                                setNavigation({
                                                    targetTab: 'dataAndUse',
                                                    enableTabs: [1, 2],
                                                });
                                            }
                                        }}
                                        urn={urn}
                                        allowEdit={allowEdit}
                                        datasetUrn=""
                                        origin="registration"
                                        handleCancel={() => {}}
                                    />
                                </Tabs.TabPane>
                                <Tabs.TabPane
                                    tab={
                                        <>
                                            <div className="img-circle-white light-blue">{showDataAccessPoliciesTab ? 5 : 4}</div>
                                            <span className="light-blue">Classifications & Tags</span>
                                        </>
                                    }
                                    key="TagClassification"
                                    disabled={
                                        (!isPublished && !isProductVersionEnabled && disableTab[showDataAccessPoliciesTab ? 4 : 3]) ||
                                        disableTab[showDataAccessPoliciesTab ? 4 : 3]
                                    }
                                >
                                    <TagsAndClassifications
                                        onNextClick={() => {
                                            setActiveTabKey('CertificationScore');
                                        }}
                                        urn={urn}
                                        allowEdit={allowEdit}
                                        isPublished={isPublished}
                                        isProductVersionEnabled={isProductVersionEnabled}
                                        datasetUrn=""
                                        origin="registration"
                                        handleCancel={() => {}}
                                    />
                                </Tabs.TabPane>
                                <Tabs.TabPane
                                    tab={
                                        <>
                                            <div className="img-circle-white light-blue">{showDataAccessPoliciesTab ? 6 : 5}</div>
                                            <span className="light-blue">Certification Score</span>
                                        </>
                                    }
                                    key="CertificationScore"
                                    disabled={
                                        (!isPublished && !isProductVersionEnabled && disableTab[showDataAccessPoliciesTab ? 5 : 4]) ||
                                        hasEmptyReqFields(showDataAccessPoliciesTab ? 5 : 4)
                                    }
                                >
                                    <CertificationScore
                                        onNextClick={() => setActiveTabKey('ReviewProduct')}
                                        urn={urn}
                                        allowEdit={allowEdit}
                                        isPublished={isPublished}
                                        isProductVersionEnabled={isProductVersionEnabled}
                                        datasetUrn=""
                                        origin="registration"
                                        handleCancel={() => {}}
                                    />
                                </Tabs.TabPane>
                                <Tabs.TabPane
                                    tab={
                                        <>
                                            <div className="img-circle-white light-blue">{showDataAccessPoliciesTab ? 7 : 6}</div>
                                            <span className="light-blue">Review & Submit</span>
                                        </>
                                    }
                                    key="ReviewProduct"
                                    disabled={
                                        (!isPublished && !isProductVersionEnabled && disableTab[showDataAccessPoliciesTab ? 6 : 5]) ||
                                        disableTab[showDataAccessPoliciesTab ? 6 : 5]
                                    }
                                >
                                    <ReviewProduct
                                        isReviewTable
                                        setActiveTabKey={setActiveTabKey}
                                        isPublished={isPublished}
                                        isProductVersionEnabled={isProductVersionEnabled}
                                        latestDPUrn={latestDPUrn}
                                        allowEdit={allowEdit}
                                        datasetDcapDetails={datasetDcapDetails}
                                        dcapPolicyDetails={policyDetails}
                                        refetchGlossaryTerms={refetchGlossaryTerms}
                                    />
                                </Tabs.TabPane>
                            </Tabs>
                        </>
                    </DataProductContext.Provider>
                </Spin>
            )}
        </div>
    );
};
