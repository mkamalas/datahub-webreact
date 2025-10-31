import { Alert, Col, Divider, Modal, Result, Row, Spin } from 'antd';
import React, { Suspense, lazy, useContext, useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { useHistory } from 'react-router-dom';
import { useGetDataProductQuery, useUpdateHcpDataProductMutation } from '../../../../graphql/dataproduct.generated';
import { useGetSearchResultsQuery } from '../../../../graphql/search.generated';
import { EntityType } from '../../../../types.generated';
import EntityContext, { useMutationUrn } from '../../../entity/shared/EntityContext';
import { getDataForEntityType } from '../../../entity/shared/containers/profile/utils';
import { useEntityRegistry } from '../../../useEntityRegistry';
import { useGetAuthenticatedUser } from '../../../useGetAuthenticatedUser';
import DataUsageRightsContext from '../../dataUsageRights/DataUsageRightsContext';
import { ProductStatus } from '../../shared';
import { PackagesOwners } from '../PackagesOwners';
import DataProductContext, { DataProduct, mergeDataAssetsInContext, queryResultToDataProduct } from '../ProductContext';
import { ProductForm } from '../ProductForm';
import { SubmitProduct } from '../ReviewProduct';
import { TagsAndClassifications } from '../TagsAndClassifications';
import { DatasetsSection } from './ProductSummaryComponents';
import './ProductSummaryTab.less';
import { NewStyledButton } from '@src/app/shared/styleUtils';

const ReviewProduct = lazy(() => import('../ReviewProduct').then((module) => ({ default: module.ReviewProduct })));

const ProductContent = React.memo(
    ({
        productUrn,
        loading,
        error,
        data,
        instanceMap,
        setInstanceMap,
    }: {
        productUrn: any;
        loading: any;
        error: any;
        data: any;
        instanceMap?: any;
        setInstanceMap?: any;
    }) => {
        const entityRegistry = useEntityRegistry();
        const me = useGetAuthenticatedUser();
        const isProductVersionEnabled = (me && me?.platformPrivileges?.enableProductVersioning) || false;
        const [updateDataProduct] = useUpdateHcpDataProductMutation();
        const { clearChanges, refetch, changes, original } = useContext(DataProductContext);
        const [allowEdit, setAllowEdit] = useState(false);
        const [mapRecords, setMapRecords] = useState(new Map());
        // Main information tab components
        const [showProductDescription, setShowProductDescription] = useState(false);
        const [showProductVisibility, setShowProductVisibility] = useState(false);
        const [showProductName, setShowProductName] = useState(false);

        // Documentation tab components
        const [showOverview, setShowOverview] = useState(false);
        const [showJustification, setShowJustification] = useState(false);
        const [showBuisnessUseCase, setShowBuisnessUseCase] = useState(false);
        const [showArchitecture, setShowArchitecture] = useState(false);
        const [showSourceSystemRecord, setShowSourceSystemRecord] = useState(false);
        const [showAccessGuide, setShowAccessGuide] = useState(false);
        const [showDataFreshness, setShowDataFreshness] = useState(false);
        const [showSupportProcessFeedback, setShowSupportProcessFeedback] = useState(false);
        const [showUsefulLinks, setShowUsefulLinks] = useState(false);
        const [showAdditionalDocumentation, setShowAdditionalDocumentation] = useState(false);

        // Package owners tab components
        const [showDomainSubDomains, setShowDomainSubDomains] = useState(false);
        const [showPackageSubpackage, setShowPackageSubpackage] = useState(false);
        const [showAssetAssociation, setShowAssetAssociation] = useState(false);
        const [showIsUAISCompatible, setShowIsUAISCompatible] = useState(false);
        const [showtechnicalOwner, setShowTechnicalOwner] = useState(false);
        const [showLob, setShowLob] = useState(false);
        const [showAppID, setShowAppID] = useState(false);
        const [showPopulation, setShowPopulation] = useState(false);

        // Data restrictions tab components
        const [showDeidentificationRestrictions, setShowDeidentificationRestrictions] = useState(false);
        const [showAggregationRestrictions, setShowAggregationRestrictions] = useState(false);
        const [showResearchRestrictions, setShowResearchRestrictions] = useState(false);
        const [showOfshoreRestrictions, setShowOffshoreRestrictions] = useState(false);
        const [showExtenalAccessRestrictions, setShowExtenalAccessRestrictions] = useState(false);

        // Protected Information components
        const [showPIIData, setShowPIIData] = useState(false);
        const [showPHIData, setShowPHIData] = useState(false);
        const [showPCIData, setShowPCIData] = useState(false);

        // Confidential Information components
        const [showConfidentialProprietaryQ, setShowConfidentialProprietaryQ] = useState(false);

        // Data Profile components
        const [showAddedLinks, setShowAddedLinks] = useState(false);

        // Glossary Terms and Tags components
        const [showTerms, setShowTerms] = useState(false);
        const [showTags, setShowTags] = useState(false);

        const { urn } = useParams<{ urn: string }>();
        const isProductUrn = urn.includes('dataProduct') || false;
        const [disableProductEditLink, setDisableProductEditLink] = useState(false);
        const [disablePackageEditLink, setDisablePackageEditLink] = useState(false);
        const [disableTagClassificationEditLink, setDisableTagClassificationEditLink] = useState(false);
        const history = useHistory();
        const mutationUrn = useMutationUrn();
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
                                    values: [data?.dataProduct?.properties?.uniqueId || ''],
                                },
                                {
                                    field: 'latestVersion',
                                    values: ['true'],
                                },
                                {
                                    field: 'productStatus',
                                    values: [ProductStatus.Published],
                                },
                            ],
                        },
                    ],
                },
            },
            skip: !data?.dataProduct?.properties?.uniqueId,
            fetchPolicy: 'cache-first',
        });
        const latestDPUrn = latestDPUrnData?.search?.searchResults?.[0]?.entity?.urn || '';
        const dataProduct = useMemo<DataProduct | undefined>(() => {
            if (loading || !data?.dataProduct) {
                return undefined;
            }
            if (data?.dataProduct?.properties?.productStatus !== ProductStatus.Published) {
                data.dataProduct?.ownership?.owners?.forEach((owner) => {
                    if (owner?.owner?.urn === me?.corpUser.urn) {
                        setAllowEdit(true);
                    }
                });
                if (data?.dataProduct?.approvalProperties?.ApproverRole?.includes('Tier 1')) {
                    setAllowEdit(true);
                }
            }
            return queryResultToDataProduct(data.dataProduct, entityRegistry);
        }, [loading, data]);
        const enableEditLinks = () => {
            setDisableProductEditLink(false);
            setDisablePackageEditLink(false);
            setDisableTagClassificationEditLink(false);
        };
        const isPublished = isProductUrn ? dataProduct?.productStatus === ProductStatus.Published : false;
        useEffect(() => {
            if (dataProduct?.productStatus === 'DENIED') {
                setDisableProductEditLink(true);
                setDisablePackageEditLink(true);
                setDisableTagClassificationEditLink(true);
            }
        }, [dataProduct]);

        const handleCancel = () => {
            enableEditLinks();
            findWhichModalToClose();
            clearChanges();
        };

        function submitChanges() {
            SubmitProduct(
                {
                    ...dataProduct,
                    updatedVersion: dataProduct?.productVersion,
                    ...changes,
                    latestDPUrn,
                },
                me,
                undefined,
                history,
                updateDataProduct,
                productUrn,
                clearChanges,
                dataProduct,
                refetch,
                'product-summary',
            );
        }

        const MainInformationContent = ({ text }) => (
            <ProductForm
                readOnly={productUrn !== 'new'}
                allowEdit={allowEdit}
                handleSubmit={(updatedDescription) => (
                    findWhichModalToClose(),
                    SubmitProduct(
                        {
                            ...dataProduct,
                            updatedVersion: dataProduct?.productVersion,
                            ...{ description: updatedDescription },
                            latestDPUrn,
                        },
                        me,
                        undefined,
                        history,
                        updateDataProduct,
                        productUrn,
                        clearChanges,
                        dataProduct,
                        refetch,
                        'product-summary',
                    )
                )}
                origin={text.concat('-approvals')}
                showDocumentationOnly={false}
                handleCancel={handleCancel}
                isPublished={isPublished}
                isProductVersionEnabled={isProductVersionEnabled}
            />
        );

        const PackageContent = ({ text }) => (
            <PackagesOwners
                readOnly={false}
                urn={productUrn}
                allowEdit={allowEdit}
                datasetUrn=""
                origin={text.concat('-approvals')}
                handleCancel={handleCancel}
                isPublished={isPublished}
                isProductVersionEnabled={isProductVersionEnabled}
            />
        );

        const DataRestrictionsContent = ({ text }) => (
            <TagsAndClassifications
                readOnly={false}
                handleSubmit={(terms, tags) => {
                    findWhichModalToClose();
                    SubmitProduct(
                        {
                            ...dataProduct,
                            updatedVersion: dataProduct?.productVersion,
                            ...{ terms: terms, tags: tags },
                            latestDPUrn,
                        },
                        me,
                        undefined,
                        history,
                        updateDataProduct,
                        productUrn,
                        clearChanges,
                        dataProduct,
                        refetch,
                        'product-summary',
                        null,
                        mutationUrn,
                    );
                }}
                urn={productUrn}
                allowEdit={allowEdit}
                datasetUrn=""
                origin={text.concat('-approvals')}
                handleCancel={handleCancel}
                isPublished={isPublished}
                isProductVersionEnabled={isProductVersionEnabled}
            />
        );

        const findWhichModalToClose = () => {
            const modals = [
                { state: showProductVisibility, setState: setShowProductVisibility },
                { state: showProductName, setState: setShowProductName },
                { state: showProductDescription, setState: setShowProductDescription },
                { state: showDomainSubDomains, setState: setShowDomainSubDomains },
                { state: showAssetAssociation, setState: setShowAssetAssociation },
                { state: showPackageSubpackage, setState: setShowPackageSubpackage },
                { state: showIsUAISCompatible, setState: setShowIsUAISCompatible },
                { state: showtechnicalOwner, setState: setShowTechnicalOwner },
                { state: showLob, setState: setShowLob },
                { state: showAppID, setState: setShowAppID },
                { state: showPopulation, setState: setShowPopulation },
                { state: showDeidentificationRestrictions, setState: setShowDeidentificationRestrictions },
                { state: showAggregationRestrictions, setState: setShowAggregationRestrictions },
                { state: showResearchRestrictions, setState: setShowResearchRestrictions },
                { state: showOfshoreRestrictions, setState: setShowOffshoreRestrictions },
                { state: showExtenalAccessRestrictions, setState: setShowExtenalAccessRestrictions },
                { state: showPIIData, setState: setShowPIIData },
                { state: showPHIData, setState: setShowPHIData },
                { state: showPCIData, setState: setShowPCIData },
                { state: showConfidentialProprietaryQ, setState: setShowConfidentialProprietaryQ },
                { state: showTerms, setState: setShowTerms },
                { state: showTags, setState: setShowTags },
                { state: showOverview, setState: setShowOverview },
                { state: showJustification, setState: setShowJustification },
                { state: showBuisnessUseCase, setState: setShowBuisnessUseCase },
                { state: showArchitecture, setState: setShowArchitecture },
                { state: showSourceSystemRecord, setState: setShowSourceSystemRecord },
                { state: showAccessGuide, setState: setShowAccessGuide },
                { state: showDataFreshness, setState: setShowDataFreshness },
                { state: showSupportProcessFeedback, setState: setShowSupportProcessFeedback },
                { state: showUsefulLinks, setState: setShowUsefulLinks },
                { state: showAdditionalDocumentation, setState: setShowAdditionalDocumentation },
                { state: showAddedLinks, setState: setShowAddedLinks },
            ];

            for (const modal of modals) {
                if (modal.state) {
                    modal.setState(false);
                    break;
                }
            }
        };

        const shouldMainInfoModalBeVisible = () => {
            return showProductVisibility || showProductName || showProductDescription;
        };

        const shouldDomainsAndOwnersModalBeVisible = () => {
            return (
                showAssetAssociation ||
                showPackageSubpackage ||
                showDomainSubDomains ||
                showIsUAISCompatible ||
                showtechnicalOwner ||
                showLob ||
                showAppID ||
                showPopulation
            );
        };
        const shouldDataRestrictionsModalBeVisible = () => {
            return (
                showDeidentificationRestrictions ||
                showAggregationRestrictions ||
                showResearchRestrictions ||
                showOfshoreRestrictions ||
                showExtenalAccessRestrictions
            );
        };

        const shouldProtectedInformationModalBeVisible = () => {
            return showPIIData || showPHIData || showPCIData;
        };

        const shouldConfidentialInformationModalBeVisible = () => {
            return showConfidentialProprietaryQ;
        };

        const whichDocumentationSectionShoulBeVisible = () => {
            if (showOverview) {
                return 'Overview';
            }
            if (showJustification) {
                return 'Justification';
            }
            if (showBuisnessUseCase) {
                return 'BusinessUseCase';
            }
            if (showArchitecture) {
                return 'Architecture';
            }
            if (showSourceSystemRecord) {
                return 'SourceSystemRecord';
            }
            if (showAccessGuide) {
                return 'AccessGuide';
            }
            if (showDataFreshness) {
                return 'DataFreshness';
            }
            if (showSupportProcessFeedback) {
                return 'SupportProcessFeedback';
            }
            if (showUsefulLinks) {
                return 'UsefulLinks';
            }
            if (showAdditionalDocumentation) {
                return 'AdditionalDocumentation';
            }
            return '';
        };
        return (
            <Suspense fallback={<Spin />}>
                {!error && !loading && (
                    <div className="product-approval-summary">
                        <div className="product-approval-content">
                            <>
                                {dataProduct?.versionSummary && (
                                    <ReviewProduct
                                        sectionToDisplay="versionSummary"
                                        approvalTab
                                        isProductVersionEnabled={isProductVersionEnabled}
                                        latestDPUrn={latestDPUrn}
                                        allowEdit={allowEdit}
                                    />
                                )}
                                <ReviewProduct
                                    sectionToDisplay="aboutProduct"
                                    setShowProductVisibility={setShowProductVisibility}
                                    setShowProductName={setShowProductName}
                                    setShowProductDescription={setShowProductDescription}
                                    approvalTab
                                    isProductVersionEnabled={isProductVersionEnabled}
                                    latestDPUrn={latestDPUrn}
                                    allowEdit={allowEdit}
                                />
                                <Modal
                                    width={showProductDescription ? 850 : 420}
                                    title="Edit Product"
                                    open={shouldMainInfoModalBeVisible()}
                                    footer={
                                        <div
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'flex-end',
                                            }}
                                        >
                                            <NewStyledButton
                                                isPrimary={false}
                                                baseColor="#0066F5"
                                                type="text"
                                                onClick={handleCancel}
                                            >
                                                Cancel
                                            </NewStyledButton>
                                            <NewStyledButton
                                                isPrimary
                                                baseColor="#0066F5"
                                                data-testid="add-link-modal-add-button"
                                                form="addLinkForm"
                                                key="submit"
                                                htmlType="submit"
                                                onClick={() => {
                                                    findWhichModalToClose();
                                                    submitChanges();
                                                }}
                                            >
                                                Submit Changes
                                            </NewStyledButton>
                                        </div>
                                    }
                                    onCancel={handleCancel}
                                >
                                    {MainInformationContent({
                                        text: showProductVisibility
                                            ? 'visibility'
                                            : showProductName
                                            ? 'name'
                                            : showProductDescription
                                            ? 'description'
                                            : '',
                                    })}
                                </Modal>
                                <ReviewProduct
                                    sectionToDisplay="documentation"
                                    approvalTab
                                    isProductVersionEnabled={isProductVersionEnabled}
                                    latestDPUrn={latestDPUrn}
                                    allowEdit={allowEdit}
                                    setShowOverview={setShowOverview}
                                    setShowJustification={setShowJustification}
                                    setShowBuisnessUseCase={setShowBuisnessUseCase}
                                    setShowArchitecture={setShowArchitecture}
                                    setShowSourceSystemRecord={setShowSourceSystemRecord}
                                    setShowAccessGuide={setShowAccessGuide}
                                    setShowDataFreshness={setShowDataFreshness}
                                    setShowSupportProcessFeedback={setShowSupportProcessFeedback}
                                    setShowUsefulLinks={setShowUsefulLinks}
                                    setShowAdditionalDocumentation={setShowAdditionalDocumentation}
                                />
                                {(showOverview ||
                                    showJustification ||
                                    showBuisnessUseCase ||
                                    showArchitecture ||
                                    showSourceSystemRecord ||
                                    showAccessGuide ||
                                    showDataFreshness ||
                                    showSupportProcessFeedback ||
                                    showUsefulLinks ||
                                    showAdditionalDocumentation) &&
                                    MainInformationContent({ text: whichDocumentationSectionShoulBeVisible() })}
                                <ReviewProduct
                                    sectionToDisplay="roleSelection"
                                    approvalTab
                                    isProductVersionEnabled={isProductVersionEnabled}
                                    latestDPUrn={latestDPUrn}
                                    allowEdit={allowEdit}
                                />
                                {!shouldMainInfoModalBeVisible() && (
                                    <DatasetsSection
                                        allowEdit={allowEdit}
                                        setDisableProductEditLink={setDisableProductEditLink}
                                        setDisablePackageEditLink={setDisablePackageEditLink}
                                        setDisableTagClassificationEditLink={setDisableTagClassificationEditLink}
                                        disableEdit={disableProductEditLink}
                                        hideEditButton={!isProductUrn}
                                        instanceMap={instanceMap}
                                        setInstanceMap={setInstanceMap}
                                    />
                                )}
                                <ReviewProduct
                                    sectionToDisplay="dataAccessPolicies"
                                    approvalTab
                                    isProductVersionEnabled={isProductVersionEnabled}
                                    latestDPUrn={latestDPUrn}
                                />
                                <ReviewProduct
                                    sectionToDisplay="domainAndOwners"
                                    setShowAssetAssociation={setShowAssetAssociation}
                                    setShowPackageSubpackage={setShowPackageSubpackage}
                                    setShowDomainSubDomains={setShowDomainSubDomains}
                                    setShowIsUAISCompatible={setShowIsUAISCompatible}
                                    setShowLob={setShowLob}
                                    setShowTechnicalOwner={setShowTechnicalOwner}
                                    setShowAppID={setShowAppID}
                                    setShowPopulation={setShowPopulation}
                                    approvalTab
                                    isProductVersionEnabled={isProductVersionEnabled}
                                    latestDPUrn={latestDPUrn}
                                    allowEdit={allowEdit}
                                />
                                <Modal
                                    width={showLob || showPopulation || showtechnicalOwner || showAppID ? 440 : 850}
                                    bodyStyle={
                                        showtechnicalOwner
                                            ? { height: '520px', paddingTop: '0px', display: 'inline-block' }
                                            : { height: '220px', paddingTop: '0px', display: 'inline-block' }
                                    }
                                    title="Domains & Owners"
                                    open={shouldDomainsAndOwnersModalBeVisible()}
                                    footer={
                                        <div
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'flex-end',
                                            }}
                                        >
                                            <NewStyledButton
                                                isPrimary={false}
                                                baseColor="#0066F5"
                                                type="text"
                                                onClick={handleCancel}
                                            >
                                                Cancel
                                            </NewStyledButton>
                                            <NewStyledButton
                                                isPrimary
                                                baseColor="#0066F5"
                                                data-testid="add-link-modal-add-button"
                                                form="addLinkForm"
                                                key="submit"
                                                htmlType="submit"
                                                onClick={() => {
                                                    findWhichModalToClose();
                                                    submitChanges();
                                                }}
                                            >
                                                Submit Changes
                                            </NewStyledButton>
                                        </div>
                                    }
                                    onCancel={handleCancel}
                                >
                                    {PackageContent({
                                        text: showAssetAssociation
                                            ? 'dataAssetAssociation'
                                            : showDomainSubDomains
                                            ? 'domainSubDomains'
                                            : showPackageSubpackage
                                            ? 'packageSubpackage'
                                            : showIsUAISCompatible
                                            ? 'isUAISCompatible'
                                            : showtechnicalOwner
                                            ? 'technicalOwner'
                                            : showLob
                                            ? 'lob'
                                            : showAppID
                                            ? 'appID'
                                            : showPopulation
                                            ? 'population'
                                            : '',
                                    })}
                                </Modal>
                                <ReviewProduct
                                    sectionToDisplay="dataRestrictions"
                                    setShowDeidentificationRestrictions={setShowDeidentificationRestrictions}
                                    setShowAggregationRestrictions={setShowAggregationRestrictions}
                                    setShowResearchRestrictions={setShowResearchRestrictions}
                                    setShowOffshoreRestrictions={setShowOffshoreRestrictions}
                                    setShowExtenalAccessRestrictions={setShowExtenalAccessRestrictions}
                                    approvalTab
                                    isProductVersionEnabled={isProductVersionEnabled}
                                    latestDPUrn={latestDPUrn}
                                    allowEdit={original?.productVersion.endsWith('.0') && allowEdit}
                                />
                                <Modal
                                    width={800}
                                    bodyStyle={{ height: '230px', paddingTop: '10px' }}
                                    title="Data Restrictions"
                                    open={shouldDataRestrictionsModalBeVisible()}
                                    footer={
                                        <div
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'flex-end',
                                            }}
                                        >
                                            <NewStyledButton
                                                isPrimary={false}
                                                baseColor="#0066F5"
                                                type="text"
                                                onClick={handleCancel}
                                            >
                                                Cancel
                                            </NewStyledButton>
                                            <NewStyledButton
                                                isPrimary
                                                baseColor="#0066F5"
                                                data-testid="add-link-modal-add-button"
                                                form="addLinkForm"
                                                key="submit"
                                                htmlType="submit"
                                                onClick={() => {
                                                    findWhichModalToClose();
                                                    submitChanges();
                                                }}
                                            >
                                                Submit Changes
                                            </NewStyledButton>
                                        </div>
                                    }
                                    onCancel={handleCancel}
                                >
                                    {DataRestrictionsContent({
                                        text: showDeidentificationRestrictions
                                            ? 'deidentificationRestrictions'
                                            : showAggregationRestrictions
                                            ? 'aggregationRestrictions'
                                            : showResearchRestrictions
                                            ? 'researchRestrictions'
                                            : showOfshoreRestrictions
                                            ? 'offshoreRestrictions'
                                            : showExtenalAccessRestrictions
                                            ? 'externalAccessRestrictions'
                                            : showPCIData
                                            ? 'pciData'
                                            : showPHIData
                                            ? 'phiData'
                                            : showPIIData
                                            ? 'piiData'
                                            : '',
                                    })}
                                </Modal>
                                <ReviewProduct
                                    sectionToDisplay="protectedInformation"
                                    approvalTab
                                    isProductVersionEnabled={isProductVersionEnabled}
                                    latestDPUrn={latestDPUrn}
                                    allowEdit={original?.productVersion.endsWith('.0') && allowEdit}
                                    setShowPIIData={setShowPIIData}
                                    setShowPHIData={setShowPHIData}
                                    setShowPCIData={setShowPCIData}
                                />
                                <Modal
                                    width={600}
                                    bodyStyle={{ height: '200px', paddingTop: '10px' }}
                                    title="Protected Information"
                                    open={shouldProtectedInformationModalBeVisible()}
                                    footer={
                                        <div
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'flex-end',
                                            }}
                                        >
                                            <NewStyledButton
                                                isPrimary={false}
                                                baseColor="#0066F5"
                                                type="text"
                                                onClick={handleCancel}
                                            >
                                                Cancel
                                            </NewStyledButton>
                                            <NewStyledButton
                                                isPrimary
                                                baseColor="#0066F5"
                                                data-testid="add-link-modal-add-button"
                                                form="addLinkForm"
                                                key="submit"
                                                htmlType="submit"
                                                onClick={() => {
                                                    findWhichModalToClose();
                                                    submitChanges();
                                                }}
                                            >
                                                Submit Changes
                                            </NewStyledButton>
                                        </div>
                                    }
                                    onCancel={handleCancel}
                                >
                                    {DataRestrictionsContent({
                                        text: showPCIData
                                            ? 'pciData'
                                            : showPHIData
                                            ? 'phiData'
                                            : showPIIData
                                            ? 'piiData'
                                            : '',
                                    })}
                                </Modal>
                                <ReviewProduct
                                    sectionToDisplay="confidentialInformation"
                                    approvalTab
                                    isProductVersionEnabled={isProductVersionEnabled}
                                    latestDPUrn={latestDPUrn}
                                    allowEdit={original?.productVersion.endsWith('.0') && allowEdit}
                                    setShowConfidentialProprietaryQ={setShowConfidentialProprietaryQ}
                                />
                                <Modal
                                    width={600}
                                    bodyStyle={{ height: '200px', paddingTop: '10px' }}
                                    title="Confidential Information"
                                    open={shouldConfidentialInformationModalBeVisible()}
                                    footer={
                                        <div
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'flex-end',
                                            }}
                                        >
                                            <NewStyledButton
                                                isPrimary={false}
                                                baseColor="#0066F5"
                                                type="text"
                                                onClick={handleCancel}
                                            >
                                                Cancel
                                            </NewStyledButton>
                                            <NewStyledButton
                                                isPrimary
                                                baseColor="#0066F5"
                                                data-testid="add-link-modal-add-button"
                                                form="addLinkForm"
                                                key="submit"
                                                htmlType="submit"
                                                onClick={() => {
                                                    findWhichModalToClose();
                                                    submitChanges();
                                                }}
                                            >
                                                Submit Changes
                                            </NewStyledButton>
                                        </div>
                                    }
                                    onCancel={handleCancel}
                                >
                                    {DataRestrictionsContent({text:
                                        showConfidentialProprietaryQ ? 'confidentialProprietaryQ' : ''
                                    })}
                                </Modal>
                                <ReviewProduct
                                    sectionToDisplay="dataProfile"
                                    approvalTab
                                    isProductVersionEnabled={isProductVersionEnabled}
                                    latestDPUrn={latestDPUrn}
                                    allowEdit={allowEdit}
                                    setShowAddedLinks={setShowAddedLinks}
                                />
                                <Modal
                                    width={744}
                                    style={{ height: '200px' }}
                                    bodyStyle={{ paddingTop: '10px', height: 'auto' }}
                                    title="Data Profile"
                                    open={showAddedLinks}
                                    footer={
                                        <div
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'flex-end',
                                            }}
                                        >
                                            <NewStyledButton
                                                isPrimary={false}
                                                baseColor="#0066F5"
                                                type="text"
                                                onClick={handleCancel}
                                            >
                                                Cancel
                                            </NewStyledButton>
                                            <NewStyledButton
                                                isPrimary
                                                baseColor="#0066F5"
                                                data-testid="add-link-modal-add-button"
                                                form="addLinkForm"
                                                key="submit"
                                                htmlType="submit"
                                                onClick={() => {
                                                    findWhichModalToClose();
                                                    submitChanges();
                                                }}
                                            >
                                                Submit Changes
                                            </NewStyledButton>
                                        </div>
                                    }
                                    onCancel={handleCancel}
                                >
                                    {DataRestrictionsContent({ text: showAddedLinks ? 'addedLinks' : '' })}
                                </Modal>
                                <ReviewProduct
                                    sectionToDisplay="glossaryTermsAndTags"
                                    approvalTab
                                    isProductVersionEnabled={isProductVersionEnabled}
                                    latestDPUrn={latestDPUrn}
                                    allowEdit={allowEdit}
                                    setShowTerms={setShowTerms}
                                    setShowTags={setShowTags}
                                />
                                {DataRestrictionsContent({
                                    text: showTerms ? 'terms' : showTags ? 'tags' : showAddedLinks ? 'addedLinks' : '',
                                })}
                                <ReviewProduct
                                    sectionToDisplay="roleSelection"
                                    approvalTab
                                    isProductVersionEnabled={isProductVersionEnabled}
                                    latestDPUrn={latestDPUrn}
                                    allowEdit={allowEdit}
                                />
                            </>
                        </div>
                    </div>
                )}
            </Suspense>
        );
    },
);

export default function DataProductSummary({
    instanceMap,
    setInstanceMap,
}: {
    instanceMap?: any;
    setInstanceMap?: any;
}) {
    let productUrn = '';
    const { urn } = useParams<{ urn: string }>();
    const isProductUrn = urn.includes('dataProduct') || false;
    const { raw: contextData, loading: contextLoading, error: contextError } = useContext(DataUsageRightsContext);
    if (!isProductUrn) {
        if (contextError || (!contextLoading && !contextError && !contextData)) {
            return <Alert type="error" message={contextError?.message || 'Entity failed to load'} />;
        }
        productUrn = contextData?.dfSubscriptionMVP?.dataProductModality?.dataProduct.urn || '';
    } else {
        productUrn = urn;
    }

    const {
        data,
        loading,
        error,
        refetch,
    } = useGetDataProductQuery({
        variables: { urn: productUrn },
        fetchPolicy: 'cache-first',
    });

    const productEntityData =
        (data &&
            getDataForEntityType({
                data: data[Object.keys(data)[0]],
                entityType: EntityType.DataProduct,
                getOverrideProperties: () => ({}),
            })) ||
        null;

    if (error || (!loading && !error && !data)) {
        return <Alert type="error" message={error?.message || 'Entity failed to load'} />;
    }

    const entityContextValue = React.useMemo(
        () => ({
            urn,
            entityType: EntityType.DataProduct,
            entityData: productEntityData,
            baseEntity: data,
            loading,
            dataNotCombinedWithSiblings: data,
            updateEntity: () => Promise.resolve({}),
            routeToTab: () => {},
            refetch,
            lineage: undefined,
        }),
        [urn, data, productEntityData, loading, refetch],
    );

    return (
        <EntityContext.Provider value={entityContextValue}>
            <Suspense fallback={<Spin />}>
                {error && <Result status="warning" title="There was an error retrieving the data product." />}
                {loading && <Spin spinning={loading} size="default" style={{ paddingTop: '200px' }} />}
                {!error && !loading && (
                    <ProductContent
                        data={data}
                        error={error}
                        loading={loading}
                        productUrn={productUrn}
                        instanceMap={instanceMap}
                        setInstanceMap={setInstanceMap}
                    />
                )}
            </Suspense>
        </EntityContext.Provider>
    );
}

export function DataProductSummaryForBundle({ productUrn }: { productUrn: string }) {
    const { data, loading, error, refetch } = useGetDataProductQuery({ variables: { urn: productUrn } , fetchPolicy: 'cache-first' });
    const entityRegistry = useEntityRegistry();

    const productEntityData =
        (data &&
            getDataForEntityType({
                data: data[Object.keys(data)[0]],
                entityType: EntityType.DataProduct,
                getOverrideProperties: () => ({}),
            })) ||
        null;

    if (error || (!loading && !error && !data)) {
        return <Alert type="error" message={error?.message || 'Entity failed to load'} />;
    }

    const dataProduct = useMemo<DataProduct | undefined>(() => {
        if (loading || !data?.dataProduct) {
            return undefined;
        }
        return queryResultToDataProduct(data.dataProduct, entityRegistry);
    }, [loading, data]);

    const entityContextValue = React.useMemo(
        () => ({
            urn: productUrn,
            entityType: EntityType.DataProduct,
            entityData: productEntityData,
            baseEntity: data,
            loading,
            dataNotCombinedWithSiblings: data,
            updateEntity: () => Promise.resolve({}),
            routeToTab: () => {},
            refetch,
            lineage: undefined,
        }),
        [productUrn, data, productEntityData, loading, refetch],
    );

    const [instanceMap, setInstanceMap] = useState(new Map() as Map<string, any[]>);
    const [changesDP, setChangesDP] = useState<Partial<DataProduct>>({});

    return (
        <EntityContext.Provider value={entityContextValue}>
            <DataProductContext.Provider
                value={{
                    urn: productUrn,
                    raw: data?.dataProduct,
                    approvalProperties: undefined,
                    original: mergeDataAssetsInContext(dataProduct, undefined),
                    latestVersion: dataProduct,
                    changes: changesDP,
                    refetch: refetch,
                    loading,
                    changeTab: (_newTab) => {},
                    clearChanges: () => {
                        setChangesDP({});
                    },
                    updateRootField: (k, v) => {
                        setChangesDP({
                            ...changesDP,
                            [k]: v,
                        });
                    },
                    updateDataset: (newChanges) => {
                        setChangesDP({
                            ...changesDP,
                            ...newChanges,
                        });
                    },
                    resetRootField: (k) => {
                        const { ...newChanges } = changesDP;
                        delete newChanges[k];
                        setChangesDP(newChanges);
                    },
                }}
            >
                <Suspense fallback={<Spin />}>
                    {error && <Result status="warning" title="There was an error retrieving the data product." />}
                    {loading && <Spin spinning={loading} size="default" style={{ paddingTop: '200px' }} />}
                    {!error && !loading && (
                        <ProductContent
                            data={data}
                            error={error}
                            loading={loading}
                            productUrn={productUrn}
                            instanceMap={instanceMap}
                            setInstanceMap={setInstanceMap}
                        />
                    )}
                </Suspense>
            </DataProductContext.Provider>
        </EntityContext.Provider>
    );
}
