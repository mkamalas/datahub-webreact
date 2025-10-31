import { DownOutlined, EditOutlined, UpOutlined } from '@ant-design/icons';
import { useApolloClient } from '@apollo/client';
import MDEditor from '@uiw/react-md-editor';
import { Button, Checkbox, Col, Divider, Form, Input, Modal, Row, Spin, Tooltip, message } from 'antd';
import React, { Suspense, useContext, useEffect, useState } from 'react';
import { useHistory } from 'react-router';
import styled from 'styled-components/macro';
import {
    useCreateHcpDataProductMutation,
    useUpdateHcpDataProductMutation,
} from '../../../graphql/dataproduct.generated';
import { useMutationUrn } from '../../entity/shared/EntityContext';
import { useGetSearchResultsQuery } from '../../../graphql/search.generated';
import MeshCertificationScore from '../components/MeshCertificationScore';
import CheckCircle from '../../../images/CheckCircle.svg';
import Icon from '../../../images/Icon.png';
import {
    DataAssetStatus,
    BusinessIntelligenceReportType,
    BusinessIntelligenceReportsMetadataInput,
    EntityType,
    InstitutionalMemoryMetadataUpdate,
    OwnershipType,
    ProductAccess,
    ProductStatus,
    TagAssociationUpdate,
    TermAssociationUpdate,
} from '../../../types.generated';
import { StyledTable } from '../../entity/shared/components/styled/StyledTable';
import { REDESIGN_COLORS } from '../../entity/shared/constants';
import { EditorReviewPage } from '../../shared/EditorReviewPage';
import { NewStyledButton } from '../../shared/styleUtils';
import TagTermGroup from '../../shared/tags/TagTermGroup';
import { useGetAuthenticatedUser } from '../../useGetAuthenticatedUser';
import { CustomFormElementTitle } from '../components/CustomFormElementTitle';
import { OwnerPreview } from '../components/OwnerPreview';
import { ViewDatasetSelection } from '../components/ViewDatasetSelection';
import { ViewRoleSelection } from '../components/ViewRoleSelection';
import {
    GetDomainSubDomains,
    GetDomainUrns,
    GetSubpackageNameFromTermForFilter,
    dataProductItempProps,
    isJsonString,
} from '../shared';
import { FinalConfirmationModal } from './FinalConfimationModal';
import DataProductContext, {
    DataProduct,
    createOwnerUpdateList,
    formInputRules,
    groupByInstance,
    useEditedDataProduct,
    useFieldEditor,
    useOriginalDataProduct,
    validateDataProduct,
} from './ProductContext';
import './ProductRegistrationPage.less';
import { SaveProductAsDraft, saveProductDraft } from './SaveProductAsDraft';
import { ListLink } from '../components/DataForgeReportList';
import analytics, { EventType, EntityActionType } from '../../analytics';
import { useEditedDataAsset } from '../dataAssetRegistration/DataAssetContext';
import DataAssetTable from './DataAssetTable';
import { 
    DataAccessPoliciesTab,
    getDatasetUrns,
    useDatasetDcapDetails
} from '../../entity/shared/tabs/Dataset/DataAccessPolicies/DataAccessPoliciesTab';
import { isMeshCertificationInScope } from "@app/dataforge/shared";

const LazyOwnerPreview = React.lazy(() =>
    import('../components/OwnerPreview').then((module) => ({ default: module.OwnerPreview })),
);

const TableInput = styled.div`
    font-weight: bold;
`;

const stringToProductVisibility = (value: string | undefined) => {
    if (value === 'false' || value === ProductAccess.Private) {
        return 'Private';
    }
    if (value === 'true' || value === ProductAccess.Public) {
        return 'Public';
    }
    return '';
};

const stringToYesNo = (value: string | undefined) => {
    if (value === 'true') {
        return 'YES';
    }
    if (value === 'false') {
        return 'NO';
    }
    return '';
};

const checkASKIdValue = (value) => {
    if (value === null || value === undefined) {
        return value;
    }
    if (value === 'Not Assigned') {
        return '';
    }
    return JSON.parse(value).description;
};

export const SubmitProduct = async (
    values,
    user,
    setActiveTabKey,
    history,
    updateDataProduct,
    urn,
    clearChanges,
    originalProduct,
    refetch,
    origin,
    setSaving?,
    mutationUrn?,
) => {
    try {
        if (!user?.corpUser.urn) {
            message.error('You must be logged in!');
            return;
        }

        const updateUrn = urn;
        const terms = [] as TermAssociationUpdate[];
        const tags = [] as TagAssociationUpdate[];
        const inputProfileLinks = [] as InstitutionalMemoryMetadataUpdate[];
        const inputProfileReports = [] as BusinessIntelligenceReportsMetadataInput[];
        const isDataProductApprovalEnabled = (user && user?.platformPrivileges?.dataProductApprovalEnabled) || false;
        const dataAssetUrns = values?.dataAssets 
        ? values?.dataAssets?.map((dataAsset) => {
            return JSON.parse(dataAsset)?.urn;
        })
        : null;
        const defaultMetadataWriterAudit = {
            locked: true,
            writer: 'ui',
        };
        // add additional terms added
        values?.terms?.terms?.map((newTerm) => {
            terms.push({
                term: {
                    termUrn: newTerm?.term?.urn,
                },
            } as TermAssociationUpdate);
            return terms;
        });
        // add additional tags added
        values?.tags?.tags?.map((newTag) => {
            tags.push({
                tag: {
                    urn: newTag?.tag?.urn,
                    name: newTag?.tag?.name,
                },
            } as TagAssociationUpdate);
            return tags;
        });
        // add profile links
        values?.profileLinks?.map((profileLink) => {
            inputProfileLinks.push({
                url: profileLink?.url,
                description: profileLink?.description,
                author: profileLink?.actor?.urn,
                createdAt: profileLink?.created?.time,
            } as InstitutionalMemoryMetadataUpdate);
        });
        // add profile reports
        values?.profileReports?.map((profileReport) => {
            inputProfileReports.push({
                url: profileReport?.url,
                reportType: profileReport?.reportType,
                label: profileReport?.label,
            } as BusinessIntelligenceReportsMetadataInput);
        });
        if (values.subpackage) {
            terms.push({
                term: {
                    termUrn: JSON.parse(values.subpackage).urn,
                    metadataWriterAudit: defaultMetadataWriterAudit,
                },
            } as TermAssociationUpdate);
        }

        if (values.hcpPackage) {
            terms.push({
                term: {
                    termUrn: `urn:li:glossaryTerm:Package.${values.hcpPackage}`,
                    metadataWriterAudit: defaultMetadataWriterAudit,
                },
            } as TermAssociationUpdate);
        }

        if (values.isUAISCompatible === 'true') {
            tags.push({
                tag: {
                    urn: 'urn:li:tag:UAIS Compatible',
                    name: 'UAIS Compatible',
                },
            } as TagAssociationUpdate);
        } else if (values.isUAISCompatible === 'false') {
            tags.push({
                tag: {
                    urn: 'urn:li:tag:Not UAIS Compatible',
                    name: 'Not UAIS Compatible',
                },
            } as TagAssociationUpdate);
        }

        if (values.hasPHIData === 'true') {
            terms.push({
                term: {
                    termUrn: `urn:li:glossaryTerm:Classifications.ProtectedHealthInformation(PHI)`,
                    metadataWriterAudit: defaultMetadataWriterAudit,
                },
            } as TermAssociationUpdate);
        }

        if (values.hasPIIData === 'true') {
            terms.push({
                term: {
                    termUrn: `urn:li:glossaryTerm:Classifications.PersonallyIdentifiableInformation(PII)`,
                    metadataWriterAudit: defaultMetadataWriterAudit,
                },
            } as TermAssociationUpdate);
        }

        // lob []
        if (values.lob && values.lob.length > 0) {
            for (let i = 0; i < values.lob.length; i++) {
                terms.push({
                    term: {
                        termUrn: JSON.parse(values.lob[i]).urn,
                        metadataWriterAudit: defaultMetadataWriterAudit,
                    },
                } as TermAssociationUpdate);
            }
        }

        // population []
        if (values.population && values.population.length > 0) {
            for (let i = 0; i < values.population.length; i++) {
                terms.push({
                    term: {
                        termUrn: JSON.parse(values.population[i]).urn,
                        metadataWriterAudit: defaultMetadataWriterAudit,
                    },
                } as TermAssociationUpdate);
            }
        }

        // ApplicationID
        if (values.appID) {
            terms.push({
                term: {
                    termUrn: JSON.parse(values.appID).urn,
                    metadataWriterAudit: defaultMetadataWriterAudit,
                },
            } as TermAssociationUpdate);
        }

        // hasOffshore - urn:li:glossaryTerm:Classifications.offshore
        if (values.hasOffshore === 'true') {
            terms.push({
                term: {
                    termUrn: `urn:li:glossaryTerm:Classifications.OffshoreRestricted`,
                    metadataWriterAudit: defaultMetadataWriterAudit,
                },
            } as TermAssociationUpdate);
        }
        if (values.hasExternalAccess === 'true') {
            terms.push({
                term: {
                    termUrn: `urn:li:glossaryTerm:Classifications.ExternalRestrictions`,
                    metadataWriterAudit: defaultMetadataWriterAudit,
                },
            } as TermAssociationUpdate);
        }
        if (values.deIdentificationQ === 'true') {
            terms.push({
                term: {
                    termUrn: `urn:li:glossaryTerm:Classifications.DeidentificationRestrictions`,
                    metadataWriterAudit: defaultMetadataWriterAudit,
                },
            } as TermAssociationUpdate);
        }
        if (values.aggregationQ === 'true') {
            terms.push({
                term: {
                    termUrn: `urn:li:glossaryTerm:Classifications.AggregationRestrictions`,
                    metadataWriterAudit: defaultMetadataWriterAudit,
                },
            } as TermAssociationUpdate);
        }
        if (values.researchQ === 'true') {
            terms.push({
                term: {
                    termUrn: `urn:li:glossaryTerm:Classifications.ResearchRestrictions`,
                    metadataWriterAudit: defaultMetadataWriterAudit,
                },
            } as TermAssociationUpdate);
        }
        if (values.hasPCIData === 'true') {
            terms.push({
                term: {
                    termUrn: `urn:li:glossaryTerm:Classifications.PaymentCardIndustry(PCI)`,
                    metadataWriterAudit: defaultMetadataWriterAudit,
                },
            } as TermAssociationUpdate);
        }
        if (values.confidentialProprietaryQ === 'true') {
            terms.push({
                term: {
                    termUrn: `urn:li:glossaryTerm:Classifications.ConfidentialProprietary`,
                    metadataWriterAudit: defaultMetadataWriterAudit,
                },
            } as TermAssociationUpdate);
        } else {
            terms.push({
                term: {
                    termUrn: `urn:li:glossaryTerm:Classifications.PublicData`,
                    metadataWriterAudit: defaultMetadataWriterAudit,
                },
            } as TermAssociationUpdate);
        }


        if (values?.MovementServicesQ === 'true' && values?.MovementServicesTools && Array.isArray(values.MovementServicesTools)) {
            values.MovementServicesTools.forEach(tool => {
                terms.push({
                    term: {
                        termUrn: JSON.parse(tool).urn,
                        metadataWriterAudit: defaultMetadataWriterAudit,
                    },
                } as TermAssociationUpdate);
            });
        }

        if (values?.dataIngestionQ === 'true' && values?.dataIngestionTools && Array.isArray(values.dataIngestionTools)) {
            values.dataIngestionTools.forEach(tool => {
                terms.push({
                    term: {
                        termUrn: JSON.parse(tool).urn,
                        metadataWriterAudit: defaultMetadataWriterAudit,
                    },
                } as TermAssociationUpdate);
            });
        }

        if (values?.dataTransformationQ === 'true' && values?.dataTransformationTools && Array.isArray(values.dataTransformationTools)) {
            values.dataTransformationTools.forEach(tool => {
                terms.push({
                    term: {
                        termUrn: JSON.parse(tool).urn,
                        metadataWriterAudit: defaultMetadataWriterAudit,
                    },
                } as TermAssociationUpdate);
            });
        }

        if (values?.dataOrchestrationQ === 'true' && values?.dataOrchestrationTools && Array.isArray(values.dataOrchestrationTools)) {
            values.dataOrchestrationTools.forEach(tool => {
                terms.push({
                    term: {
                        termUrn: JSON.parse(tool).urn,
                        metadataWriterAudit: defaultMetadataWriterAudit,
                    },
                } as TermAssociationUpdate);
            });
        }

        if (values?.dataQualityQ === 'true' && values?.dataQualityTools && Array.isArray(values.dataQualityTools)) {
            values.dataQualityTools.forEach(tool => {
                terms.push({
                    term: {
                        termUrn: JSON.parse(tool).urn,
                        metadataWriterAudit: defaultMetadataWriterAudit,
                    },
                } as TermAssociationUpdate);
            });
        }

        if (values?.dataProtectionQ === 'true' && values?.dataProtectionTools && Array.isArray(values.dataProtectionTools)) {
            values.dataProtectionTools.forEach(tool => {
                terms.push({
                    term: {
                        termUrn: JSON.parse(tool).urn,
                        metadataWriterAudit: defaultMetadataWriterAudit,
                    },
                } as TermAssociationUpdate);
            });
        }

        if (values?.monitoringQ === 'true' && values?.monitoringTools && Array.isArray(values.monitoringTools)) {
            values.monitoringTools.forEach(tool => {
                terms.push({
                    term: {
                        termUrn: JSON.parse(tool).urn,
                        metadataWriterAudit: defaultMetadataWriterAudit,
                    },
                } as TermAssociationUpdate);
            });
        }

        if (values?.masterDataRestrictionQ === 'true' && values?.masterDataRestrictionTools && Array.isArray(values.masterDataRestrictionTools)) {
            values.masterDataRestrictionTools.forEach(tool => {
                terms.push({
                    term: {
                        termUrn: JSON.parse(tool).urn,
                        metadataWriterAudit: defaultMetadataWriterAudit,
                    },
                } as TermAssociationUpdate);
            });
        }

        if (values?.referenceDataCodesQ == 'true') {
            terms.push({
                term: {
                    termUrn: `urn:li:glossaryTerm:ReferenceDataNA`,
                    metadataWriterAudit: defaultMetadataWriterAudit,
                },
            } as TermAssociationUpdate);
        }

        if (values?.masterDataIdentifiersQ == 'true') {
            terms.push({
                term: {
                    termUrn: `urn:li:glossaryTerm:MasterDataNA`,
                    metadataWriterAudit: defaultMetadataWriterAudit,
                },
            } as TermAssociationUpdate);
        }
        
        const instanceGroup = groupByInstance(values?.datasets);

        let productStatusInput = ProductStatus.Published;
        if (isDataProductApprovalEnabled) {
            if (originalProduct?.productStatus === 'PUBLISHED') {
                productStatusInput = ProductStatus.Published;
            } else {
                productStatusInput = ProductStatus.PendingApproval;
            }
        }
        setSaving?.(true);
        try {
            await updateDataProduct({
                refetchQueries: ['dataProduct'],
                variables: {
                    urn: updateUrn,
                    input: {
                        ownership: {
                            owners: createOwnerUpdateList(values, user, ProductStatus.Published),
                        },
                        modalities: {
                            modalities: Object.keys(instanceGroup)?.map((instance) => {
                                return {
                                    datasets: instanceGroup[instance].map((ds) => JSON.parse(ds).urn || ''),
                                    platformInstance: {
                                        platform: JSON.parse(instanceGroup[instance][0])?.platform,
                                        instance: JSON.parse(instanceGroup[instance][0])?.platformInstanceUrn || '',
                                    },
                                    roleUrns:
                                        values?.modalities?.[
                                            JSON.parse(instanceGroup[instance][0])?.platformInstanceUrn
                                        ]?.map((role) => JSON.parse(role)?.urn) || [],
                                };
                            }),
                        },
                        attestations: {
                            enterpriseDataMovementServices: values.MovementServicesQ === 'true',
                            dataIngestionTools: values.dataIngestionQ === 'true',
                            dataTransformationTools: values.dataTransformationQ === 'true',
                            dataOrchestrationTools: values.dataOrchestrationQ === 'true',
                            dataQualityTools: values.dataQualityQ === 'true',
                            dataProtectionTools: values.dataProtectionQ === 'true',
                            telemetryTools: values.monitoringQ === 'true',
                            medallionArchitecture: values.medallionArchitectureQ === 'true',
                            icebergFormat: values.icebergFormatQ === 'true',
                            externalTables: values.cloudStorageQ === 'true',
                            upstreamDURs: values.businessOwnerQ === 'true',
                            securityScore: values.securityScoreQ === 'true',
                            subscriptionRequired: values.subscriptionRequiredQ === 'true',
                            masterDataRestriction: values.masterDataRestrictionQ === 'true',
                            fineGrainedAuth: values.platformSecurityQ === 'true',
                            enterpriseDataMovementServicesInfo: (values.MovementServicesQ === 'true' && Array.isArray(values.MovementServicesTools)) 
                                ? values.MovementServicesTools.map(tool => JSON.parse(tool).urn) 
                                : [],
                            dataIngestionToolsInfo: (values.dataIngestionQ === 'true' && Array.isArray(values.dataIngestionTools)) 
                                ? values.dataIngestionTools.map(tool => JSON.parse(tool).urn) 
                                : [],
                            dataTransformationToolsInfo: (values.dataTransformationQ === 'true' && Array.isArray(values.dataTransformationTools)) 
                                ? values.dataTransformationTools.map(tool => JSON.parse(tool).urn) 
                                : [],
                            dataOrchestrationToolsInfo: (values.dataOrchestrationQ === 'true' && Array.isArray(values.dataOrchestrationTools)) 
                                ? values.dataOrchestrationTools.map(tool => JSON.parse(tool).urn) 
                                : [],
                            dataQualityToolsInfo: (values.dataQualityQ === 'true' && Array.isArray(values.dataQualityTools)) 
                                ? values.dataQualityTools.map(tool => JSON.parse(tool).urn) 
                                : [],
                            dataProtectionToolsInfo: (values.dataProtectionQ === 'true' && Array.isArray(values.dataProtectionTools)) 
                                ? values.dataProtectionTools.map(tool => JSON.parse(tool).urn) 
                                : [],
                            telemetryToolsInfo: (values.monitoringQ === 'true' && Array.isArray(values.monitoringTools)) 
                                ? values.monitoringTools.map(tool => JSON.parse(tool).urn) 
                                : [],
                            upstreamDURsInfo: (values.businessOwnerQ === 'true' && values?.subscriptionID) 
                                ? values.subscriptionID.split(',').map(id => id.trim()).filter(id => id)
                                : [],
                            masterDataRestrictionInfo: (values.masterDataRestrictionQ === 'true' && Array.isArray(values.masterDataRestrictionTools)) 
                                ? values.masterDataRestrictionTools.map(tool => JSON.parse(tool).urn) 
                                : [],
                        },
                        propertiesUpdate: {
                            productName: values.name,
                            briefDescription: values.briefDescription || '',
                            description: values.description || '',
                            productStatus: productStatusInput,
                            productAccess:
                                values.productAccess === 'true' || values.productAccess === ProductAccess.Public
                                    ? ProductAccess.Public
                                    : ProductAccess.Private,
                            isDeidentificationRestrictionAttested:
                                values.isDeidentificationRestrictionAttested === true ? true : null,
                            isAggregationRestrictionAttested:
                                values.isAggregationRestrictionAttested === true ? true : null,
                            isResearchRestrictionAttested: values.isResearchRestrictionAttested === true ? true : null,
                            isOffshoreRestrictionAttested: values.isOffshoreRestrictionAttested === true ? true : null,
                            isExternalAccessAttested: values.isExternalAccessAttested === true ? true : null,
                            versionSummary: values?.versionSummary || '',
                            productVersion: values?.updatedVersion || '',
                        },
                        dataAssetUrns,
                        globalTags: {
                            tags,
                        },
                        glossaryTerms: {
                            terms,
                        },
                        domain: [...GetDomainUrns(values?.domainSubDomains)],
                        profileLinks: inputProfileLinks,
                        businessIntelligenceReports: inputProfileReports,
                        previousUrn:
                            values?.urn !== 'new' && values?.urn !== values?.latestDPUrn ? values?.latestDPUrn : '',
                        accessUpdateOnly: false,
                    },
                },
            });
        } catch (e: any) {
            message.destroy();
            message.error({ content: `Update Failed! ${e?.message || ''}`, duration: 3 });
            setSaving?.(false);
            return;
        }
        message.destroy();
        setSaving?.(false);

        if (mutationUrn && originalProduct?.profileLinks?.length !== values?.profileLinks?.length) {
            analytics.event({
                type: EventType.EntityActionEvent,
                entityType: EntityType.DataProduct,
                entityUrn: mutationUrn,
                actionType: EntityActionType.UpdateLinks,
            });
        }
        if (mutationUrn && originalProduct?.profileReports?.length !== values?.profileReports?.length) {
            analytics.event({
                type: EventType.EntityActionEvent,
                entityType: EntityType.DataProduct,
                entityUrn: mutationUrn,
                actionType: EntityActionType.UpdateLinks,
            });
        }

        if (origin === 'product-summary') {
            message.success({ content: 'Updated!', duration: 2 });
            refetch().then(() => clearChanges());
            window.location.reload();
            return;
        }
        if (urn === 'new') {
            message.success({ content: 'Updated!', duration: 2 });
            setActiveTabKey('aboutProduct');
            history.push('/data-forge/datasets/myProduct', { refresh: true });
        } else {
            message.success({ content: 'Updated!', duration: 2 });
            refetch()
                .then(() => clearChanges())
                .then(history.push('/data-forge/datasets/myProduct', { refresh: true, success: true }));
        }
    } catch (e: any) {
        setSaving?.(false);
        message.destroy();
        message.error({ content: `Update Failed! \n ${e.message || ''}`, duration: 2 });
    }
};

const displaySelectedTools = (toolsArray: string[] | undefined): JSX.Element => {
    if (!toolsArray || toolsArray.length === 0) {
        return <span>-</span>;
    }
    
    const toolNames = toolsArray.map(toolString => {
        try {
            const tool = JSON.parse(toolString);
            return tool.name || tool.urn.split(':').pop() || 'Unknown Tool';
        } catch {
            return 'Invalid Tool';
        }
    });
    
    return (
        <>
            {toolNames.map((name, index) => (
                <div key={index}>
                    {name}
                </div>
            ))}
        </>
    );
};

export const ReviewProduct = React.memo(
    ({
        setActiveTabKey,
        sectionToDisplay,
        setShowProductDescription,
        setShowProductVisibility,
        setShowProductName,
        setShowAssetAssociation,
        setShowPackageSubpackage,
        setShowDomainSubDomains,
        setShowIsUAISCompatible,
        setShowTechnicalOwner,
        setShowLob,
        setShowAppID,
        setShowPopulation,
        setShowDeidentificationRestrictions,
        setShowAggregationRestrictions,
        setShowResearchRestrictions,
        setShowOffshoreRestrictions,
        setShowExtenalAccessRestrictions,
        setShowAddedLinks,
        setShowPIIData,
        setShowPCIData,
        setShowPHIData,
        setShowConfidentialProprietaryQ,
        setShowTerms,
        setShowTags,
        setShowOverview,
        setShowJustification,
        setShowBuisnessUseCase,
        setShowArchitecture,
        setShowSourceSystemRecord,
        setShowAccessGuide,
        setShowDataFreshness,
        setShowSupportProcessFeedback,
        setShowUsefulLinks,
        setShowAdditionalDocumentation,
        setShowTagClassificationEditableTab,
        setShowDocumentationEditableTab,
        approvalTab,
        isPublished,
        isProductVersionEnabled,
        latestDPUrn,
        allowEdit,
        isReviewTable,
        datasetDcapDetails,
        dcapPolicyDetails,
        refetchGlossaryTerms,
    }: {
        setActiveTabKey?: any;
        sectionToDisplay?: any;
        setShowProductDescription?: any;
        setShowProductVisibility?: any;
        setShowAssetAssociation?: any;
        setShowPackageSubpackage?: any;
        setShowDomainSubDomains?: any;
        setShowIsUAISCompatible?: any;
        setShowTechnicalOwner?: any;
        setShowLob?: any;
        setShowAppID?: any;
        setShowPopulation?: any;
        setShowProductName?: any;
        setShowDeidentificationRestrictions?: any;
        setShowAggregationRestrictions?: any;
        setShowResearchRestrictions?: any;
        setShowOffshoreRestrictions?: any;
        setShowExtenalAccessRestrictions?: any;
        setShowAddedLinks?: any;
        setShowPIIData?: any;
        setShowPCIData?: any;
        setShowPHIData?: any;
        setShowConfidentialProprietaryQ?: any;
        setShowTerms?: any;
        setShowTags?: any;
        setShowOverview?: any;
        setShowJustification?: any;
        setShowBuisnessUseCase?: any;
        setShowArchitecture?: any;
        setShowSourceSystemRecord?: any;
        setShowAccessGuide?: any;
        setShowDataFreshness?: any;
        setShowSupportProcessFeedback?: any;
        setShowUsefulLinks?: any;
        setShowAdditionalDocumentation?: any;
        setShowTagClassificationEditableTab?: any;
        setShowDocumentationEditableTab?: any;
        approvalTab?: boolean;
        isPublished?: boolean;
        isProductVersionEnabled?: boolean;
        latestDPUrn?: any;
        allowEdit?: any;
        isReviewTable?: boolean;
        datasetDcapDetails?: any;
        dcapPolicyDetails?: any;
        refetchGlossaryTerms?: any;
    }) => {
        const [editVersionSummary, setEditVersionSummary] = useState(false);
        const { original, latestVersion, changes, urn, clearChanges, refetch, changeTab, setSaving } =
            useContext(DataProductContext);

        const [showMoreDocumentation, setShowMoreDocumentation] = useState(false);

        const user = useGetAuthenticatedUser();
        const enableDataProfile = user?.platformPrivileges?.enableDataProfile || false;

        const getTabCallBack = (record: any, text: string) => {
            if (record?.tabToEdit === 'aboutProduct-visibility') {
                setShowProductVisibility?.(true);
            } else if (record?.tabToEdit === 'aboutProduct-name') {
                setShowProductName?.(true);
            } else if (record?.tabToEdit === 'aboutProduct-description') {
                setShowProductDescription?.(true);
            } else if (record?.tabToEdit === 'packageOwner-dataAssetAssociation') {
                setShowAssetAssociation?.(true);
            } else if (record?.tabToEdit === 'packageOwner-package') {
                setShowPackageSubpackage?.(true);
            } else if (record?.tabToEdit === 'packageOwner-domainsAndSubdomains') {
                setShowDomainSubDomains?.(true);
            } else if (record?.tabToEdit === 'packageOwner-isUAISCompatible') {
                setShowIsUAISCompatible?.(true);
            } else if (record?.tabToEdit === 'packageOwner-lob') {
                setShowLob?.(true);
            } else if (record?.tabToEdit === 'packageOwner-technicalOwner') {
                setShowTechnicalOwner?.(true);
            } else if (record?.tabToEdit === 'packageOwner-aideID') {
                setShowAppID?.(true);
            } else if (record?.tabToEdit === 'packageOwner-population') {
                setShowPopulation?.(true);
            } else if (record?.tabToEdit === 'restrictions-deidentification') {
                setShowDeidentificationRestrictions?.(true);
            } else if (record?.tabToEdit === 'restrictions-aggregation') {
                setShowAggregationRestrictions?.(true);
            } else if (record?.tabToEdit === 'restrictions-research') {
                setShowResearchRestrictions?.(true);
            } else if (record?.tabToEdit === 'restrictions-offshore') {
                setShowOffshoreRestrictions?.(true);
            } else if (record?.tabToEdit === 'restrictions-externalAccess') {
                setShowExtenalAccessRestrictions?.(true);
            } else if (record?.tabToEdit === 'profileLinks-addedLinks') {
                setShowAddedLinks?.(true);
            } else if (record?.tabToEdit === 'protectedInformation-PII') {
                setShowPIIData?.(true);
            } else if (record?.tabToEdit === 'protectedInformation-PCI') {
                setShowPCIData?.(true);
            } else if (record?.tabToEdit === 'protectedInformation-PHI') {
                setShowPHIData?.(true);
            } else if (record?.tabToEdit === 'confidentialInformation-confidentialProprietaryQ') {
                setShowConfidentialProprietaryQ?.(true);
            } else if (record?.tabToEdit === 'glossary-terms') {
                setShowTerms?.(true);
            } else if (record?.tabToEdit === 'glossary-tags') {
                setShowTags?.(true);
            } else if (record?.tabToEdit === 'documentation') {
                if (text === 'documentation') {
                    setShowDocumentationEditableTab?.(true);
                } else if (text === 'Overview') {
                    setShowOverview?.(true);
                } else if (text === 'Business Value Proposition / Justification') {
                    setShowJustification?.(true);
                } else if (text === 'Current Business Use cases') {
                    setShowBuisnessUseCase?.(true);
                } else if (text === 'Architecture') {
                    setShowArchitecture?.(true);
                } else if (text === 'Source System of Record') {
                    setShowSourceSystemRecord?.(true);
                } else if (text === 'Access Guide') {
                    setShowAccessGuide?.(true);
                } else if (text === 'Data Freshness') {
                    setShowDataFreshness?.(true);
                } else if (text === 'Support Process / Feedback') {
                    setShowSupportProcessFeedback?.(true);
                } else if (text === 'Useful Links') {
                    setShowUsefulLinks?.(true);
                } else if (text === 'Additional Documentation') {
                    setShowAdditionalDocumentation?.(true);
                }
            } else if (record?.tabToEdit === 'versionSummary') {
                setEditVersionSummary(true);
            } else {
                setShowTagClassificationEditableTab?.(true);
            }
        };

        const isDiffVersion =
            original?.productStatus != latestVersion?.productStatus && // diff versions
            original?.productStatus === 'PENDING_APPROVAL';

        const columns = [
            {
                title: 'Input',
                dataIndex: 'input',
                key: 'input',
                width:
                    original?.productStatus === latestVersion?.productStatus && approvalTab // same VERSIONS
                        ? '45%'
                        : '20%',
                render: (children) => <TableInput>{children}</TableInput>,
            },
            {
                title: !approvalTab ? 'Current' : 'Value',
                dataIndex: 'current',
                key: 'current',
                width: '40%',
                render: (children) => <>{children}</>,
            },
            {
                ...((!approvalTab || (isDiffVersion && approvalTab)) &&
                    allowEdit && {
                        title: 'Changes (if any)',
                        dataIndex: 'changes',
                        key: 'changes',
                        width: '40%',
                        render: (children) => <>{children}</>,
                    }),
            },
            {
                ...(allowEdit && {
                    title: '',
                    dataIndex: 'edit',
                    key: 'edit',
                    width: '5%',
                    render: (_, record) =>
                        record?.input != 'Population' || !approvalTab || approvalTab && original?.productVersion.endsWith('.0') ? (
                            <Button
                                className="edit-button-style"
                                type="text"
                                icon={<EditOutlined style={{ color: REDESIGN_COLORS.BLUE, fontSize: '130%' }} />}
                                onClick={() =>
                                    !approvalTab ? changeTab(editTab(record?.input)) : getTabCallBack(record, '')
                                }
                            />
                        ) : (
                            <></>
                        ),
                }),
            },
        ];

        const dataMeshEnablementColumns = [
            {
                title: 'Data Mesh Enablement',
                dataIndex: 'input',
                key: 'input',
                width:
                    original?.productStatus === latestVersion?.productStatus && approvalTab // same VERSIONS
                        ? '45%'
                        : '30%',
                render: (children) => <TableInput>{children}</TableInput>,
            },
            {
                title: !approvalTab ? 'Current' : 'Value',
                dataIndex: 'current',
                key: 'current',
                width: '35%',
                render: (children) => <>{children}</>,
            },
            {
                ...((!approvalTab || (isDiffVersion && approvalTab)) &&
                    allowEdit && {
                        title: 'Changes (if any)',
                        dataIndex: 'changes',
                        key: 'changes',
                        width: '35%',
                        render: (children) => <>{children}</>,
                    }),
            },
            {
                ...(allowEdit && {
                    title: '',
                    dataIndex: 'edit',
                    key: 'edit',
                    width: '5%',
                    render: (_, record) =>
                        record?.input != 'Population' || !approvalTab || approvalTab && original?.productVersion.endsWith('.0') ? (
                            <Button
                                className="edit-button-style"
                                type="text"
                                icon={<EditOutlined style={{ color: REDESIGN_COLORS.BLUE, fontSize: '130%' }} />}
                                onClick={() =>
                                    !approvalTab ? changeTab(editTab(record?.input)) : getTabCallBack(record, '')
                                }
                            />
                        ) : (
                            <></>
                        ),
                }),
            },
        ];

        const meshCertificationColumns = [
            {
                title: 'Enterprise Data Standards & Mesh Certification',
                dataIndex: 'input',
                key: 'input',
                width:
                    original?.productStatus === latestVersion?.productStatus && approvalTab // same VERSIONS
                        ? '45%'
                        : '30%',
                render: (children) => <TableInput>{children}</TableInput>,
            },
            {
                title: !approvalTab ? 'Current' : 'Value',
                dataIndex: 'current',
                key: 'current',
                width: '35%',
                render: (children) => <>{children}</>,
            },
            {
                ...((!approvalTab || (isDiffVersion && approvalTab)) &&
                    allowEdit && {
                        title: 'Changes (if any)',
                        dataIndex: 'changes',
                        key: 'changes',
                        width: '35%',
                        render: (children) => <>{children}</>,
                    }),
            },
            {
                ...(allowEdit && {
                    title: '',
                    dataIndex: 'edit',
                    key: 'edit',
                    width: '5%',
                    render: (_, record) =>
                        record?.input != 'Population' || !approvalTab || approvalTab && original?.productVersion.endsWith('.0') ? (
                            <Button
                                className="edit-button-style"
                                type="text"
                                icon={<EditOutlined style={{ color: REDESIGN_COLORS.BLUE, fontSize: '130%' }} />}
                                onClick={() =>
                                    !approvalTab ? changeTab(editTab(record?.input)) : getTabCallBack(record, '')
                                }
                            />
                        ) : (
                            <></>
                        ),
                }),
            },
        ];

        const certificationGovernanceColumns = [
            {
                title: 'Governance, Compliance & Security',
                dataIndex: 'input',
                key: 'input',
                width:
                    original?.productStatus === latestVersion?.productStatus && approvalTab // same VERSIONS
                        ? '45%'
                        : '30%',
                render: (children) => <TableInput>{children}</TableInput>,
            },
            {
                title: !approvalTab ? 'Current' : 'Value',
                dataIndex: 'current',
                key: 'current',
                width: '35%',
                render: (children) => <>{children}</>,
            },
            {
                ...((!approvalTab || (isDiffVersion && approvalTab)) &&
                    allowEdit && {
                        title: 'Changes (if any)',
                        dataIndex: 'changes',
                        key: 'changes',
                        width: '35%',
                        render: (children) => <>{children}</>,
                    }),
            },
            {
                ...(allowEdit && {
                    title: '',
                    dataIndex: 'edit',
                    key: 'edit',
                    width: '5%',
                    render: (_, record) =>
                        record?.input != 'Population' || !approvalTab || approvalTab && original?.productVersion.endsWith('.0') ? (
                            <Button
                                className="edit-button-style"
                                type="text"
                                icon={<EditOutlined style={{ color: REDESIGN_COLORS.BLUE, fontSize: '130%' }} />}
                                onClick={() =>
                                    !approvalTab ? changeTab(editTab(record?.input)) : getTabCallBack(record, '')
                                }
                            />
                        ) : (
                            <></>
                        ),
                }),
            },
        ];

        const dataProfileColumns = [
            {
                title: 'Input',
                dataIndex: 'input',
                key: 'input',
                width:
                    original?.productStatus === latestVersion?.productStatus && approvalTab // same VERSIONS
                        ? '45%'
                        : '20%',
                render: (children) => <TableInput>{children}</TableInput>,
            },
            {
                title: !approvalTab ? 'Current' : 'Value',
                dataIndex: 'current',
                key: 'current',
                width: '40%',
                render: (children) => <>{children}</>,
            },
            {
                ...((!approvalTab || (isDiffVersion && approvalTab)) &&
                    allowEdit && {
                        title: 'Changes (if any)',
                        dataIndex: 'changes',
                        key: 'changes',
                        width: '40%',
                        render: (children) => <>{children}</>,
                    }),
            },
            {
                ...(allowEdit && {
                    title: '',
                    dataIndex: 'edit',
                    key: 'edit',
                    width: '5%',
                    render: (_, record) =>
                        record?.input != 'Population' ||
                        !approvalTab ||
                        (approvalTab && original?.productVersion.endsWith('.0')) ? (
                            <Button
                                className="edit-button-style"
                                type="text"
                                icon={<EditOutlined style={{ color: REDESIGN_COLORS.BLUE, fontSize: '130%' }} />}
                                onClick={() =>
                                    !approvalTab ? changeTab(editTab(record?.input)) : getTabCallBack(record, '')
                                }
                            />
                        ) : (
                            <></>
                        ),
                    onCell: (_, idx) => ({ rowSpan: idx % 10 === 0 ? 10 : 0 }),
                }),
            },
        ];

        const columns_version = [
            {
                title: 'Input',
                dataIndex: 'input',
                key: 'input',
                width: '20%',
                render: (children) => <TableInput>{children}</TableInput>,
            },
            {
                title: 'Value',
                dataIndex: 'current',
                key: 'current',
                width: '80%',
                render: (children) => <>{children}</>,
            },
            {
                ...(allowEdit && {
                    title: '',
                    dataIndex: 'edit',
                    key: 'edit',
                    width: '10%',
                    render: (_, record) => (
                        <Button
                            className="edit-button-style"
                            type="text"
                            icon={<EditOutlined style={{ color: REDESIGN_COLORS.BLUE, fontSize: '130%' }} />}
                            onClick={() =>
                                !approvalTab ? changeTab(editTab(record?.input)) : getTabCallBack(record, '')
                            }
                        />
                    ),
                }),
            },
        ];

        const EditorReview = ({ diffFlow = false }) => (
            <EditorReviewPage
                diffFlow={diffFlow}
                consolidatedValue={documentationSource[0]?.current}
                changes={documentationSource[0]?.changes}
                itemProps={dataProductItempProps}
                onClick={(text) =>
                    !approvalTab
                        ? setActiveTabKey('aboutProduct')
                        : getTabCallBack({ tabToEdit: 'documentation' }, text)
                }
                readOnly={!allowEdit}
            />
        );

        const isLatestVersionPublished = latestVersion?.productStatus === ProductStatus.Published;
        const latestVersionDatasets = latestVersion?.datasets?.map((dataset) => JSON.parse(dataset)?.urn);
        const originalDatasets = original?.datasets?.map((dataset) => JSON.parse(dataset)?.urn);
        const changesDatasets = changes?.datasets?.map((dataset) => JSON.parse(dataset)?.urn);
        const datasetsRemoved =
            latestVersionDatasets?.filter((dataset) =>
                changes?.hasOwnProperty('datasets')
                    ? !changesDatasets?.includes(dataset)
                    : !originalDatasets?.includes(dataset),
            ) || [];
        const datasetsAdded =
            (changes?.hasOwnProperty('datasets')
                ? changesDatasets?.filter((dataset) => !latestVersionDatasets?.includes(dataset))
                : originalDatasets?.filter((dataset) => !latestVersionDatasets?.includes(dataset))) || [];
        const datasetsAddedUpdates = datasetsAdded?.length > 0;
        const datasetsRemovedUpdate = datasetsRemoved?.length > 0;
        const packageUpdate = changes?.hasOwnProperty('hcpPackage')
            ? changes?.hcpPackage !== latestVersion?.hcpPackage
            : original?.hcpPackage !== latestVersion?.hcpPackage;

        const { data: latestDPUrnData } = useGetSearchResultsQuery({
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
                                    values: [latestVersion?.uniqueId || ''],
                                },
                                {
                                    field: 'latestVersion',
                                    values: ['false'],
                                },
                                {
                                    field: 'productStatus',
                                    values: [ProductStatus.PendingApproval],
                                },
                            ],
                        },
                    ],
                },
            },
            fetchPolicy: 'cache-first',
        });

        const existingProductVersionUrn = latestDPUrnData?.search?.searchResults?.[0]?.entity?.urn || '';

        // data usage catogeries
        const deIdentificationQUpdate = changes?.hasOwnProperty('deIdentificationQ')
            ? latestVersion?.deIdentificationQ !== changes?.deIdentificationQ
            : latestVersion?.deIdentificationQ !== original?.deIdentificationQ;
        const aggregationQUpdate = changes?.hasOwnProperty('aggregationQ')
            ? latestVersion?.aggregationQ !== changes?.aggregationQ
            : latestVersion?.aggregationQ !== original?.aggregationQ;
        const researchQUpdate = changes?.hasOwnProperty('researchQ')
            ? latestVersion?.researchQ !== changes?.researchQ
            : latestVersion?.researchQ !== original?.researchQ;
        const offshoreUpdate = changes?.hasOwnProperty('hasOffshore')
            ? latestVersion?.hasOffshore !== changes?.hasOffshore
            : latestVersion?.hasOffshore !== original?.hasOffshore;
        const externalAccessUpdate = changes?.hasOwnProperty('hasExternalAccess')
            ? latestVersion?.hasExternalAccess !== changes?.hasExternalAccess
            : latestVersion?.hasExternalAccess !== original?.hasExternalAccess;

        // Protected Information
        const PHIUpdate = changes?.hasOwnProperty('hasPHIData')
            ? latestVersion?.hasPHIData !== changes?.hasPHIData
            : latestVersion?.hasPHIData !== original?.hasPHIData;
        const PIIUpdate = changes?.hasOwnProperty('hasPIIData')
            ? latestVersion?.hasPIIData !== changes?.hasPIIData
            : latestVersion?.hasPIIData !== original?.hasPIIData;
        const PCIUpdate = changes?.hasOwnProperty('hasPCIData')
            ? latestVersion?.hasPCIData !== changes?.hasPCIData
            : latestVersion?.hasPCIData !== original?.hasPCIData;
        const confidentialProprietaryUpdate = changes?.hasOwnProperty('confidentialProprietaryQ')
            ? latestVersion?.confidentialProprietaryQ !== changes?.confidentialProprietaryQ
            : latestVersion?.confidentialProprietaryQ !== original?.confidentialProprietaryQ;

        // computing population update
        const parseUrns = (arr) => arr?.map((pop) => JSON.parse(pop)?.urn) || [];
        const [originalPopulation, latestPopulation, changesPopulation] = [
            original?.population,
            latestVersion?.population,
            changes?.population,
        ].map(parseUrns);

        const populationUpdate =
            JSON.stringify(latestPopulation) !==
            JSON.stringify(changes?.hasOwnProperty('population') ? changesPopulation : originalPopulation);

        const classificationUpdate =
            deIdentificationQUpdate ||
            aggregationQUpdate ||
            researchQUpdate ||
            offshoreUpdate ||
            externalAccessUpdate ||
            PHIUpdate ||
            PIIUpdate ||
            PCIUpdate ||
            confidentialProprietaryUpdate ||
            populationUpdate;

        const packageChanged = changes?.hasOwnProperty('hcpPackage')
            ? latestVersion?.hcpPackage !== changes?.hcpPackage
            : latestVersion?.hcpPackage !== original?.hcpPackage;

        const minorVersionUpgrade = isLatestVersionPublished ? datasetsAddedUpdates : false;
        const majorVersionUpgrade = isLatestVersionPublished ? datasetsAddedUpdates && classificationUpdate : false;

        const [updateDataProduct] =
            !latestDPUrn || urn === 'new' || urn === latestDPUrn
                ? useCreateHcpDataProductMutation()
                : useUpdateHcpDataProductMutation();
        const history = useHistory();
        const [form] = Form.useForm();
        const modifiedProduct = useEditedDataProduct();
        const currentVersion = latestVersion?.productVersion || 'v1.0';
        let updatedVersion = currentVersion;
        const [majorVersion, minorVersion] = currentVersion.slice(1).split('.').map(Number);
        if (majorVersionUpgrade) {
            updatedVersion = `v${majorVersion + 1}.0`;
        }
        if (minorVersionUpgrade && !majorVersionUpgrade) {
            updatedVersion = `v${majorVersion}.${minorVersion + 1}`;
        }
        const hasProductVersionChanged = latestVersion?.productVersion
            ? updatedVersion !== latestVersion?.productVersion
            : false;
        const productUpdatesDisplay =
            packageChanged || classificationUpdate || datasetsAddedUpdates || datasetsRemovedUpdate;

        const [isDatasetRemoved, setIsDatasetRemoved] = useState(true);
        const [versionSummary, setVersionSummary] = useState('');
        const [firstAttestation, setFirstAttestation] = useState('');
        const [secAttestation, setSecAttestation] = useState('');
        const firstAttestationText =
            'I attest that the Data Product will only contain, access, or process the data sets or elements described in this request and that are approved through the HCP registration process. I will not add any further data sets or elements to this Data Product without amending the Data Product registration. I further attest that I have accurately, to the best of my knowledge, described the data and its associated restrictions in the Data Product.';
        const secAttestationText =
            'I attest that I have communicated removals of datasets to subscribers in order to avoid interruption of critical business functions.';
        const [modalVisible, setModalVisible] = useState(false);
        const [ownerModalVisible, setOwnerModalVisible] = useState(false);
        const [showSaveDraftModal, setShowSaveDraftModal] = useState(false);
        const [showFinalConfirmationModal, setshowFinalConfirmationModal] = useState(false);
        const [finalModalVisible, setfinalModalVisible] = useState(false);
        const datasetOwnerError = modifiedProduct?.datasets?.filter((ds) => !!JSON.parse(ds)?.ownerError) || [];
        const modalTextApproval = 'for publication approval';
        const modalTextSubmit = 'Are you sure you want to submit this data product';
        const modalTextChanges = 'Are you sure you want to submit changes on this data product? ';
        const modalTextError = 'Some of selected datasets have missing owners.';
        const isDataProductApprovalEnabled = (user && user?.platformPrivileges?.dataProductApprovalEnabled) || false;
        const [productDiff, setProductDiff] = useState<Partial<DataProduct>>();
        const [documentationDiff, setDocumentationDiff] = useState<Partial<DataProduct>>();
        const [documentationSource, setDocumentationSource] = useState<any>([]);
        let modalText = '';
        if (isDataProductApprovalEnabled) {
            if (original?.productStatus !== 'PUBLISHED') {
                modalText = `${modalTextSubmit} ${modalTextApproval}? `;
            } else {
                modalText = modalTextChanges;
            }
        } else {
            modalText = `${modalTextSubmit}? `;
        }

        // Data sources for product diffs
        const [mainInformationDataSource, setMainInformationDataSource] = useState<any>([]);
        const [domainAndOwnersDataSource, setDomainAndOwnersDataSource] = useState<any>([]);
        const [dataRestrictionsDataSource, setDataRestrictionsDataSource] = useState<any>([]);
        const [protectedInformationDataSource, setProtectedInformationDataSource] = useState<any>([]);
        const [confidentialInformationDataSource, setConfidentialInformationDataSource] = useState<any>([]);
        const [dataProfileDataSource, setDataProfileDataSource] = useState<any>([]);
        const [glossaryTermsAndTagsDataSource, setGlossaryTermsAndTagsDataSource] = useState<any>([]);
        const [dataMeshEnablementDataSource, setDataMeshEnablementDataSource] = useState<any>([]);
        const [meshCertificationDataSource, setMeshCertificationDataSource] = useState<any>([]);
        const [certificationGovernanceDataSource, setCertificationGovernanceDataSource] = useState<any>([]);

        const originalProduct = useOriginalDataProduct();
        const { raw } = useContext(DataProductContext);
        const meshCertificationInScope = isMeshCertificationInScope(modifiedProduct?.datasets);

        const client = useApolloClient();
        const handleCancel = () => {
            message.error({ content: 'Data product not published!', duration: 2 });
            if (datasetOwnerError.length > 0) {
                setOwnerModalVisible(false);
            } else {
                setModalVisible(false);
            }
        };

        const handleExit = () => {
            history.push('/data-forge/datasets');
        };

        const handleError = (tab: string, errors: string[]) => {
            if (errors.length > 0) {
                changeTab(tab);
                const errorHtml = errors.join(`<br />`);
                message.error({ content: <span dangerouslySetInnerHTML={{ __html: errorHtml }} /> });
                setshowFinalConfirmationModal(false);
                setfinalModalVisible(false);
                setModalVisible(false);
                throw new Error('Validation Error');
            }
        };

        const onSubmit = async (values) => {
            // Validate all required fields are filled
            const errorsFlow1 = validateDataProduct(modifiedProduct, 1);
            handleError('aboutProduct', errorsFlow1);
            const errorsFlow2 = validateDataProduct(modifiedProduct, 2);
            handleError('dataAndUse', errorsFlow2);
            const errorsFlow3 = validateDataProduct(modifiedProduct, 3);
            handleError('PackageOwner', errorsFlow3);
            const errorsFlow4 = validateDataProduct(modifiedProduct, 4);
            handleError('TagClassification', errorsFlow4);
            if (meshCertificationInScope) {
                const errorsFlow5 = validateDataProduct(modifiedProduct, 5);
                handleError('CertificationScore', errorsFlow5);
            }

            if (datasetOwnerError?.length > 0) {
                setOwnerModalVisible(true);
            } else {
                setModalVisible(true);
            }

            SubmitProduct(
                {
                    ...values,
                    updatedVersion,
                    latestDPUrn,
                },
                user,
                setActiveTabKey,
                history,
                updateDataProduct,
                urn,
                clearChanges,
                originalProduct,
                refetch,
                approvalTab ? 'product-summary' : 'registration',
                setSaving,
                useMutationUrn,
            );

            setshowFinalConfirmationModal(false);
            setfinalModalVisible(false);
            setModalVisible(false);
            message.loading({ content: 'Updating...' });
        };

        const handleFirstAttestation = (value) => {
            setFirstAttestation(value?.target?.checked);
        };
        const handleSecAttestation = (value) => {
            setSecAttestation(value?.target?.checked);
        };

        // Rules for managing attestation message
        const attestRule = (attestCase) => {
            if (attestCase === 'first-attestation') {
                if (firstAttestation) {
                    return undefined;
                }
            }
            if (attestCase === 'sec-attestation') {
                if (secAttestation) {
                    return undefined;
                }
            }
            return formInputRules.attestation;
        };

        
        const editors = {
            versionSummary: useFieldEditor('versionSummary'),
            dataAssets: useFieldEditor('dataAssets'),
        }; 

        const handleVersionSummaryInput = (e) => {
            const inputText = e.target.value;
            setVersionSummary(inputText);
            editors.versionSummary.updateField(inputText);
        };

        const currentVersionSummary = urn === 'new' && !latestDPUrn ? versionSummary : editors.versionSummary?.current;

        const jsonStringCheck =
            isJsonString(documentationSource[0]?.current) || isJsonString(documentationSource[0]?.changes);

        // if the user had attested to the restriction questions, display a summary of those in the review page
        const RestrictionAttestation = (): JSX.Element => {
            const attestations: string[] = [];
            const restrictions: any = {
                isDeidentificationRestrictionAttested: 'De-identification of any of the data',
                isAggregationRestrictionAttested: 'Aggregation of any of the data',
                isResearchRestrictionAttested: 'Research on any of the data',
                isOffshoreRestrictionAttested:
                    'Offshore use, disclosure, storage, receipt, processing, transferring, handling or access to any of the data',
                isExternalAccessAttested: 'External access to any of the data',
            };
            if (modifiedProduct.isDeidentificationRestrictionAttested) {
                attestations.push(restrictions.isDeidentificationRestrictionAttested);
            }
            if (modifiedProduct.isAggregationRestrictionAttested) {
                attestations.push(restrictions.isAggregationRestrictionAttested);
            }
            if (modifiedProduct.isResearchRestrictionAttested) {
                attestations.push(restrictions.isResearchRestrictionAttested);
            }
            if (modifiedProduct.isOffshoreRestrictionAttested) {
                attestations.push(restrictions.isOffshoreRestrictionAttested);
            }
            if (modifiedProduct.isExternalAccessAttested) {
                attestations.push(restrictions.isExternalAccessAttested);
            }

            if (attestations.length > 0) {
                return (
                    <>
                        <p className="additional-attestation-text">
                            I attest there are no customer contracts prohibiting the following in this Data Product:
                        </p>
                        <ol className="attestation-list">
                            {attestations.map((attestation) => (
                                <li key={attestation}>{attestation}</li>
                            ))}
                        </ol>
                    </>
                );
            }

            return <></>;
        };

        // Higher Order Function for mapping the edit button with tab
        const editTabMapper = (mapping) => {
            return (index) => {
                for (const key in mapping) {
                    if (mapping[key].includes(index)) {
                        return key;
                    }
                }
                return 'aboutProduct';
            };
        };

        // Maps the name of the row and tab
        // For name follow dataSource
        const editTab = editTabMapper({
            aboutProduct: mainInformationDataSource.flatMap((name) => name?.input),
            PackageOwner: domainAndOwnersDataSource.flatMap((name) => name?.input),
            TagClassification: [
                ...dataRestrictionsDataSource.flatMap((name) => name?.input),
                ...protectedInformationDataSource.flatMap((name) => name?.input),
                ...confidentialInformationDataSource.flatMap((name) => name?.input),
                ...glossaryTermsAndTagsDataSource.flatMap((name) => name?.input),
                ...dataProfileDataSource.flatMap((name) => name?.input),
            ],
        });

        const documentation_columns = [
            {
                title: updatedVersion != 'v1.0' && allowEdit ? 'Current' : 'Value',
                dataIndex: 'current',
                key: 'current',
                width: '48%',
                render: (children) => (
                    <div style={{ maxWidth: '700px' }}>
                        <MDEditor.Markdown source={children} />
                    </div>
                ),
            },
        ];

        // Conditionally add the 'Changes (if any)' column
        documentation_columns.push({
            title: 'Changes (if any)',
            dataIndex: 'changes',
            key: 'changes',
            width: '48%',
            render: (children) => (
                <div style={{ maxWidth: '700px' }}>
                    <MDEditor.Markdown source={children} />
                </div>
            ),
        });

        if (allowEdit) {
            (documentation_columns as any).push({
                title: '',
                dataIndex: 'edit',
                key: 'edit',
                width: '4%',
                render: (_, record, index) => (
                    <Button
                        className="edit-button-style"
                        type="text"
                        icon={<EditOutlined style={{ color: REDESIGN_COLORS.BLUE, fontSize: '130%' }} />}
                        onClick={() => changeTab(editTab(index))}
                    />
                ),
            });
        }

        // Will compare oldState and newState and if any
        // difference is found will return newState
        function deepCompare(oldState, newState) {
            if (
                typeof oldState !== 'object' ||
                typeof newState !== 'object' ||
                oldState === null ||
                newState === null
            ) {
                if (oldState === newState) return '';
                if (!newState) return 'Not Assigned';
                return newState;
            }
            if (Array.isArray(oldState) && Array.isArray(newState)) {
                if (oldState.length !== newState.length) {
                    return newState;
                }
                for (let i = 0; i < oldState.length; i++) {
                    if (deepCompare(oldState[i], newState[i]) !== '') {
                        return newState;
                    }
                }
                return '';
            }
            const keysOfOldState = Object.keys(oldState);
            const keysOfNewState = Object.keys(newState);
            if (keysOfOldState.length !== keysOfNewState.length) {
                return newState;
            }
            for (const key of keysOfOldState) {
                if (!keysOfNewState.includes(key) || deepCompare(oldState[key], newState[key]) !== '') {
                    return newState;
                }
            }
            return '';
        }

        const generateDiffOnField = <K extends keyof DataProduct>(field: K) => {
            const diff = deepCompare(
                latestVersion?.[field],
                changes?.hasOwnProperty(field) ? changes?.[field] : original?.[field],
            );
            setProductDiff((oldDiff) => {
                return {
                    ...oldDiff,
                    [field]: diff || '',
                };
            });
        };
        const generateDocumentationDiff = <K extends keyof DataProduct>(field: K) => {
            const diff = deepCompare(latestVersion?.[field], changes?.[field] ? changes?.[field] : original?.[field]);
            setDocumentationDiff((oldDiff) => {
                return {
                    ...oldDiff,
                    [field]: diff || '',
                };
            });
        };

        const generateDiffOnFields = <K extends keyof DataProduct>(fields: K[]) => {
            fields.forEach((field) => {
                if (field === 'description') {
                    generateDocumentationDiff(field);
                }
                generateDiffOnField(field);
            });
        };

        const compareDiff = () => {
            generateDiffOnFields([
                'productAccess',
                'name',
                'briefDescription',
                'deIdentificationQ',
                'aggregationQ',
                'researchQ',
                'hasOffshore',
                'hasExternalAccess',
                'hcpPackage',
                'subpackage',
                'isUAISCompatible',
                'domainSubDomains',
                'technicalOwner',
                'technicalSteward',
                'businessSteward',
                'lob',
                'appID',
                'population',
                'hasPIIData',
                'hasPHIData',
                'hasPCIData',
                'confidentialProprietaryQ',
                'terms',
                'tags',
                'description',
                'profileLinks',
                'profileReports',
                'MovementServicesQ',
                'MovementServicesTools',
                'dataIngestionQ',
                'dataIngestionTools',
                'dataTransformationQ',
                'dataTransformationTools',
                'dataOrchestrationQ',
                'dataOrchestrationTools',
                'dataQualityQ',
                'dataQualityTools',
                'dataProtectionQ',
                'dataProtectionTools',
                'monitoringQ',
                'monitoringTools',
                'businessOwnerQ',
                'subscriptionID',
                'medallionArchitectureQ',
                'icebergFormatQ',
                'cloudStorageQ',
                'securityScoreQ',
                'subscriptionRequiredQ',
                'masterDataRestrictionQ',
                'masterDataRestrictionTools',
                'platformSecurityQ',
            ]);
        };

        useEffect(() => {
            compareDiff();
        }, [changes]);

        useEffect(() => {
            const showOriginal = approvalTab && original?.productStatus != "PENDING_APPROVAL"
            setMainInformationDataSource([
                {
                    input: 'Product visibility',
                    current: stringToProductVisibility(showOriginal ? original?.productAccess : latestVersion?.productAccess),
                    changes: stringToProductVisibility(productDiff?.productAccess),
                    tabToEdit: approvalTab ? 'aboutProduct-visibility' : 'aboutProduct',
                },
                {
                    input: 'Product name',
                    current: showOriginal ? original?.name : latestVersion?.name,
                    changes: productDiff?.name,
                    tabToEdit: approvalTab ? 'aboutProduct-name' : 'aboutProduct',
                },
                {
                    input: 'Brief description',
                    current: showOriginal ? original?.briefDescription : latestVersion?.briefDescription,
                    changes: productDiff?.briefDescription,
                    tabToEdit: approvalTab ? 'aboutProduct-description' : 'aboutProduct',
                },
            ]);
            setDataProfileDataSource([
                {
                    input: 'Report type',
                    current: (
                        <div>
                            {showOriginal &&
                                original?.profileReports &&
                                original?.profileReports?.map((link) => (
                                    <>
                                        {link?.reportType === BusinessIntelligenceReportType.Mosaic
                                            ? 'Mosaic'
                                            : 'Custom'}
                                    </>
                                ))}
                            {!showOriginal &&
                                latestVersion?.profileReports &&
                                latestVersion?.profileReports?.map((link) => (
                                    <>
                                        {link?.reportType === BusinessIntelligenceReportType.Mosaic
                                            ? 'Mosaic'
                                            : 'Custom'}
                                    </>
                                ))}
                        </div>
                    ),
                    changes: (
                        <div>
                            {showOriginal &&
                                original?.profileReports &&
                                original?.profileReports?.map((link) => (
                                    <>
                                        {link?.reportType === BusinessIntelligenceReportType.Mosaic
                                            ? 'Mosaic'
                                            : 'Custom'}
                                    </>
                                ))}
                            {!showOriginal &&
                                productDiff?.profileReports &&
                                productDiff?.profileReports?.map((link) => (
                                    <>
                                        {link?.reportType === BusinessIntelligenceReportType.Mosaic
                                            ? 'Mosaic'
                                            : 'Custom'}
                                    </>
                                ))}
                        </div>
                    ),
                    tabToEdit: approvalTab && 'profileLinks-addedLinks',
                },
                {
                    input: 'Report URL',
                    current: (
                        <div
                            style={{
                                color: '#0066F5',
                                maxWidth: '280px',
                                overflowWrap: 'break-word',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                            }}
                        >
                            {showOriginal &&
                                original?.profileReports &&
                                original?.profileReports?.map((link) => (
                                    <ListLink href={link.url} target="_blank" rel="noreferrer">
                                        <Tooltip title={link.url} placement="topLeft">
                                            {link.url}
                                        </Tooltip>
                                    </ListLink>
                                ))}
                            {!showOriginal &&
                                latestVersion?.profileReports &&
                                latestVersion?.profileReports?.map((link) => (
                                    <ListLink href={link.url} target="_blank" rel="noreferrer">
                                        <Tooltip title={link.url} placement="topLeft">
                                            {link.url}
                                        </Tooltip>
                                    </ListLink>
                                ))}
                        </div>
                    ),
                    changes: (
                        <div
                            style={{
                                color: '#0066F5',
                                maxWidth: '280px',
                                overflowWrap: 'break-word',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                            }}
                        >
                            {showOriginal &&
                                original?.profileReports &&
                                original?.profileReports?.map((link) => (
                                    <ListLink href={link.url} target="_blank" rel="noreferrer">
                                        <Tooltip title={link.url} placement="topLeft">
                                            {link.url}
                                        </Tooltip>
                                    </ListLink>
                                ))}
                            {!showOriginal &&
                                productDiff?.profileReports &&
                                productDiff?.profileReports?.map((link) => (
                                    <ListLink href={link.url} target="_blank" rel="noreferrer">
                                        <Tooltip title={link.url} placement="topLeft">
                                            {link.url}
                                        </Tooltip>
                                    </ListLink>
                                ))}
                        </div>
                    ),
                    tabToEdit: approvalTab && 'profileLinks-addedLinks',
                },
                {
                    input: 'Report label',
                    current: (
                        <div>
                            {showOriginal &&
                                original?.profileReports &&
                                original?.profileReports?.map((link) => <>{link?.label || '-'}</>)}
                            {!showOriginal &&
                                latestVersion?.profileReports &&
                                latestVersion?.profileReports?.map((link) => <>{link?.label || '-'}</>)}
                        </div>
                    ),
                    changes: (
                        <div>
                            {showOriginal &&
                                original?.profileReports &&
                                original?.profileReports?.map((link) => <>{link?.label || '-'}</>)}
                            {!showOriginal &&
                                productDiff?.profileReports &&
                                productDiff?.profileReports?.map((link) => <>{link?.label || '-'}</>)}
                        </div>
                    ),
                    tabToEdit: approvalTab && 'profileLinks-addedLinks',
                },
            ]);
            setDomainAndOwnersDataSource([
                {
                    input: 'Package',
                    current: showOriginal ? original?.hcpPackage : latestVersion?.hcpPackage,
                    changes: productDiff?.hcpPackage,
                    tabToEdit: approvalTab ? 'packageOwner-package' : 'packageOwner',
                },
                {
                    input: 'Subpackage',
                    current: (
                        <>
                            {showOriginal ? original?.subpackage &&
                                GetSubpackageNameFromTermForFilter(JSON.parse(original?.subpackage).name) :
                                latestVersion?.subpackage && GetSubpackageNameFromTermForFilter(JSON.parse(latestVersion?.subpackage).name)}
                        </>
                    ),
                    changes: (
                        <>
                            {productDiff?.subpackage &&
                                (productDiff?.subpackage === 'Not Assigned'
                                    ? 'Not Assigned'
                                    : GetSubpackageNameFromTermForFilter(JSON.parse(productDiff?.subpackage).name))}
                        </>
                    ),
                    tabToEdit: approvalTab ? 'packageOwner-package' : 'packageOwner',
                },
                {
                    input: 'Domains & Subdomains',
                    current: (
                        <>{showOriginal ? original?.domainSubDomains && GetDomainSubDomains(original?.domainSubDomains):
                            latestVersion?.domainSubDomains && GetDomainSubDomains(latestVersion?.domainSubDomains)}</>
                    ),
                    changes: <>{productDiff?.domainSubDomains && GetDomainSubDomains(productDiff?.domainSubDomains)}</>,
                    tabToEdit: approvalTab ? 'packageOwner-domainsAndSubdomains' : 'packageOwner',
                },
                {
                    input: 'UAIS Compatible',
                    current: stringToYesNo(showOriginal ? original?.isUAISCompatible : latestVersion?.isUAISCompatible),
                    changes: stringToYesNo(productDiff?.isUAISCompatible),
                    tabToEdit: approvalTab ? 'packageOwner-isUAISCompatible' : 'packageOwner',
                },
                {
                    input: 'Business owner',
                    current: (
                        <>
                            {showOriginal ?
                                original?.businessSteward?.map((eachOwner) => (
                                    <OwnerPreview
                                        owner={{
                                            associatedUrn: urn,
                                            owner: JSON.parse(eachOwner || ''),
                                            type: OwnershipType.BusinessOwner,
                                        }}
                                    />
                                ))
                                : 
                                latestVersion?.businessSteward?.map((eachOwner) => (
                                    <OwnerPreview
                                        owner={{
                                            associatedUrn: urn,
                                            owner: JSON.parse(eachOwner || ''),
                                            type: OwnershipType.BusinessOwner,
                                        }}
                                    />
                                ))
                            }
                        </>
                    ),
                    changes: (
                        <>
                            {Array.isArray(productDiff?.businessSteward) &&
                                productDiff?.businessSteward?.map((eachOwner) => (
                                    <OwnerPreview
                                        owner={{
                                            associatedUrn: urn,
                                            owner: JSON.parse(eachOwner || ''),
                                            type: OwnershipType.BusinessOwner,
                                        }}
                                    />
                                ))}
                        </>
                    ),
                    tabToEdit: approvalTab ? 'packageOwner-technicalOwner' : 'packageOwner',
                },
                {
                    input: 'Technical owner',
                    current: (
                        <>
                            {showOriginal ? 
                            original?.technicalOwner?.map((eachOwner) => (
                                <OwnerPreview
                                    owner={{
                                        associatedUrn: urn,
                                        owner: JSON.parse(eachOwner || ''),
                                        type: OwnershipType.TechnicalOwner,
                                    }}
                                />
                            ))
                            :latestVersion?.technicalOwner?.map((eachOwner) => (
                                <OwnerPreview
                                    owner={{
                                        associatedUrn: urn,
                                        owner: JSON.parse(eachOwner || ''),
                                        type: OwnershipType.TechnicalOwner,
                                    }}
                                />
                            ))}
                        </>
                    ),
                    changes: (
                        <>
                            {Array.isArray(productDiff?.technicalOwner) &&
                                productDiff?.technicalOwner?.map((eachOwner) => (
                                    <OwnerPreview
                                        owner={{
                                            associatedUrn: urn,
                                            owner: JSON.parse(eachOwner || ''),
                                            type: OwnershipType.TechnicalOwner,
                                        }}
                                    />
                                ))}
                        </>
                    ),
                    tabToEdit: approvalTab ? 'packageOwner-technicalOwner' : 'packageOwner',
                },
                {
                    input: 'Technical steward',
                    current: (
                        <>
                            {showOriginal ? 
                                original?.technicalSteward?.map((eachOwner) => (
                                    <OwnerPreview
                                        owner={{
                                            associatedUrn: urn,
                                            owner: JSON.parse(eachOwner || ''),
                                            type: OwnershipType.DataSteward,
                                        }}
                                    />
                                ))
                                :latestVersion?.technicalSteward?.map((eachOwner) => (
                                    <OwnerPreview
                                        owner={{
                                            associatedUrn: urn,
                                            owner: JSON.parse(eachOwner || ''),
                                            type: OwnershipType.DataSteward,
                                        }}
                                    />
                                ))
                            }
                        </>
                    ),
                    changes: (
                        <>
                            {Array.isArray(productDiff?.technicalSteward) &&
                                productDiff?.technicalSteward?.map((eachOwner) => (
                                    <OwnerPreview
                                        owner={{
                                            associatedUrn: urn,
                                            owner: JSON.parse(eachOwner || ''),
                                            type: OwnershipType.DataSteward,
                                        }}
                                    />
                                ))}
                        </>
                    ),
                    tabToEdit: approvalTab ? 'packageOwner-technicalOwner' : 'packageOwner',
                },
                {
                    input: 'Line of business',
                    current: (
                        <>
                            {showOriginal ? original?.lob
                                ?.map((lob) => {
                                    return JSON.parse(lob).name;
                                })
                                .join(', ')
                            :latestVersion?.lob
                                ?.map((lob) => {
                                    return JSON.parse(lob).name;
                                })
                                .join(', ')
                            }
                        </>
                    ),
                    changes: (
                        <>
                            {Array.isArray(productDiff?.lob) &&
                                productDiff?.lob
                                    ?.map((lob) => {
                                        return JSON.parse(lob).name;
                                    })
                                    .join(', ')}
                        </>
                    ),
                    tabToEdit: approvalTab ? 'packageOwner-lob' : 'packageOwner',
                },
                {
                    input: 'Application ID',
                    current: <>{checkASKIdValue(showOriginal ? original?.appID : latestVersion?.appID)}</>,
                    changes: (
                        <>
                            {productDiff?.appID &&
                                (productDiff?.appID === 'Not Assigned'
                                    ? 'Not Assigned'
                                    : checkASKIdValue(productDiff?.appID))}
                        </>
                    ),
                    tabToEdit: approvalTab ? 'packageOwner-aideID' : 'packageOwner',
                },
                {
                    input: 'Population',
                    current: (
                        <>
                            {showOriginal ? original?.population
                                ?.map((pop) => {
                                    return JSON.parse(pop).name;
                                })
                                .join(', ') 
                            :latestVersion?.population
                                ?.map((pop) => {
                                    return JSON.parse(pop).name;
                                })
                                .join(', ')
                            } 
                        </>
                    ),
                    changes: (
                        <>
                            {Array.isArray(productDiff?.population) &&
                                productDiff?.population
                                    ?.map((pop) => {
                                        return JSON.parse(pop).name;
                                    })
                                    .join(', ')}
                        </>
                    ),
                    tabToEdit: approvalTab ? 'packageOwner-population' : 'packageOwner',
                },
            ]);
            setDataRestrictionsDataSource([
                {
                    input: 'Deidentification restrictions',
                    current: stringToYesNo(showOriginal ? original?.deIdentificationQ : latestVersion?.deIdentificationQ),
                    changes: stringToYesNo(productDiff?.deIdentificationQ),
                    tabToEdit: approvalTab && 'restrictions-deidentification',
                },
                {
                    input: 'Aggregation restrictions',
                    current: stringToYesNo(showOriginal ? original?.aggregationQ : latestVersion?.aggregationQ),
                    changes: stringToYesNo(productDiff?.aggregationQ),
                    tabToEdit: approvalTab && 'restrictions-aggregation',
                },
                {
                    input: 'Research restrictions',
                    current: stringToYesNo(showOriginal ? original?.researchQ : latestVersion?.researchQ),
                    changes: stringToYesNo(productDiff?.researchQ),
                    tabToEdit: approvalTab && 'restrictions-research',
                },
                {
                    input: 'Offshore restrictions',
                    current: stringToYesNo(showOriginal ? original?.hasOffshore : latestVersion?.hasOffshore),
                    changes: stringToYesNo(productDiff?.hasOffshore),
                    tabToEdit: approvalTab && 'restrictions-offshore',
                },
                {
                    input: 'External access allowed',
                    current: stringToYesNo(showOriginal ? original?.hasExternalAccess :latestVersion?.hasExternalAccess),
                    changes: stringToYesNo(productDiff?.hasExternalAccess),
                    tabToEdit: approvalTab && 'restrictions-externalAccess',
                },
            ]);
            setProtectedInformationDataSource([
                {
                    input: 'PII Information',
                    current: stringToYesNo(showOriginal ? original?.hasPIIData : latestVersion?.hasPIIData),
                    changes: stringToYesNo(productDiff?.hasPIIData),
                    tabToEdit: approvalTab && 'protectedInformation-PII',
                },
                {
                    input: 'PHI Information',
                    current: stringToYesNo(showOriginal ? original?.hasPHIData : latestVersion?.hasPHIData),
                    changes: stringToYesNo(productDiff?.hasPHIData),
                    tabToEdit: approvalTab && 'protectedInformation-PHI',
                },
                {
                    input: 'PCI Information',
                    current: stringToYesNo(showOriginal ? original?.hasPCIData : latestVersion?.hasPCIData),
                    changes: stringToYesNo(productDiff?.hasPCIData),
                    tabToEdit: approvalTab && 'protectedInformation-PCI',
                },
            ]);
            setConfidentialInformationDataSource([
                {
                    input: 'Confidential or proprietary business information',
                    current: stringToYesNo(showOriginal ? original?.confidentialProprietaryQ : latestVersion?.confidentialProprietaryQ),
                    changes: stringToYesNo(productDiff?.confidentialProprietaryQ),
                    tabToEdit: approvalTab && 'confidentialInformation-confidentialProprietaryQ',
                },
            ]);
            setGlossaryTermsAndTagsDataSource([
                {
                    input: 'Glossary Terms',
                    current: (
                        <>
                            {showOriginal ?
                                original?.terms?.terms && (
                                    <TagTermGroup
                                        uneditableGlossaryTerms={original?.terms}
                                        canAddTerm={false}
                                        canAddTag={false}
                                        canRemove={false}
                                        entityUrn={urn}
                                        entityType={EntityType.DataProduct}
                                        refetch={refetch}
                                    />
                                ):
                                latestVersion?.terms?.terms && (
                                    <TagTermGroup
                                        uneditableGlossaryTerms={latestVersion?.terms}
                                        canAddTerm={false}
                                        canAddTag={false}
                                        canRemove={false}
                                        entityUrn={urn}
                                        entityType={EntityType.DataProduct}
                                        refetch={refetch}
                                    />
                                )
                            }
                        </>
                    ),
                    changes: (
                        <>
                            {productDiff?.terms?.terms && Array.isArray(productDiff?.terms?.terms) && (
                                <TagTermGroup
                                    uneditableGlossaryTerms={productDiff?.terms}
                                    canAddTerm={false}
                                    canAddTag={false}
                                    canRemove={false}
                                    entityUrn={urn}
                                    entityType={EntityType.DataProduct}
                                    refetch={refetch}
                                />
                            )}
                        </>
                    ),
                    tabToEdit: approvalTab && 'glossary-terms',
                },
                {
                    input: 'Tags',
                    current: (
                        <>
                            {showOriginal ? 
                                original?.tags?.tags && (
                                    <TagTermGroup
                                        uneditableTags={original?.tags}
                                        canAddTerm={false}
                                        canAddTag={false}
                                        canRemove={false}
                                        entityUrn={urn}
                                        entityType={EntityType.DataProduct}
                                        refetch={refetch}
                                    />
                                ):latestVersion?.tags?.tags && (
                                    <TagTermGroup
                                        uneditableTags={latestVersion?.tags}
                                        canAddTerm={false}
                                        canAddTag={false}
                                        canRemove={false}
                                        entityUrn={urn}
                                        entityType={EntityType.DataProduct}
                                        refetch={refetch}
                                    />
                                )
                            }
                        </>
                    ),
                    changes: (
                        <>
                            {productDiff?.tags?.tags && Array.isArray(productDiff?.tags?.tags) && (
                                <TagTermGroup
                                    uneditableTags={productDiff?.tags}
                                    canAddTerm={false}
                                    canAddTag={false}
                                    canRemove={false}
                                    entityUrn={urn}
                                    entityType={EntityType.DataProduct}
                                    refetch={refetch}
                                />
                            )}
                        </>
                    ),
                    tabToEdit: approvalTab && 'glossary-tags',
                },
            ]);
            setDataMeshEnablementDataSource([
                {
                    input: 'Enterprise Data Movement Services for data ingestion?',
                    current: (
                        <>
                            {(showOriginal ? original?.MovementServicesQ : latestVersion?.MovementServicesQ) === 'true' ? (
                                <>{displaySelectedTools(showOriginal ? original?.MovementServicesTools : latestVersion?.MovementServicesTools)}</>
                            ) : (
                                stringToYesNo(showOriginal ? original?.MovementServicesQ : latestVersion?.MovementServicesQ)
                            )}
                        </>
                    ),
                    changes: (
                        <>
                            {productDiff?.MovementServicesQ === 'true' ? (
                                <>{displaySelectedTools(productDiff?.MovementServicesTools)}</>
                            ) : (
                                stringToYesNo(productDiff?.MovementServicesQ)
                            )}
                        </>
                    ),
                    tabToEdit: approvalTab && 'MovementServicesRestrictions-approvals',
                },
                {
                    input: 'Data Ingestion & Integration',
                    current: (
                        <>
                            {(showOriginal ? original?.dataIngestionQ : latestVersion?.dataIngestionQ) === 'true' ? (
                                <>{displaySelectedTools(showOriginal ? original?.dataIngestionTools : latestVersion?.dataIngestionTools)}</>
                            ) : (
                                stringToYesNo(showOriginal ? original?.dataIngestionQ : latestVersion?.dataIngestionQ)
                            )}
                        </>
                    ),
                    changes: (
                        <>
                            {productDiff?.dataIngestionQ === 'true' ? (
                                <>{displaySelectedTools(productDiff?.dataIngestionTools)}</>
                            ) : (
                                stringToYesNo(productDiff?.dataIngestionQ)
                            )}
                        </>
                    ),
                    tabToEdit: approvalTab && 'dataIngestionRestrictions-approvals',
                },
                {
                    input: 'Data Transformation',
                    current: (
                        <>
                            {(showOriginal ? original?.dataTransformationQ : latestVersion?.dataTransformationQ) === 'true' ? (
                                <>{displaySelectedTools(showOriginal ? original?.dataTransformationTools : latestVersion?.dataTransformationTools)}</>
                            ) : (
                                stringToYesNo(showOriginal ? original?.dataTransformationQ : latestVersion?.dataTransformationQ)
                            )}
                        </>
                    ),
                    changes: (
                        <>
                            {productDiff?.dataTransformationQ === 'true' ? (
                                <>{displaySelectedTools(productDiff?.dataTransformationTools)}</>
                            ) : (
                                stringToYesNo(productDiff?.dataTransformationQ)
                            )}
                        </>
                    ),
                    tabToEdit: approvalTab && 'dataTransformationRestrictions-approvals',
                },
                {
                    input: 'Data Orchestration',
                    current: (
                        <>
                            {(showOriginal ? original?.dataOrchestrationQ : latestVersion?.dataOrchestrationQ) === 'true' ? (
                                <>{displaySelectedTools(showOriginal ? original?.dataOrchestrationTools : latestVersion?.dataOrchestrationTools)}</>
                            ) : (
                                stringToYesNo(showOriginal ? original?.dataOrchestrationQ : latestVersion?.dataOrchestrationQ)
                            )}
                        </>
                    ),
                    changes: (
                        <>
                            {productDiff?.dataOrchestrationQ === 'true' ? (
                                <>{displaySelectedTools(productDiff?.dataOrchestrationTools)}</>
                            ) : (
                                stringToYesNo(productDiff?.dataOrchestrationQ)
                            )}
                        </>
                    ),
                    tabToEdit: approvalTab && 'dataOrchestrationRestrictions-approvals',
                },
                {
                    input: 'Data Quality & Profiling',
                    current: (
                        <>
                            {(showOriginal ? original?.dataQualityQ : latestVersion?.dataQualityQ) === 'true' ? (
                                <>{displaySelectedTools(showOriginal ? original?.dataQualityTools : latestVersion?.dataQualityTools)}</>
                            ) : (
                                stringToYesNo(showOriginal ? original?.dataQualityQ : latestVersion?.dataQualityQ)
                            )}
                        </>
                    ),
                    changes: (
                        <>
                            {productDiff?.dataQualityQ === 'true' ? (
                                <>{displaySelectedTools(productDiff?.dataQualityTools)}</>
                            ) : (
                                stringToYesNo(productDiff?.dataQualityQ)
                            )}
                        </>
                    ),
                    tabToEdit: approvalTab && 'dataQualityRestrictions-approvals',
                },
                {
                    input: 'Data Protection',
                    current: (
                        <>
                            {(showOriginal ? original?.dataProtectionQ : latestVersion?.dataProtectionQ) === 'true' ? (
                                <>{displaySelectedTools(showOriginal ? original?.dataProtectionTools : latestVersion?.dataProtectionTools)}</>
                            ) : (
                                stringToYesNo(showOriginal ? original?.dataProtectionQ : latestVersion?.dataProtectionQ)
                            )}
                        </>
                    ),
                    changes: (
                        <>
                            {productDiff?.dataProtectionQ === 'true' ? (
                                <>{displaySelectedTools(productDiff?.dataProtectionTools)}</>
                            ) : (
                                stringToYesNo(productDiff?.dataProtectionQ)
                            )}
                        </>
                    ),
                    tabToEdit: approvalTab && 'dataProtectionRestrictions-approvals',
                },
                {
                    input: 'Monitoring & Observability',
                    current: (
                        <>
                            {(showOriginal ? original?.monitoringQ : latestVersion?.monitoringQ) === 'true' ? (
                                <>{displaySelectedTools(showOriginal ? original?.monitoringTools : latestVersion?.monitoringTools)}</>
                            ) : (
                                stringToYesNo(showOriginal ? original?.monitoringQ : latestVersion?.monitoringQ)
                            )}
                        </>
                    ),
                    changes: (
                        <>
                            {productDiff?.monitoringQ === 'true' ? (
                                <>{displaySelectedTools(productDiff?.monitoringTools)}</>
                            ) : (
                                stringToYesNo(productDiff?.monitoringQ)
                            )}
                        </>
                    ),
                    tabToEdit: approvalTab && 'monitoringRestrictions-approvals',
                },
            ]);
            setMeshCertificationDataSource([
                {
                    input: 'Medallion architecture and zero-copy intent',
                    current: stringToYesNo(showOriginal ? original?.medallionArchitectureQ : latestVersion?.medallionArchitectureQ),
                    changes: stringToYesNo(productDiff?.medallionArchitectureQ),
                    tabToEdit: approvalTab && 'medallionArchitecture-approvals',
                },
                {
                    input: 'Datasets using the Iceberg open table format?',
                    current: stringToYesNo(showOriginal ? original?.icebergFormatQ : latestVersion?.icebergFormatQ),
                    changes: stringToYesNo(productDiff?.icebergFormatQ),
                    tabToEdit: approvalTab && 'icebergFormat-approvals',
                },
                {
                    input: 'Datasets stored in cloud-based external storage?',
                    current: stringToYesNo(showOriginal ? original?.cloudStorageQ : latestVersion?.cloudStorageQ),
                    changes: stringToYesNo(productDiff?.cloudStorageQ),
                    tabToEdit: approvalTab && 'cloudStorage-approvals',
                },
            ]);
            setCertificationGovernanceDataSource([
                {
                    input: 'Are you business owner or you have DUR or subscription in place?',
                    current: (
                        <>
                            {(showOriginal ? original?.businessOwnerQ : latestVersion?.businessOwnerQ) === 'true' ? (
                                <>{showOriginal ? original?.subscriptionID : latestVersion?.subscriptionID}</>
                            ) : (
                                stringToYesNo(showOriginal ? original?.businessOwnerQ : latestVersion?.businessOwnerQ)
                            )}
                        </>
                    ),
                    changes: (
                        <>
                            {productDiff?.businessOwnerQ === 'true' ? (
                                <>{productDiff?.subscriptionID}</>
                            ) : (
                                stringToYesNo(productDiff?.businessOwnerQ)
                            )}
                        </>
                    ),
                    tabToEdit: approvalTab && 'businessOwner-approvals',
                },
                {
                    input: 'Security Score enabled?',
                    current: stringToYesNo(showOriginal ? original?.securityScoreQ : latestVersion?.securityScoreQ),
                    changes: stringToYesNo(productDiff?.securityScoreQ),
                    tabToEdit: approvalTab && 'securityScore-approvals',
                },
                {
                    input: 'Required data access group and subscription?',
                    current: stringToYesNo(showOriginal ? original?.subscriptionRequiredQ : latestVersion?.subscriptionRequiredQ),
                    changes: stringToYesNo(productDiff?.subscriptionRequiredQ),
                    tabToEdit: approvalTab && 'subscriptionRequired-approvals',
                },
                {
                    input: 'Global Governance Restrictions?',
                    current: (
                        <>
                            {(showOriginal ? original?.masterDataRestrictionQ : latestVersion?.masterDataRestrictionQ) === 'true' ? (
                                <>{displaySelectedTools(showOriginal ? original?.masterDataRestrictionTools : latestVersion?.masterDataRestrictionTools)}</>
                            ) : (
                                stringToYesNo(showOriginal ? original?.masterDataRestrictionQ : latestVersion?.masterDataRestrictionQ)
                            )}
                        </>
                    ),
                    changes: (
                        <>
                            {productDiff?.masterDataRestrictionQ === 'true' ? (
                                <>{displaySelectedTools(productDiff?.masterDataRestrictionTools)}</>
                            ) : (
                                stringToYesNo(productDiff?.masterDataRestrictionQ)
                            )}
                        </>
                    ),
                    tabToEdit: approvalTab && 'masterDataRestriction-approvals',
                },
                {
                    input: 'Is access controlled through platform-level security?',
                    current: stringToYesNo(showOriginal ? original?.platformSecurityQ : latestVersion?.platformSecurityQ),
                    changes: stringToYesNo(productDiff?.platformSecurityQ),
                    tabToEdit: approvalTab && 'platformSecurity-approvals',
                },
            ]);

            setDocumentationSource([
                {
                    current: showOriginal ? original?.description : latestVersion?.description,
                    changes: documentationDiff?.description,
                    tabToEdit: 'documentation',
                },
            ]);
        }, [changes, productDiff, documentationDiff, latestVersion]);

        const generateDatasetsUnion = (currentDatasets: string[]): string[] => {
            const datasetsUnion: string[] = [];
            const existingDatasets = changes?.datasets || original?.datasets || [];
            const mergedDatasets = currentDatasets.concat(existingDatasets);
            const allDatasets = mergedDatasets?.map((dataset) => JSON.parse(dataset)?.urn);
            const uniqueDatasetUrns = Array.from(new Set(allDatasets));
            uniqueDatasetUrns.forEach((urn) => {
                if ((changes?.datasets ? changesDatasets : originalDatasets)?.includes(urn)) {
                    const datasetDetails = existingDatasets?.find((dataset) => JSON.parse(dataset)?.urn === urn);
                    if (datasetDetails) {
                        datasetsUnion.push(datasetDetails);
                    }
                } else {
                    const datasetDetails = latestVersion?.datasets?.find((dataset) => JSON.parse(dataset)?.urn === urn);
                    if (datasetDetails) {
                        datasetsUnion.push(datasetDetails);
                    }
                }
            });
            return datasetsUnion;
        };

        const getVersionSummaryEditor = () => {
            return (
                <div style={{ marginBottom: '30px' }}>
                    <h1 className="heading">Version Summary</h1>
                    <Divider className="form-divider-large" />
                    <Form.Item
                        name="versionSummary"
                        label={<CustomFormElementTitle title={`${updatedVersion} Version Summary`} isRequired />}
                        rules={formInputRules.versionSummary}
                    >
                        <Input.TextArea
                            size="large"
                            maxLength={400}
                            onChange={handleVersionSummaryInput}
                            className="brief-description"
                            showCount
                        />
                    </Form.Item>
                </div>
            );
        };
        const useOriginal =  original?.productStatus != "PENDING_APPROVAL";

        const showIfChangesColumn = (allowEdit && updatedVersion != 'v1.0' && hasProductVersionChanged) || !approvalTab;

        // Get datasets array for Product Summary Page
        const originalDatasetsArray = original?.datasets ?? [];
        const originalDatasetUrnsArray = getDatasetUrns(originalDatasetsArray);
        const { loading: originalDatasetLoading, error: originaDatasetError, datasetDcapDetails: originalDatasetDcapDetails, policyDetails: originalPolicyDetails } = useDatasetDcapDetails(originalDatasetUrnsArray);

        // Get datasets array for Product Review Page
        // const changesDatasetsArray = changes?.datasets ?? original?.datasets ?? [];
        // const changesDatasetUrnsArray = getDatasetUrns(changesDatasetsArray);
        // const { loading: changesDatasetLoading, error: changesDatasetError, datasetDcapDetails: changesDatasetDcapDetails, policyDetails: changesPolicyDetails } = useDatasetDcapDetails(changesDatasetUrnsArray);

        if (approvalTab) {
            switch (sectionToDisplay) {
                case 'versionSummary':
                    return (
                        <div className="AdditionalFields" style={{ width: '65%' }}>
                            <Row>
                                <h1 style={{ fontSize: '20px', fontWeight: 600 }}>Version Summary</h1>
                                <Divider className="form-divider-large" />
                                <StyledTable
                                    className="new-review-table"
                                    style={{ width: '100%', paddingRight: '30px' }}
                                    columns={columns_version}
                                    dataSource={[
                                        {
                                            input: `${useOriginal ? original?.productVersion : updatedVersion} summary`,
                                            current: original?.productStatus != "PENDING_APPROVAL" ? original?.versionSummary : versionSummary || currentVersionSummary,
                                            tabToEdit: approvalTab && 'versionSummary',
                                        },
                                    ]}
                                    pagination={false}
                                />
                            </Row>
                            <Modal
                                width={850}
                                footer={null}
                                open={editVersionSummary}
                                onCancel={() => setEditVersionSummary(false)}
                            >
                                <Form
                                    form={form}
                                    layout="vertical"
                                    fields={[
                                        {
                                            name: 'versionSummary',
                                            value: versionSummary || currentVersionSummary,
                                        },
                                    ]}
                                    onFieldsChange={(fields) => {
                                        fields.forEach(({ name, value }) => {
                                            editors[name as string]?.updateField(value);
                                        });
                                    }}
                                >
                                    {getVersionSummaryEditor()}
                                </Form>
                                <div className="button-class" style={{ gap: '10px' }}>
                                    <NewStyledButton
                                        isPrimary={false}
                                        baseColor="#0066F5"
                                        onClick={() => (
                                            setVersionSummary(editors.versionSummary.original || ''),
                                            setEditVersionSummary(false),
                                            editors.versionSummary.resetField()
                                        )}
                                        id="register-product-submission-modal-cancel"
                                    >
                                        Cancel
                                    </NewStyledButton>
                                    <NewStyledButton
                                        isPrimary
                                        baseColor="#0066F5"
                                        onClick={() => {
                                            onSubmit({ ...original, ...changes });
                                        }}
                                        id="register-product-submission-modal-confirm"
                                    >
                                        Submit
                                    </NewStyledButton>
                                </div>
                            </Modal>
                        </div>
                    );
                case 'aboutProduct':
                    return (
                        <div className="AdditionalFields" style={{ width: '65%' }}>
                            <Row>
                                <h1 className="approval-heading">Main Information</h1>
                                <Divider className="form-divider-large" />
                                <MeshCertificationScore dataProduct={raw}/>
                                <StyledTable
                                    className="new-review-table"
                                    style={{ width: '100%', paddingRight: '30px' }}
                                    columns={columns}
                                    dataSource={mainInformationDataSource}
                                    pagination={false}
                                />
                            </Row>
                        </div>
                    );
                case 'roleSelection':
                    return (
                        <div className="AdditionalFields" style={{ width: '65%' }}>
                            <Row>
                                <Divider className="form-divider-large" />
                                <ViewRoleSelection
                                    isReviewTable={isReviewTable}
                                    currentModalities={changes?.modalities || []}
                                    originalModalities={original?.modalities || {}}
                                />
                            </Row>
                        </div>
                    );
                case 'domainAndOwners':
                    return (
                        <div className="AdditionalFields" style={{ width: '65%' }}>
                            <Row>
                                <h1 className="approval-heading">Domains & Owners</h1>
                                <Divider className="form-divider-large" />
                                <DataAssetTable
                                    reviewPage = {true}
                                    tableRecords={editors.dataAssets.current || []}
                                    showDeleteButton={false}
                                    showEditBtn={allowEdit}
                                    onEdit={() => (getTabCallBack({ tabToEdit: 'packageOwner-dataAssetAssociation' },''))}
                                />
                                <Divider className="form-divider-large" />
                                <StyledTable
                                    className="new-review-table"
                                    style={{ width: '100%', paddingRight: '30px' }}
                                    columns={columns}
                                    dataSource={domainAndOwnersDataSource}
                                    pagination={false}
                                />
                            </Row>
                        </div>
                    );
                case 'documentation':
                    return (
                        <div className="AdditionalFields">
                            <Row>
                                <h1 className="approval-heading">Documentation</h1>
                                <Divider className="form-divider-large" />
                                <div className="summary-table" style={{ width: '98%' }}>
                                    {documentationSource &&
                                        (jsonStringCheck ? (
                                            <div>
                                                <Row className="grey-header">
                                                    <Col span={showIfChangesColumn ? 4 : 11}>Section</Col>
                                                    <Col span={9}>{showIfChangesColumn ? 'Current' : 'Value'}</Col>
                                                    <Col span={9}>{showIfChangesColumn ? 'Changes (if any)' : ''}</Col>
                                                </Row>
                                                <Row
                                                    className="input-review-row"
                                                    style={
                                                        !showMoreDocumentation
                                                            ? { height: '500px', overflow: 'hidden' }
                                                            : {}
                                                    }
                                                >
                                                    <EditorReview diffFlow={showIfChangesColumn ? true : false} />
                                                </Row>
                                                <Row className="white-footer">
                                                    <NewStyledButton
                                                        isPrimary={false}
                                                        baseColor="#0066F5"
                                                        onClick={() => setShowMoreDocumentation(!showMoreDocumentation)}
                                                    >
                                                        {!showMoreDocumentation ? <DownOutlined /> : <UpOutlined />}
                                                        {!showMoreDocumentation ? 'Show All' : 'Show Less'}
                                                    </NewStyledButton>
                                                </Row>
                                            </div>
                                        ) : (
                                            <StyledTable
                                                style={{ width: '100%' }}
                                                columns={documentation_columns}
                                                dataSource={documentationSource}
                                                pagination={false}
                                            />
                                        ))}
                                </div>
                            </Row>
                        </div>
                    );
                case 'dataRestrictions':
                    return (
                        <div className="AdditionalFields" style={{ width: '65%' }}>
                            <Row>
                                <h1 className="approval-heading">Data Restrictions</h1>
                                <Divider className="form-divider-large" />
                                <StyledTable
                                    className="new-review-table"
                                    style={{ width: '100%', paddingRight: '30px' }}
                                    columns={columns}
                                    dataSource={dataRestrictionsDataSource}
                                    pagination={false}
                                />
                            </Row>
                        </div>
                    );
                case 'protectedInformation':
                    return (
                        <div className="AdditionalFields" style={{ width: '65%' }}>
                            <Row>
                                <h1 className="approval-heading">Protected Information</h1>
                                <Divider className="form-divider-large" />
                                <StyledTable
                                    className="new-review-table"
                                    style={{ width: '100%', paddingRight: '30px' }}
                                    columns={columns}
                                    dataSource={protectedInformationDataSource}
                                    pagination={false}
                                />
                            </Row>
                        </div>
                    );
                case 'confidentialInformation':
                    return (
                        <div className="AdditionalFields" style={{ width: '65%' }}>
                            <Row>
                                <h1 className="approval-heading">Confidential Information</h1>
                                <Divider className="form-divider-large" />
                                <StyledTable
                                    className="new-review-table"
                                    style={{ width: '100%', paddingRight: '30px' }}
                                    columns={columns}
                                    dataSource={confidentialInformationDataSource}
                                    pagination={false}
                                />
                            </Row>
                        </div>
                    );
                case 'dataProfile':
                    return enableDataProfile ? (
                        <div className="AdditionalFields" style={{ width: '65%' }}>
                            <Row>
                                <h1 className="approval-heading">Data Profile</h1>
                                <Divider className="form-divider-large" />
                                <StyledTable
                                    className="new-review-table"
                                    style={{ width: '100%', paddingRight: '30px' }}
                                    columns={dataProfileColumns}
                                    dataSource={dataProfileDataSource}
                                    pagination={false}
                                />
                            </Row>
                        </div>
                    ) : (
                        <></>
                    );
                case 'glossaryTermsAndTags':
                    return (
                        <div className="AdditionalFields" style={{ width: '65%' }}>
                            <Row>
                                <h1 className="approval-heading">Glossary Terms & Tags</h1>
                                <Divider className="form-divider-large" />
                                <StyledTable
                                    className="new-review-table"
                                    style={{ width: '100%', paddingRight: '30px' }}
                                    columns={columns}
                                    dataSource={glossaryTermsAndTagsDataSource}
                                    pagination={false}
                                />
                            </Row>
                        </div>
                    );
                case 'dataAccessPolicies':
                    return originalDatasetDcapDetails.length > 0 ? (
                        <div className="AdditionalFields" style={{ width: '100%' }}>
                            <Row>
                                <h1 className="approval-heading">Data Access Policies</h1>
                                <Divider className="form-divider-large" />
                                <div className="new-review-table" style={{ width: '98%' }}>
                                    <DataAccessPoliciesTab
                                        datasetObjects={originalDatasetDcapDetails}
                                        policyDetails={originalPolicyDetails}
                                    />
                                </div>
                            </Row>
                        </div>
                    ): '';
                default:
                    return null;
            }
        }

        return (
            <Suspense fallback={<Spin />}>
                <div className="AdditionalFields">
                    <Form
                        form={form}
                        layout="vertical"
                        fields={[
                            {
                                name: 'versionSummary',
                                value: currentVersionSummary,
                            },
                        ]}
                        onFieldsChange={(fields) => {
                            fields.forEach(({ name, value }) => {
                                editors[name as string]?.updateField(value);
                            });
                        }}
                    >
                        <div>
                            {updatedVersion != 'v1.0' && isProductVersionEnabled && getVersionSummaryEditor()}
                            <Row>
                                <div style={{ width: '65%' }}>
                                    <h1 className="heading">Review: Main Information</h1>
                                    <Divider className="form-divider-large" />
                                    <StyledTable
                                        className="new-review-table"
                                        style={{ width: '100%', paddingRight: '30px' }}
                                        columns={columns}
                                        dataSource={mainInformationDataSource}
                                        pagination={false}
                                    />
                                </div>
                                <>
                                    <h1 className="heading" style={{ marginTop: '30px' }}>
                                        Review: Documentation
                                    </h1>
                                    <Divider className="form-divider-large" />
                                    <div className="summary-table" style={{ width: '98%' }}>
                                        {documentationSource &&
                                            (jsonStringCheck ? (
                                                <div>
                                                    <Row className="grey-header">
                                                        <Col span={showIfChangesColumn ? 4 : 7}>Section</Col>
                                                        <Col span={9}>{showIfChangesColumn ? 'Current' : 'Value'}</Col>
                                                        <Col span={9}>
                                                            {showIfChangesColumn ? 'Changes (if any)' : ''}
                                                        </Col>
                                                    </Row>
                                                    <Row className="input-review-row">
                                                        <EditorReview diffFlow={showIfChangesColumn ? true : false} />
                                                    </Row>
                                                </div>
                                            ) : (
                                                <StyledTable
                                                    style={{ width: '100%' }}
                                                    columns={documentation_columns}
                                                    dataSource={documentationSource}
                                                    pagination={false}
                                                />
                                            ))}
                                    </div>
                                </>
                                <>
                                    <h1 className="heading" style={{ marginTop: '30px' }}>
                                        Review: Datasets
                                    </h1>
                                    <Divider className="form-divider-large" />
                                    <ViewDatasetSelection
                                        hideSelect
                                        reviewPage
                                        onEdit={() => changeTab('dataAndUse')}
                                        showDeleteButton={false}
                                        hideBulkActionsFlag={true}
                                        datasetDcapDetails={datasetDcapDetails}
                                        refetchGlossaryTerms={refetchGlossaryTerms}
                                    />
                                </>
                                <>
                                    <Divider className="form-divider-large" />
                                    <ViewRoleSelection
                                        isReviewTable={isReviewTable}
                                        currentModalities={changes?.modalities || []}
                                        originalModalities={original?.modalities || {}}
                                    />
                                </>
                                {datasetDcapDetails.length > 0 && (<>
                                    <h1 className="heading" style={{ marginTop: '30px' }}>
                                        Review: Data Access Policies
                                    </h1>
                                    <div className="new-review-table" style={{ width: '98%' }}>
                                        <DataAccessPoliciesTab
                                            datasetObjects={datasetDcapDetails}
                                            policyDetails={dcapPolicyDetails}
                                        />
                                    </div>
                                </>)}
                                <div style={{ width: '65%' }}>
                                    <h1 className="heading" style={{ marginTop: '30px' }}>
                                        Review: Domains & Owners
                                    </h1>
                                    <Divider className="form-divider-large" />
                                    <DataAssetTable
                                        reviewPage = {true}
                                        tableRecords={editors.dataAssets.current || []}
                                        showDeleteButton={false}
                                        showEditBtn={true}
                                        onEdit={() => changeTab('PackageOwner')}
                                    />
                                    <StyledTable
                                        className="new-review-table"
                                        style={{ width: '100%', paddingRight: '30px' }}
                                        columns={columns}
                                        dataSource={domainAndOwnersDataSource}
                                        pagination={false}
                                    />
                                </div>
                                <div style={{ width: '65%' }}>
                                    <h1 className="heading" style={{ marginTop: '30px' }}>
                                        Review: Data Restrictions
                                    </h1>
                                    <Divider className="form-divider-large" />
                                    <StyledTable
                                        className="new-review-table"
                                        style={{ width: '100%', paddingRight: '30px' }}
                                        columns={columns}
                                        dataSource={dataRestrictionsDataSource}
                                        pagination={false}
                                    />
                                </div>
                                <div style={{ width: '65%' }}>
                                    <h1 className="heading" style={{ marginTop: '30px' }}>
                                        Review: Protected Information
                                    </h1>
                                    <Divider className="form-divider-large" />
                                    <StyledTable
                                        className="new-review-table"
                                        style={{ width: '100%', paddingRight: '30px' }}
                                        columns={columns}
                                        dataSource={protectedInformationDataSource}
                                        pagination={false}
                                    />
                                </div>
                                <div style={{ width: '65%' }}>
                                    <h1 className="heading" style={{ marginTop: '30px' }}>
                                        Review: Confidential Information
                                    </h1>
                                    <Divider className="form-divider-large" />

                                    <StyledTable
                                        className="new-review-table"
                                        style={{ width: '100%', paddingRight: '30px' }}
                                        columns={columns}
                                        dataSource={confidentialInformationDataSource}
                                        pagination={false}
                                    />
                                </div>
                                {enableDataProfile && (
                                    <div style={{ width: '65%' }}>
                                        <h1 className="heading" style={{ marginTop: '30px' }}>
                                            Review: Data Profile
                                        </h1>
                                        <Divider className="form-divider-large" />

                                        <StyledTable
                                            className="new-review-table"
                                            style={{ width: '100%', paddingRight: '30px' }}
                                            columns={columns}
                                            dataSource={dataProfileDataSource}
                                            pagination={false}
                                        />
                                    </div>
                                )}
                                <div style={{ width: '65%' }}>
                                    <h1 className="heading" style={{ marginTop: '30px' }}>
                                        Review: Glossary Terms & Tags
                                    </h1>
                                    <Divider className="form-divider-large" />

                                    <StyledTable
                                        className="new-review-table"
                                        style={{ width: '100%', paddingRight: '30px' }}
                                        columns={columns}
                                        dataSource={glossaryTermsAndTagsDataSource}
                                        pagination={false}
                                    />
                                </div>
                                <div style={{ width: '65%' }}>
                                    <h1 className="heading" style={{ marginTop: '30px' }}>
                                        Review: Certification Score
                                    </h1>
                                    <Divider className="form-divider-large" />

                                    <MeshCertificationScore dataProduct={raw}/>

                                    {meshCertificationInScope && (
                                        <>
                                            <StyledTable
                                                className="new-review-table"
                                                style={{ width: '100%', paddingRight: '30px' }}
                                                columns={dataMeshEnablementColumns}
                                                dataSource={dataMeshEnablementDataSource}
                                                pagination={false}
                                            /><br />

                                            <StyledTable
                                                className="new-review-table"
                                                style={{ width: '100%', paddingRight: '30px' }}
                                                columns={meshCertificationColumns}
                                                dataSource={meshCertificationDataSource}
                                                pagination={false}
                                            /><br />

                                            <StyledTable
                                                className="new-review-table"
                                                style={{ width: '100%', paddingRight: '30px' }}
                                                columns={certificationGovernanceColumns}
                                                dataSource={certificationGovernanceDataSource}
                                                pagination={false}
                                            />
                                        </>
                                    )}
                                </div>
                                <>
                                    <h1 className="heading" style={{ marginTop: '30px' }}>
                                        Data owner attestation
                                    </h1>
                                    <Divider className="form-divider-large" />
                                    <Row
                                        style={{
                                            boxShadow: '0px 1px 3px 0px rgba(0, 0, 0, 0.25)',
                                            borderBottom: '1px solid #D9D9D9',
                                            width: '100%',
                                            marginRight: '30px',
                                            padding: '16px 16px 0px 16px',
                                        }}
                                    >
                                        <Form.Item name="first-attestation" rules={attestRule('first-attestation')}>
                                            <Checkbox
                                                onChange={(value) => handleFirstAttestation(value)}
                                                disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}
                                            >
                                                <p className="register-product-attest">{firstAttestationText}</p>
                                                <RestrictionAttestation />
                                            </Checkbox>
                                        </Form.Item>
                                        {isDatasetRemoved && (
                                            <Form.Item name="sec-attestation" rules={attestRule('sec-attestation')}>
                                                <Checkbox
                                                    onChange={(value) => handleSecAttestation(value)}
                                                    disabled={!allowEdit || (isPublished && !isProductVersionEnabled)}
                                                >
                                                    <p className="register-product-attest">{secAttestationText}</p>
                                                </Checkbox>
                                            </Form.Item>
                                        )}
                                    </Row>
                                </>
                            </Row>
                        </div>
                        <div
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                marginTop: '50px',
                                paddingRight: '30px',
                                marginBottom: '100px',
                            }}
                        >
                            <Col>
                                <NewStyledButton
                                    isPrimary={false}
                                    baseColor="#0066F5"
                                    onClick={() => changeTab('CertificationScore')}
                                    id="register-product-review-back"
                                >
                                    Back
                                </NewStyledButton>
                            </Col>
                            <Col>
                                <NewStyledButton
                                    isPrimary
                                    baseColor="#0066F5"
                                    htmlType="submit"
                                    hidden={!allowEdit}
                                    disabled={!modifiedProduct.description || !modifiedProduct.name}
                                    onClick={() => {
                                        if (existingProductVersionUrn && existingProductVersionUrn !== urn) {
                                            message.error({
                                                content: 'Product with this version already exists',
                                                duration: 2,
                                            });
                                        } else if (
                                            firstAttestation &&
                                            (isProductVersionEnabled && hasProductVersionChanged
                                                ? (currentVersionSummary || '')?.length > 0
                                                : true) &&
                                            (isDatasetRemoved ? secAttestation : 1)
                                        ) {
                                            if (datasetOwnerError.length > 0) {
                                                setOwnerModalVisible(true);
                                                setModalVisible(false);
                                            } else if (isLatestVersionPublished && productUpdatesDisplay) {
                                                setshowFinalConfirmationModal(true);
                                                setfinalModalVisible(true);
                                                setModalVisible(false);
                                            } else {
                                                setOwnerModalVisible(false);
                                                setModalVisible(true);
                                            }
                                        }
                                    }}
                                    id="register-product-review-submit"
                                >
                                    Submit
                                </NewStyledButton>
                            </Col>
                        </div>
                    </Form>
                </div>

                <Modal
                    open={finalModalVisible}
                    closable
                    okButtonProps={{ hidden: true }}
                    cancelButtonProps={{ hidden: true }}
                    width="500px"
                    footer={null}
                >
                    <div>
                        <h1 className="final-modal-header">
                            <img src={CheckCircle} alt="checkCircle" />
                            <span style={{ padding: '8px', fontFamily: 'Enterprise Sans VF', fontWeight: 600 }}>
                                Edits Submitted!
                            </span>
                        </h1>
                    </div>
                    <p className="final-modal-content">Changes to {latestVersion?.name} have been submitted.</p>
                    <div className="final-modal-button-class" style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <Button
                            className="final-modal-ok"
                            onClick={() => {
                                onSubmit({ ...original, ...changes });
                            }}
                        >
                            <span className="okButtonText">OK</span>
                        </Button>
                    </div>
                </Modal>

                <Modal
                    open={modalVisible}
                    keyboard
                    closable
                    onCancel={handleCancel}
                    okButtonProps={{ hidden: true }}
                    cancelButtonProps={{ hidden: true }}
                    width="500px"
                    footer={null}
                >
                    <h1 className="modal-title">Submission</h1>
                    <p className="modal-content">
                        {modalText}
                        All edits will be reflected on the existing version of your data product.
                    </p>
                    <div className="button-class" style={{ gap: '10px' }}>
                        <NewStyledButton
                            isPrimary={false}
                            baseColor="#0066F5"
                            onClick={handleCancel}
                            id="register-product-submission-modal-cancel"
                        >
                            Cancel
                        </NewStyledButton>
                        <NewStyledButton
                            isPrimary
                            baseColor="#0066F5"
                            onClick={() => {
                                onSubmit({ ...original, ...changes });
                            }}
                            id="register-product-submission-modal-confirm"
                        >
                            Submit
                        </NewStyledButton>
                    </div>
                </Modal>

                <Modal
                    open={ownerModalVisible}
                    keyboard
                    closable
                    onCancel={handleCancel}
                    okButtonProps={{ hidden: true }}
                    cancelButtonProps={{ hidden: true }}
                    width="500px"
                    footer={null}
                    className="dataset-modal"
                >
                    <img src={Icon} alt="icon" className="error-img" />
                    <h1 className="dataset-modal-title">Dataset error</h1>
                    {!(
                        originalProduct?.productStatus === 'PUBLISHED' ||
                        originalProduct?.productStatus === 'PENDING_APPROVAL'
                    ) ? (
                        <div>
                            <p className="dataset-modal-content">
                                {modalTextError}
                                <br /> Each dataset is required to have one Technical Owner or Technical Steward and a
                                Business Owner. <br />
                                <br /> You can save draft of this form and submit the product registration later.
                            </p>
                            <div className="button-class" style={{ gap: '10px' }}>
                                <NewStyledButton
                                    isPrimary={false}
                                    baseColor="#0066F5"
                                    onClick={handleCancel}
                                    id="register-product-no-owner-modal-save-draft-cancel"
                                >
                                    Cancel
                                </NewStyledButton>
                                <NewStyledButton
                                    isPrimary
                                    baseColor="#0066F5"
                                    onClick={() =>
                                        saveProductDraft(
                                            urn,
                                            history,
                                            updateDataProduct,
                                            modifiedProduct,
                                            originalProduct,
                                            user,
                                            client,
                                            clearChanges,
                                            refetch,
                                            latestDPUrn,
                                        )
                                    }
                                    id="register-product-no-owner-modal-save-draft-confirm"
                                >
                                    Save Draft
                                </NewStyledButton>
                            </div>
                        </div>
                    ) : (
                        <div>
                            <div>
                                <br />
                                <p className="dataset-modal-content">
                                    {modalTextError}
                                    <br /> Each dataset is required to have one Technical Owner or Technical Steward and
                                    a Business Owner. Please add the missing owners to the required datasets before
                                    proceeding. <br />
                                    <br /> The current status of this product prohibits you from saving these changes as
                                    draft at this time. Would you like to exit the form?
                                    <br />
                                </p>
                                <br />
                                <br />
                            </div>
                            <div className="button-class" style={{ gap: '10px' }}>
                                <NewStyledButton
                                    isPrimary={false}
                                    baseColor="#0066F5"
                                    onClick={handleCancel}
                                    id="register-product-no-owner-modal-prohibit-save-cancel"
                                >
                                    Cancel
                                </NewStyledButton>
                                <NewStyledButton
                                    isPrimary
                                    baseColor="#0066F5"
                                    onClick={handleExit}
                                    id="register-product-no-owner-modal-prohibit-save-confirm"
                                >
                                    Yes, Exit Form
                                </NewStyledButton>
                            </div>
                        </div>
                    )}
                </Modal>

                <SaveProductAsDraft
                    visible={showSaveDraftModal}
                    onClose={() => {
                        setShowSaveDraftModal(false);
                    }}
                    urn={urn}
                    latestDPUrn={latestDPUrn}
                />

                <FinalConfirmationModal
                    visible={showFinalConfirmationModal}
                    onClose={() => {
                        setshowFinalConfirmationModal(false);
                        setfinalModalVisible(false);
                    }}
                    onOkay={() => {
                        setshowFinalConfirmationModal(false);
                        setfinalModalVisible(true);
                    }}
                    urn={urn}
                    datasetAdded={datasetsAddedUpdates}
                    datasetRemoved={datasetsRemovedUpdate}
                    packageUpdate={packageUpdate}
                    classificationUpdate={classificationUpdate}
                    updatedVersion={updatedVersion}
                    previousVersion={currentVersion}
                />
            </Suspense>
        );
    },
);
