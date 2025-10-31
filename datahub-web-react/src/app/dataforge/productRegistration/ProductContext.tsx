import React, { useContext } from 'react';
import { Alert } from 'antd';
import { isObject } from 'lodash';
import {
    EntityType,
    Dataset,
    GlobalTags,
    Owner,
    OwnershipType,
    OwnerUpdate,
    ProductStatus,
    GlossaryTerms,
    ProductAccess,
    SubscriptionStatus,
    DfSubscription,
    ApprovalProperties,
 DataAssetStatus,
 } from '../../../types.generated';
import { GetDataProductQuery } from '../../../graphql/dataproduct.generated';
import { GetSearchResultsDocument } from '../../../graphql/search.generated';
import EntityRegistry from '../../entity/EntityRegistry';
import { OwnershipTypeCheck, GetChildDomains, isJsonString, isEmptyJson, defaultMarkdownValue} from '../shared';
import { GetGrantedPrivilegesDocument } from '../../../graphql/policy.generated';
export interface DataProduct {
    name: string;
    uniqueId: string;
    briefDescription: string;
    description: string;
    isDescriptionJson: boolean;
    datasets?: string[];
    dataAssets?: string[];
    modalities?: any;
    hcpPackage: any;
    subpackage: any;
    domainSubDomains:  any,
    hasPIIData: string;
    hasPHIData: string;
    hasPCIData: string;
    owners: Owner[];
    tags: GlobalTags | null;
    isUAISCompatible: string;
    lob: string[] | null | any;
    population: string[] | null | any;
    appID: any | null;
    technicalOwner: string[] | null | any;
    technicalSteward: string[] | null | any;
    businessSteward: string[] | null | any;
    hasOffshore: string;
    isOffshoreRestrictionAttested: boolean | null;
    hasExternalAccess: string;
    isExternalAccessAttested: boolean | null;
    deIdentificationQ: string;
    isDeidentificationRestrictionAttested: boolean | null;
    aggregationQ: string;
    isAggregationRestrictionAttested: boolean | null;
    researchQ: string;
    isResearchRestrictionAttested: boolean | null;
    confidentialProprietaryQ: string;
    productStatus: string;
    terms: GlossaryTerms | null;
    productAccess: string;
    hasActiveSubscriptions: string;
    versionSummary?: string;
    productVersion: string;
    latestVersion?: boolean;
    /** @deprecated use profileReports field instead */
    profileLinks?: any[] | null;
    profileReports?: any[] | null;
    MovementServicesQ: string;
    dataIngestionQ: string;
    dataTransformationQ: string;
    dataOrchestrationQ: string;
    dataQualityQ: string;
    dataProtectionQ: string;
    monitoringQ: string;
    MovementServicesTools: string[];
    dataIngestionTools: string[];
    dataTransformationTools: string[];
    dataOrchestrationTools: string[];
    dataQualityTools: string[];
    dataProtectionTools: string[];
    monitoringTools: string[];     
    businessOwnerQ: string;
    subscriptionID: string;
    medallionArchitectureQ: string;
    icebergFormatQ: string;
    cloudStorageQ: string;
    securityScoreQ: string;
    subscriptionRequiredQ: string;
    masterDataRestrictionQ: string;
    masterDataRestrictionTools: string[];
    platformSecurityQ: string;
    referenceDataCodesQ?: string;
    masterDataIdentifiersQ?: string;
}
export type DsObj = {
    urn: string;
    displayName: string;
    technicalName: string;
    platformInstanceUrn: string;
    platform: string;
    ownerError: string;
    platformInstance: string;
    removed: boolean;
    exists: boolean;
    meshCertificationInScope: boolean;
};
export type UpdateChanges = (newChanges: Partial<DataProduct>) => void;

export type ResetRootField = <K extends keyof DataProduct>(field: K) => void;

export type UpdateRootField = <K extends keyof DataProduct>(field: K, newVal: DataProduct[K]) => void;

export type DataProductContextType = {
        urn: string;
        raw?: GetDataProductQuery['dataProduct'];
        approvalProperties?: ApprovalProperties;
        original?: DataProduct;
        latestVersion?: DataProduct;
        changes: Partial<DataProduct>;
        loading: boolean;
        saving?: boolean;
        setSaving?: (newSaving: boolean) => void;
        error?: any;
        refetch: () => Promise<any>;
        clearChanges: () => void;
        resetRootField: ResetRootField;
        updateRootField: UpdateRootField;
        changeTab: (newTab: string) => void;
        updateDataset: UpdateChanges;
    };

    const DataProductContext = React.createContext<DataProductContextType>({
        urn: '',
        original: undefined,
        latestVersion: undefined,
        approvalProperties: undefined,
        changes: {},
        loading: true,
        saving: false,
        setSaving: (newSaving) => {},
        updateDataset: (_newChanges) => {},
        clearChanges: () => {},
        refetch: () => Promise.resolve({}),
        resetRootField: (_field) => {},
        updateRootField: (_field, _val) => {},
        changeTab: (_newTab) => {},
    });

export default DataProductContext;

export type DaObj = {
    urn: string;
    displayName: string;
    associationStatus: string | undefined;
};

const isProposedUpdateRemoved = (dataAssetEntity, productUrn) => {
    return dataAssetEntity?.proposedDataProducts?.updates?.some((proposedDataProduct) => proposedDataProduct?.dataProduct?.urn === productUrn && !!proposedDataProduct?.removed);
}

export const processDataAssets = (dataAssets, proposedDataAssets, productUrn) => {
    return [
        ...(dataAssets?.filter((asset) => !proposedDataAssets?.some((proposedAsset) => proposedAsset?.entity?.urn === asset?.entity?.urn && isProposedUpdateRemoved(proposedAsset?.entity, productUrn)))
        ?.map((asset) => {
            return JSON.stringify({
                urn: asset?.entity?.urn,
                displayName: asset?.entity?.properties?.name,
                associationStatus: DataAssetStatus.Published,
            });
        })),
        ...(proposedDataAssets?.filter((proposedAsset) => !isProposedUpdateRemoved(proposedAsset?.entity, productUrn))
        ?.map((asset) => {
            return JSON.stringify({
                urn: asset?.entity?.urn,
                displayName: asset?.entity?.properties?.name,
                associationStatus: DataAssetStatus.PendingApproval,
            });
        })),
    ] || [];
};

export const useDataProductURN = (): string => {
    const { urn } = useContext(DataProductContext);
    return urn as string;
};

export const useDataProductOwners = (): Owner[] => {
    const { raw } = useContext(DataProductContext);
    return raw?.ownership?.owners as [] || [];
};

export const useDataProductTabs = (): Pick<DataProductContextType, 'changeTab'> => {
    const { changeTab } = useContext(DataProductContext);
    return { changeTab };
};

export const useOriginalDataProduct = (): DataProduct | undefined => {
    const { original } = useContext(DataProductContext);
    return original as DataProduct | undefined;
};

export const useLatestVersionDataProduct = (): DataProduct | undefined => {
    const { latestVersion } = useContext(DataProductContext);
    return latestVersion as DataProduct | undefined;
};

export const checkDuplicateProduct = async (client, name): Promise<boolean> => {
    const { data } = await client.query({
        query: GetSearchResultsDocument,
        variables: {
            input: {
                type: EntityType.DataProduct,
                query: '',
                orFilters: [{
                    and: [{
                        field: 'productName',
                        values: [name],
                    }]
                }],
                start: 0,
                count: 1000,
            },
        },
    });
    return data && data.search && data.search.total > 0;
};

export const checkTagPrivilege = async (client, user, tag): Promise<boolean> => {
    const { data } = await client.query({
        query: GetGrantedPrivilegesDocument,
        variables: {
            input: {
                actorUrn: user,
                resourceSpec: { resourceType: EntityType.Tag, resourceUrn: tag },
            },
        },
    });
    const privileges = data?.getGrantedPrivileges?.privileges || [];
    const canAssociateTag = privileges.find((privilege) => privilege === "ASSOCIATE_TAGS_PRIVILEGE");
    return canAssociateTag;
};

export const getDefaultInstanceForPlatform = (value): string => {
    const platform = value.replace('urn:li:dataPlatform:', '');
    return 'urn:li:dataPlatformInstance:('.concat(value).concat(',').concat(platform).concat(')');
};

export const groupByInstance = (datasets) => {
    if (!datasets) {
        return datasets;
    }
    return datasets.reduce((group, ds) => {
        const dsObj: DsObj = JSON.parse(ds);
        const instance = dsObj?.platformInstance || dsObj?.platform;
        const newGroup = {
            ...group,
        };
        newGroup[instance] = (group[instance] || []).concat(
            JSON.stringify({
                urn: dsObj.urn,
                displayName: dsObj.displayName,
                technicalName: dsObj.technicalName,
                platformInstance: dsObj.platformInstance,
                platformInstanceUrn: dsObj.platformInstanceUrn,
                platform: dsObj?.platform,
                ownerError: dsObj.ownerError,
                removed: dsObj.removed,
                exists: dsObj.exists,
                boolean: dsObj.meshCertificationInScope,
            }),
        );
        return newGroup;
    }, {});
};

export const hasActiveSubscriptions = (dataProduct) => {
    if (!dataProduct) {
        return dataProduct;
    }
    const relatedSubscriptions = dataProduct?.incoming?.relationships?.filter((rel) => rel.type === 'Subscribes')?.map((sub) => sub?.entity as DfSubscription)
    const hasActiveSubscriptions = relatedSubscriptions?.some((sub) => sub?.dfSubscriptionMVP?.status === SubscriptionStatus.Active)
    return hasActiveSubscriptions;
}

export const createOwnerUpdateList = (values, user, status) => {
    const ownerUpdateList = [] as OwnerUpdate[];
    let ownerUpdate = {} as OwnerUpdate;

    // technicalOwner - OwnershipType.Dataowner
    if (values.technicalOwner.length > 0) {
        values.technicalOwner.map((curUser) =>
            ownerUpdateList.push({ owner: JSON.parse(curUser).urn, type: OwnershipType.TechnicalOwner } as OwnerUpdate),
        );
    }

    // technicalSteward - OwnershipType.TechnicalOwner
    if (values.technicalSteward.length > 0) {
        values.technicalSteward.map((curUser) =>
            ownerUpdateList.push({ owner: JSON.parse(curUser).urn, type: OwnershipType.DataSteward } as OwnerUpdate),
        );
    }

    // businessSteward - OwnershipType.BusinessOwner
    if (values.businessSteward) {
        values.businessSteward.map((curUser) =>
            ownerUpdateList.push({ owner: JSON.parse(curUser).urn, type: OwnershipType.BusinessOwner } as OwnerUpdate),
        );
    }
    if (status === ProductStatus.Draft || status === DataAssetStatus.Draft) {
        ownerUpdate = {
            owner: user?.corpUser.urn || '',
            type: OwnershipType.Developer,
        } as OwnerUpdate;
        ownerUpdateList.push(ownerUpdate);
    }

    return ownerUpdateList;
};
export const useEditedDataProduct = (): DataProduct => {
    const { original, changes } = useContext(DataProductContext);
    return { ...original, ...changes } as DataProduct;
};

export const useFieldEditor = <K extends keyof DataProduct>(
    field: K,
): {
    original: DataProduct[K];
    current: DataProduct[K];
    updateField: (newVal: DataProduct[K]) => void;
    resetField: () => void;
} => {
    const { original, changes, updateRootField, resetRootField } = useContext(DataProductContext);

    const originalVal = original?.[field] as DataProduct[K];
    const current = (field in changes ? changes[field] : originalVal) as DataProduct[K];

    return {
        current,
        original: originalVal,
        updateField: (newVal) => updateRootField(field, newVal),
        resetField: () => resetRootField(field),
    };
};

export const validateDataProduct = (dataProduct: DataProduct, workFlowStep: number, isDuplicateName?: boolean) => {
    const errors: string[] = [];

    switch (workFlowStep) {
        case 0:
            if (!dataProduct.name) {
                errors.push('Product Name is required.');
            }
            if (isDuplicateName) {
                errors.push('Product Name must be unique.');
            }
            break;
        case 1:
            if (!dataProduct.productAccess) {
                errors.push('Product Access is required.');
            }
            if (!dataProduct.name) {
                errors.push('Product Name is required.');
            }
            if (isDuplicateName) {
                errors.push('Product Name must be unique.');
            }
            if (!dataProduct.briefDescription) {
                errors.push('Brief Description is required.');
            }
            if (dataProduct.isDescriptionJson) {
                if (isEmptyJson(dataProduct.description, ["Overview", "Business Value Proposition / Justification", "Source System of Record", "Access Guide", "Data Freshness", "Support Process / Feedback"])) {
                    errors.push('Product Documentation is required.');
                }
            } else if (!dataProduct.description) {
                errors.push('Product Documentation is required.');
            }
            break;
        case 2:
            if (!dataProduct.datasets || dataProduct.datasets.length === 0) {
                errors.push('Dataset is required.');
            }
            break;
        case 3:
            if (!dataProduct.technicalOwner) {
                errors.push('Technical Owner is required.');
            }
            if (!dataProduct.technicalSteward) {
                errors.push('Technical Steward is required.');
            }
            if (!dataProduct.businessSteward) {
                errors.push('Business Owner is required.');
            }
            if (!dataProduct.population) {
                errors.push('Population is required.');
            }
            if (!dataProduct.appID) {
                errors.push('Application ID is required.');
            }
            if (!validateDomains(dataProduct.domainSubDomains)) {
                errors.push('Domain sub-domain is required.');
            }
            if (!dataProduct.isUAISCompatible) {
                errors.push('UAIS Compatible question is required.');
            }
            break;
        case 4:
            if (!dataProduct.deIdentificationQ) {
                errors.push('Deidentification restriction question is required.');
            }
            if (!dataProduct.aggregationQ) {
                errors.push('Aggregation restriction question is required.');
            }
            if (!dataProduct.researchQ) {
                errors.push('Aggregation restriction question is required.');
            }
            if (!dataProduct.hasOffshore) {
                errors.push('Offshore is required.');
            }
            if (!dataProduct.hasExternalAccess) {
                errors.push('External is required.');
            }
            if (dataProduct.hasExternalAccess === 'true' && !dataProduct.isExternalAccessAttested) {
                errors.push('External Access Attestation is required.');
            }
            if (dataProduct.hasOffshore === 'false' && !dataProduct.isOffshoreRestrictionAttested) {
                errors.push('Offshore Restriction Attestation is required.');
            }
            if (dataProduct.deIdentificationQ === 'false' && !dataProduct.isDeidentificationRestrictionAttested) {
                errors.push('Deidentification Restriction Attestation is required.');
            }
            if (dataProduct.aggregationQ === 'false' && !dataProduct.isAggregationRestrictionAttested) {
                errors.push('Aggregation Restriction Attestation is required.');
            }
            if (dataProduct.researchQ === 'false' && !dataProduct.isResearchRestrictionAttested) {
                errors.push('Research Restriction Attestation is required.');
            }
            if (!dataProduct.hasPIIData) {
                errors.push('PII Data question is required.');
            }
            if (!dataProduct.hasPHIData) {
                errors.push('PHI Data question is required.');
            }
            if (!dataProduct.hasPCIData) {
                errors.push('PCI Data question is required.');
            }
            if (!dataProduct.confidentialProprietaryQ) {
                errors.push('Confidential and Proprietary information question is required.');
            }
            if (!dataProduct.productAccess) {
                errors.push('Product Access is required.');
            }
            break;
        case 5:
            if (dataProduct.MovementServicesQ === 'true' && (!dataProduct.MovementServicesTools || dataProduct.MovementServicesTools.length === 0)) {
                errors.push('Movement Services Tools must be selected.');
            }
            if (dataProduct.dataIngestionQ === 'true' && (!dataProduct.dataIngestionTools || dataProduct.dataIngestionTools.length === 0)) {
                errors.push('Data Ingestion Tools must be selected.');
            }
            if (dataProduct.dataTransformationQ === 'true' && (!dataProduct.dataTransformationTools || dataProduct.dataTransformationTools.length === 0)) {
                errors.push('Data Transformation Tools must be selected.');
            }
            if (dataProduct.dataOrchestrationQ === 'true' && (!dataProduct.dataOrchestrationTools || dataProduct.dataOrchestrationTools.length === 0)) {
                errors.push('Data Orchestration Tools must be selected.');
            }
            if (dataProduct.dataQualityQ === 'true' && (!dataProduct.dataQualityTools || dataProduct.dataQualityTools.length === 0)) {
                errors.push('Data Quality Tools must be selected.');
            }
            if (dataProduct.dataProtectionQ === 'true' && (!dataProduct.dataProtectionTools || dataProduct.dataProtectionTools.length === 0)) {
                errors.push('Data Protection Tools must be selected.');
            }
            if (dataProduct.monitoringQ === 'true' && (!dataProduct.monitoringTools || dataProduct.monitoringTools.length === 0)) {
                errors.push('Monitoring Tools must be selected.');
            }
            if (dataProduct.businessOwnerQ === 'true' && (!dataProduct.subscriptionID || dataProduct.subscriptionID.trim() === '')) {
                errors.push('DUR/Subscription ID is required.');
            }
            if (dataProduct.masterDataRestrictionQ === 'true' && (!dataProduct.masterDataRestrictionTools || dataProduct.masterDataRestrictionTools.length === 0)) {
                errors.push('Master Data Restriction Tools must be selected.');
            }
            break;
        default:
            break;
    }
    return errors;
};

const validateDomains = (value: any): boolean => {
    const domains = isObject(value) ? value : JSON.parse(value);
    if (!domains || (domains && domains?.length === 0)) {
        return false;
    }
    return true;
};

export const formInputRules = {
    name: [
        {
            required: true,
            message: 'Product Name is required',
        },
        {
            pattern: /^[a-zA-Z0-9- ]+$/,
            message: 'Product Name cannot contain special characters',
        },
    ],
    briefDescription: [
        {
            required: true,
            message: 'Product brief description is required',
        },
        {
            validator: (_, value) => {
                if (value && value.length > 400) {
                    return Promise.reject(new Error('Character limit exceeded'));
                }
                return Promise.resolve();
            },
        },
    ],
    versionSummary: [
        {
            required: true,
            message: 'Version summary is required',
        },
        {
            validator: (_, value) => {
                if (value && value.length > 400) {
                    return Promise.reject(new Error('Character limit exceeded'));
                }
                return Promise.resolve();
            },
        },
    ],
    description: [
        {
            required: true,
            message: 'Product Documentation is required',
        },
    ],
    descriptionJson: [
        {
            required: true,
            message: (
                <>

                    <div style={{ position: 'absolute', top: -119, width: '774px', height: '40px', zIndex: 100 }}>
                        <Alert
                            message="Error"
                            description="Text is required to be entered for the sections marked with a red asterisk."
                            type="error"
                            showIcon
                        />
                    </div>
                </>
            ),
            validator: (_, value) => {
                if (isEmptyJson(value, ["Overview", "Business Value Proposition / Justification", "Source System of Record", "Access Guide", "Data Freshness", "Support Process / Feedback"])) {
                    return Promise.reject(
                        new Error('Text is required to be entered for the sections marked with a red asterisk.'),
                    );
                }
                return Promise.resolve();
            },
        },
    ],
    hcpPackage: [
        {
            required: true,
            message: 'HCP Package required',
        },
    ],
    subpackage: [
        {
            required: true,
            message: 'Subpackage required',
        },
    ],
    domainSubDomains: [
        {
            validator: (_, value) => {
                if (!validateDomains(value)) {
                    return Promise.reject(new Error('Domain sub-domain is required'));
                }
                return Promise.resolve();
            },
        },
    ],
    datasets: [
        {
            required: true,
            message: 'Datasets must be selected',
        },
    ],
    hasPIIData: [
        {
            required: true,
            message: 'Has PII Data question must be answered',
        },
    ],
    hasPHIData: [
        {
            required: true,
            message: 'Has PHI Data question must be answered',
        },
    ],
    attestation: [
        {
            required: true,
            message: 'Attestation is required to publish the data product',
        },
    ],
    restrictionAttestation: [
        {
            validator: (_, value) => {
                return Promise.reject(new Error('Attestation is required'));
            },
        },
    ],
    technicalOwner: [
        {
            required: true,
            message: 'Technical owner is required',
        },
    ],

    technicalSteward: [
        {
            required: true,
            message: 'Technical Steward is required',
        },
    ],

    businessSteward: [
        {
            required: true,
            message: 'Business Owner is required',
        },
    ],
    lineofBusiness: [
        {
            required: true,
            message: 'Line of Business is required',
        },
    ],
    hasOffshore: [
        {
            required: true,
            message: 'Offshore is required',
        },
    ],
    hasExternalAccess: [
        {
            required: true,
            message: 'External Access is required',
        },
    ],

    deIdentificationQ: [
        {
            required: true,
            message: 'Deidentification restriction question must be answered',
        },
    ],
    aggregationQ: [
        {
            required: true,
            message: 'Aggregation restriction question must be answered',
        },
    ],
    researchQ: [
        {
            required: true,
            message: 'Research restriction question must be answered',
        },
    ],
    hasPCIData: [
        {
            required: true,
            message: 'Has PCI Data question must be answered',
        },
    ],
    confidentialProprietaryQ: [
        {
            required: true,
            message: 'Confidential and Proprietary information question must be answered',
        },
    ],
    appID: [
        {
            required: true,
            message: 'Application ID is required',
        },
    ],
    population: [
        {
            required: true,
            message: 'Population is required',
        },
    ],
    ProductAccess: [
        {
            required: true,
            message: 'Product Access is required',
        }
    ],
    UAISCompatible: [
        {
            required: true,
            message: 'UAIS Compatible question must be answered',
        }
    ],
    MovementServicesQ: [
        {
            required: true,
            message: 'Movement Services is required',
        },
    ],
    dataIngestionQ: [
        {
            required: true,
            message: 'Data Ingestion question must be answered',
        },
    ],
    dataTransformationQ: [
        {
            required: true,
            message: 'Data Transformation question must be answered',
        },
    ],
    dataOrchestrationQ: [
        {
            required: true,
            message: 'Data Orchestration question must be answered',
        },
    ],
    dataQualityQ: [
        {
            required: true,
            message: 'Data Quality question must be answered',
        },
    ],
    dataProtectionQ: [
        {
            required: true,
            message: 'Data Protection question must be answered',
        },
    ],
    monitoringQ: [
        {
            required: true,
            message: 'Monitoring question must be answered',
        },
    ],
    MovementServicesTools: [
        {
            required: true,
            message: 'Movement Services Tools must be selected',
        }
    ],
    dataIngestionTools: [
        {
            required: true,
            message: 'Data Ingestion Tools must be selected',
        }
    ],
    dataTransformationTools: [
        {
            required: true,
            message: 'Data Transformation Tools must be selected',
        }
    ],
    dataOrchestrationTools: [
        {
            required: true,
            message: 'Data Orchestration Tools must be selected',
        }
    ],
    dataQualityTools: [
        {
            required: true,
            message: 'Data Quality Tools must be selected',
        }
    ],
    dataProtectionTools: [
        {
            required: true,
            message: 'Data Protection Tools must be selected',
        }
    ],
    monitoringTools: [
        {
            required: true,
            message: 'Monitoring Tools must be selected',
        }
    ],
    businessOwnerQ: [
        {
            required: true,
            message: 'Business owner question is required',
        },
    ],
    subscriptionID: [
        {
            required: true,
            message: 'DUR/Subscription ID is required',
        },
    ],
    medallionArchitectureQ: [
        {
            required: true,
            message: 'Medallion architecture question is required',
        },
    ],
    icebergFormatQ: [
        {
            required: true,
            message: 'Iceberg format question is required',
        },
    ],
    cloudStorageQ: [
        {
            required: true,
            message: 'Cloud storage question is required',
        },
    ],
    securityScoreQ: [
        {
            required: true,
            message: 'Security score question is required',
        },
    ],
    subscriptionRequiredQ: [
        {
            required: true,
            message: 'Subscription requirement question is required',
        },
    ],
    masterDataRestrictionQ: [
        {
            required: true,
            message: 'Master Data Restriction question is required',
        },
    ],
    masterDataRestrictionTools: [
        {
            required: true,
            message: 'Master Data Restriction Tools must be selected',
        },
    ],
    platformSecurityQ: [
        {
            required: true,
            message: 'Platform security question is required',
        },
    ],
    referenceDataCodesQ: [
        {
            required: true,
            message: 'Please select an option for Reference Data codes/values exemption',
        },
    ],
    masterDataIdentifiersQ: [
        {
            required: true,
            message: 'Please select an option for Master Data Identifiers exemption',
        },
    ],
};

export const getDatasetNameFromUrn = (datasetUrn: string) => {
    let result = '';
    const [, name] = datasetUrn.split(',');
    if (name !== undefined) {
        result = name;
    }

    return result;
};

const checkNodeLength = (nodeLength, nodes) => {
    if(nodeLength && nodes && nodes.length) {
        return nodes.length === nodeLength;
    }
    return true;
};

export const getParentNode = (nodes, glossary, nodeLength?) => {
    if (nodes && nodes?.length && checkNodeLength(nodeLength, nodes)) {
        return nodes[0].urn.startsWith(glossary);
    }
    return null;
};

const checkIfPresentInArray = (glossaryTerms: any[], termUrn: any): boolean => {
    if (!glossaryTerms || !Array.isArray(glossaryTerms)) return false;

    return glossaryTerms?.some((glossaryTerm) => glossaryTerm?.urn === termUrn);
};

const parentInStandardTerms = (term, entityType, dataProduct) => {
    // Alllow licensed term to be associated with the product
    if (entityType === EntityType.DataProduct && term?.term?.urn === 'urn:li:glossaryTerm:Classifications.Licensed') {
        return false;
    }

    if (entityType === EntityType.DataProduct) {
        if (checkIfPresentInArray(dataProduct?.attestations?.dataIngestionToolsInfo, term?.term?.urn) ||
            checkIfPresentInArray(dataProduct?.attestations?.dataTransformationToolsInfo, term?.term?.urn) ||
            checkIfPresentInArray(dataProduct?.attestations?.dataOrchestrationToolsInfo, term?.term?.urn) ||
            checkIfPresentInArray(dataProduct?.attestations?.dataQualityToolsInfo, term?.term?.urn) ||
            checkIfPresentInArray(dataProduct?.attestations?.dataProtectionToolsInfo, term?.term?.urn) ||
            checkIfPresentInArray(dataProduct?.attestations?.telemetryToolsInfo, term?.term?.urn) ||
            checkIfPresentInArray(dataProduct?.attestations?.MovementServicesToolsInfo, term?.term?.urn) ||
            checkIfPresentInArray(dataProduct?.attestations?.masterDataRestrictionToolsInfo, term?.term?.urn) ||
            term?.term?.urn === 'urn:li:glossaryTerm:ReferenceDataNA' ||
            term?.term?.urn === 'urn:li:glossaryTerm:MasterDataNA'
        ) {
            return true;
        }
    }

    return term?.term?.parentNodes?.nodes?.some((parent) => {
        return (
            parent?.urn.startsWith('urn:li:glossaryNode:Package') ||
            parent?.urn.startsWith('urn:li:glossaryNode:Classifications') ||
            parent?.urn.startsWith('urn:li:glossaryNode:LineOfBusiness') ||
            parent?.urn.startsWith('urn:li:glossaryNode:Population') ||
            parent?.urn.startsWith('urn:li:glossaryNode:ApplicationId') ||
            parent?.urn.startsWith('urn:li:glossaryNode:padurating')
        );
    });
};

const standardTags = (tag) => {
    return tag?.tag.urn === 'urn:li:tag:UAIS Compatible' || tag?.tag.urn === 'urn:li:tag:Not UAIS Compatible';
};

export const getAdditionalTerms = (glossaryTerms: GlossaryTerms, entityType: EntityType, dataProduct?: DataProduct) => {
    const filteredTerms = glossaryTerms?.terms?.filter((term) => !parentInStandardTerms(term, entityType, dataProduct));
    const productTerms: GlossaryTerms = { terms: filteredTerms };
    return productTerms;
};

export const getAdditionalTags = (globalTags: GlobalTags) => {
    const filteredTags = globalTags?.tags?.filter((tag) => !standardTags(tag));    
    const productTags: GlobalTags = { tags: filteredTags };
    return productTags;
};

const computeUAISCompatible = (dataProduct) => {
    const compatibleTag = dataProduct?.globalTags?.tags?.some(
        (tagItem) => tagItem?.tag?.urn === 'urn:li:tag:UAIS Compatible',
    );
    if (compatibleTag) {
        return 'true';
    }
    const notCompatibleTag = dataProduct?.globalTags?.tags?.some(
        (tagItem) => tagItem?.tag?.urn === 'urn:li:tag:Not UAIS Compatible',
    );
    if (notCompatibleTag) {
        return 'false';
    }
    return '';
};

// Split comma-separated URNs and convert back to frontend format
const parseGlossaryTermArray = (glossaryTerms: any[]): string[] => {
    if (!glossaryTerms || !Array.isArray(glossaryTerms)) return [];
    
    return glossaryTerms.map(term => 
        JSON.stringify({ 
            urn: term.urn, 
            name: term.properties?.name || term.urn 
        })
    );
};

export const queryResultToDataProduct = (
    dataProduct: GetDataProductQuery['dataProduct'],
    entityRegistry: EntityRegistry,
    datasetMap?: Map<string, Dataset>,
): DataProduct => {
    return {
        name: dataProduct?.properties?.productName || '',
        uniqueId: dataProduct?.properties?.uniqueId || '',
        briefDescription: dataProduct?.properties?.briefDescription || '',
        versionSummary: dataProduct?.properties?.versionSummary || '',
        description: dataProduct?.properties?.originalDescription || defaultMarkdownValue,
        isDescriptionJson: dataProduct?.properties?.originalDescription ? isJsonString(dataProduct?.properties?.originalDescription) : true,
        productStatus: dataProduct?.properties?.productStatus || '',
        productVersion: dataProduct?.properties?.productVersion || '',
        latestVersion: dataProduct?.properties?.latestVersion || false,
        modalities: dataProduct?.modalities?.modalities || [],
        datasets:
            dataProduct?.modalities?.modalities
                ?.map((modality) => {
                    return modality?.datasets?.map(ds => {
                        const datasetEntity = datasetMap?.get(ds);
                        const isSourceDeleted = datasetEntity?.exists === false || datasetEntity?.status?.removed === true;
                        return JSON.stringify({
                            platform: modality?.platform?.urn || '',
                            platformInstanceUrn: modality?.platformInstance?.urn || '',
                            platformInstance: modality?.platformInstance?.instanceId,
                            type: EntityType.Dataset,
                            urn: ds || '',
                            displayName: datasetEntity ? entityRegistry.getDisplayName(EntityType.Dataset, datasetEntity) : '',
                            technicalName: datasetEntity ? datasetEntity?.properties?.name || datasetEntity?.name : '',
                            ownerError: isSourceDeleted ? '' : (OwnershipTypeCheck(datasetEntity?.ownership?.owners?.map((r) => r.type)) || ''),
                            removed: datasetEntity ? datasetEntity?.status?.removed : false,
                            exists: datasetEntity ? datasetEntity?.exists : true,
                            meshCertificationInScope: modality?.platformInstance?.properties?.meshCertificationInScope || false,
                        });
                    }) || [];
                }).flat()
            || [],
        hcpPackage: dataProduct?.glossaryTerms?.terms
            ?.filter((termItem) => getParentNode(termItem?.term?.parentNodes?.nodes, 'urn:li:glossaryNode:Package', 2))
            ?.map((termItem) => termItem?.term?.properties?.name || termItem?.term?.urn || 'NA')
            .at(0) || undefined,
        subpackage:
            dataProduct?.glossaryTerms?.terms
                ?.filter((termItem) =>
                    getParentNode(termItem?.term?.parentNodes?.nodes, 'urn:li:glossaryNode:Package.'),
                )
                ?.map((termItem) =>
                    JSON.stringify({
                        urn: termItem?.term?.urn || 'NA',
                        name: termItem?.term?.properties?.name || 'NA',
                    }),
                )
                .at(0) || undefined,
        domainSubDomains: GetChildDomains(dataProduct?.domains, entityRegistry),
        dataAssets:  processDataAssets(dataProduct?.dataAssets?.relationships, dataProduct?.proposedDataAssets?.relationships || [], dataProduct?.urn),
        hasPIIData:
            dataProduct?.glossaryTerms?.terms?.findIndex(
                (termItem) =>
                    termItem?.term?.urn ===
                    'urn:li:glossaryTerm:Classifications.PersonallyIdentifiableInformation(PII)',
            ) === -1
                ? 'false'
                : 'true',
        hasPHIData:
            dataProduct?.glossaryTerms?.terms?.findIndex(
                (termItem) =>
                    termItem?.term?.urn === 'urn:li:glossaryTerm:Classifications.ProtectedHealthInformation(PHI)',
            ) === -1
                ? 'false'
                : 'true',
        owners: (dataProduct?.ownership?.owners as []) || [],
        tags: (dataProduct?.globalTags && getAdditionalTags(dataProduct?.globalTags) as GlobalTags) || {},
        terms: (dataProduct?.glossaryTerms && getAdditionalTerms(dataProduct.glossaryTerms as GlossaryTerms, EntityType.DataProduct, dataProduct)) || {},
        lob: dataProduct?.glossaryTerms?.terms
            ?.filter((termItem) =>
                getParentNode(termItem?.term?.parentNodes?.nodes, 'urn:li:glossaryNode:LineOfBusiness'),
            )
            ?.map((termItem) =>
                JSON.stringify({
                    urn: termItem?.term?.urn,
                    name: termItem?.term?.properties?.name,
                }),
            ),
        population: dataProduct?.glossaryTerms?.terms
            ?.filter((termItem) => getParentNode(termItem?.term?.parentNodes?.nodes, 'urn:li:glossaryNode:Population'))
            ?.map((termItem) =>
                JSON.stringify({
                    urn: termItem?.term?.urn,
                    name: termItem?.term?.properties?.name,
                }),
            ),

        appID:
            dataProduct?.glossaryTerms?.terms
                ?.filter((termItem) =>
                    getParentNode(termItem?.term?.parentNodes?.nodes, 'urn:li:glossaryNode:ApplicationId'),
                )
                ?.map((termItem) =>
                    JSON.stringify({
                        urn: termItem?.term?.urn || 'NA',
                        name: termItem?.term?.properties?.name || termItem?.term?.name || termItem?.term?.urn || 'NA',
                        description:
                            termItem?.term?.properties?.description ||
                            termItem?.term?.properties?.name ||
                            termItem?.term?.name ||
                            termItem?.term?.urn ||
                            'NA',
                    }),
                )
                .at(0) || null,

        technicalOwner:
            dataProduct?.ownership?.owners
                ?.filter((owner) => owner.type === OwnershipType.TechnicalOwner)
                .map((item) => JSON.stringify(item?.owner)) || [],

        technicalSteward:
            dataProduct?.ownership?.owners
                ?.filter((owner) => owner.type === OwnershipType.DataSteward)
                .map((item) => JSON.stringify(item?.owner)) || [],
        businessSteward:
            dataProduct?.ownership?.owners
                ?.filter((owner) => owner.type === OwnershipType.BusinessOwner)
                .map((item) => JSON.stringify(item?.owner)) || [],
        isUAISCompatible: computeUAISCompatible(dataProduct),
        hasOffshore:
            dataProduct?.glossaryTerms?.terms?.findIndex(
                (termItem) => termItem?.term?.urn === 'urn:li:glossaryTerm:Classifications.OffshoreRestricted',
            ) === -1
                ? 'false'
                : 'true',
        hasExternalAccess:
            dataProduct?.glossaryTerms?.terms?.findIndex(
                (termItem) => termItem?.term?.urn === 'urn:li:glossaryTerm:Classifications.ExternalRestrictions',
            ) === -1
                ? 'false'
                : 'true',
        deIdentificationQ:
            dataProduct?.glossaryTerms?.terms?.findIndex(
                (termItem) =>
                    termItem?.term?.urn === 'urn:li:glossaryTerm:Classifications.DeidentificationRestrictions',
            ) === -1
                ? 'false'
                : 'true',
        aggregationQ:
            dataProduct?.glossaryTerms?.terms?.findIndex(
                (termItem) => termItem?.term?.urn === 'urn:li:glossaryTerm:Classifications.AggregationRestrictions',
            ) === -1
                ? 'false'
                : 'true',
        researchQ:
            dataProduct?.glossaryTerms?.terms?.findIndex(
                (termItem) => termItem?.term?.urn === 'urn:li:glossaryTerm:Classifications.ResearchRestrictions',
            ) === -1
                ? 'false'
                : 'true',
        hasPCIData:
            dataProduct?.glossaryTerms?.terms?.findIndex(
                (termItem) => termItem?.term?.urn === 'urn:li:glossaryTerm:Classifications.PaymentCardIndustry(PCI)',
            ) === -1
                ? 'false'
                : 'true',
        confidentialProprietaryQ:
            dataProduct?.glossaryTerms?.terms?.findIndex(
                (termItem) => termItem?.term?.urn === 'urn:li:glossaryTerm:Classifications.ConfidentialProprietary',
            ) === -1
                ? 'false'
                : 'true',
        productAccess: dataProduct?.properties?.productAccess === ProductAccess.Public ? 'true' : 'false',
        hasActiveSubscriptions: hasActiveSubscriptions(dataProduct) ? 'true' : 'false',
        isAggregationRestrictionAttested: dataProduct?.properties?.isAggregationRestrictionAttested || null,
        isDeidentificationRestrictionAttested: dataProduct?.properties?.isDeidentificationRestrictionAttested || null,
        isExternalAccessAttested: dataProduct?.properties?.isExternalAccessAttested || null,
        isOffshoreRestrictionAttested: dataProduct?.properties?.isOffshoreRestrictionAttested || null,
        isResearchRestrictionAttested: dataProduct?.properties?.isResearchRestrictionAttested || null,
        profileLinks: dataProduct?.institutionalMemory?.elements || [],
        profileReports: dataProduct?.businessIntelligenceReports?.reports || [],
        
        MovementServicesQ: dataProduct?.attestations?.enterpriseDataMovementServices !== undefined 
            ? (dataProduct.attestations.enterpriseDataMovementServices ? 'true' : 'false')
            : 'false',

        dataIngestionQ: dataProduct?.attestations?.dataIngestionTools !== undefined
            ? (dataProduct.attestations.dataIngestionTools ? 'true' : 'false')
            : 'false',
            
        dataTransformationQ: dataProduct?.attestations?.dataTransformationTools !== undefined
            ? (dataProduct.attestations.dataTransformationTools ? 'true' : 'false')
            : 'false',
            
        dataOrchestrationQ: dataProduct?.attestations?.dataOrchestrationTools !== undefined
            ? (dataProduct.attestations.dataOrchestrationTools ? 'true' : 'false')
            : 'false',
            
        dataQualityQ: dataProduct?.attestations?.dataQualityTools !== undefined
            ? (dataProduct.attestations.dataQualityTools ? 'true' : 'false')
            : 'false',
            
        dataProtectionQ: dataProduct?.attestations?.dataProtectionTools !== undefined
            ? (dataProduct.attestations.dataProtectionTools ? 'true' : 'false')
            : 'false',
            
        monitoringQ: dataProduct?.attestations?.telemetryTools !== undefined
            ? (dataProduct.attestations.telemetryTools ? 'true' : 'false')
            : 'false',
            
        businessOwnerQ: dataProduct?.attestations?.upstreamDURs !== undefined
            ? (dataProduct.attestations.upstreamDURs ? 'true' : 'false')
            : 'false',
            
        medallionArchitectureQ: dataProduct?.attestations?.medallionArchitecture !== undefined
            ? (dataProduct.attestations.medallionArchitecture ? 'true' : 'false')
            : 'false',
            
        icebergFormatQ: dataProduct?.attestations?.icebergFormat !== undefined
            ? (dataProduct.attestations.icebergFormat ? 'true' : 'false')
            : 'false',
            
        cloudStorageQ: dataProduct?.attestations?.externalTables !== undefined
            ? (dataProduct.attestations.externalTables ? 'true' : 'false')
            : 'false',
            
        securityScoreQ: dataProduct?.attestations?.securityScore !== undefined
            ? (dataProduct.attestations.securityScore ? 'true' : 'false')
            : 'false',
            
        subscriptionRequiredQ: dataProduct?.attestations?.subscriptionRequired !== undefined
            ? (dataProduct.attestations.subscriptionRequired ? 'true' : 'false')
            : 'false',
            
        masterDataRestrictionQ: dataProduct?.attestations?.masterDataRestriction !== undefined
            ? (dataProduct.attestations.masterDataRestriction ? 'true' : 'false')
            : 'false',
            
        platformSecurityQ: dataProduct?.attestations?.fineGrainedAuth !== undefined
            ? (dataProduct.attestations.fineGrainedAuth ? 'true' : 'false')
            : 'false',

        MovementServicesTools: (dataProduct?.attestations?.enterpriseDataMovementServices && dataProduct?.attestations?.enterpriseDataMovementServicesInfo) 
            ? parseGlossaryTermArray(dataProduct.attestations.enterpriseDataMovementServicesInfo)
            : [],
            
        dataIngestionTools: (dataProduct?.attestations?.dataIngestionTools && dataProduct?.attestations?.dataIngestionToolsInfo)
            ? parseGlossaryTermArray(dataProduct.attestations.dataIngestionToolsInfo)
            : [],
            
        dataTransformationTools: (dataProduct?.attestations?.dataTransformationTools && dataProduct?.attestations?.dataTransformationToolsInfo)
            ? parseGlossaryTermArray(dataProduct.attestations.dataTransformationToolsInfo)
            : [],
            
        dataOrchestrationTools: (dataProduct?.attestations?.dataOrchestrationTools && dataProduct?.attestations?.dataOrchestrationToolsInfo)
            ? parseGlossaryTermArray(dataProduct.attestations.dataOrchestrationToolsInfo)
            : [],
            
        dataQualityTools: (dataProduct?.attestations?.dataQualityTools && dataProduct?.attestations?.dataQualityToolsInfo)
            ? parseGlossaryTermArray(dataProduct.attestations.dataQualityToolsInfo)
            : [],
            
        dataProtectionTools: (dataProduct?.attestations?.dataProtectionTools && dataProduct?.attestations?.dataProtectionToolsInfo)
            ? parseGlossaryTermArray(dataProduct.attestations.dataProtectionToolsInfo)
            : [],
            
        monitoringTools: (dataProduct?.attestations?.telemetryTools && dataProduct?.attestations?.telemetryToolsInfo)
            ? parseGlossaryTermArray(dataProduct.attestations.telemetryToolsInfo)
            : [],
        subscriptionID: (dataProduct?.attestations?.upstreamDURs && dataProduct?.attestations?.upstreamDURsInfo) 
            ? (Array.isArray(dataProduct.attestations.upstreamDURsInfo) 
                ? dataProduct.attestations.upstreamDURsInfo.join(', ')
                : String(dataProduct.attestations.upstreamDURsInfo))
            : '',
            
        masterDataRestrictionTools: (dataProduct?.attestations?.masterDataRestrictionInfo && dataProduct?.attestations?.masterDataRestrictionInfo)
            ? parseGlossaryTermArray(dataProduct.attestations.masterDataRestrictionInfo)
            : [],

        masterDataIdentifiersQ: dataProduct?.glossaryTerms?.terms?.findIndex(
            (termItem) => termItem?.term?.urn === 'urn:li:glossaryTerm:MasterDataNA',
        ) === -1
            ? 'false'
            : 'true',
        referenceDataCodesQ: dataProduct?.glossaryTerms?.terms?.findIndex(
            (termItem) => termItem?.term?.urn === 'urn:li:glossaryTerm:ReferenceDataNA',
        ) === -1
            ? 'false'
            : 'true',
    };
};

export const mergeDataAssetsInContext = (
    dataProduct?: DataProduct,
    latestDataProduct?: DataProduct,
) : any => {
    if (!latestDataProduct || !latestDataProduct?.dataAssets) {
        return dataProduct;
    } if (dataProduct) {
        return {
            ...dataProduct,
            dataAssets : dataProduct?.dataAssets?.concat(
                    latestDataProduct?.
                        dataAssets?.
                        filter((dataAsset) => dataProduct?.dataAssets?.indexOf(dataAsset) === -1)),
        }
    }
    return undefined;
}
