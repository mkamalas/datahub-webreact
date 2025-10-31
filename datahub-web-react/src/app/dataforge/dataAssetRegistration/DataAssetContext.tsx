import React, { useContext } from 'react';
import { isObject } from 'lodash';
import { Alert } from 'antd';
import {
    EntityType,
    GlobalTags,
    Owner,
    GlossaryTerms,
    DataProduct,
    OwnershipType,
    DataProductModality,
} from '../../../types.generated';
import { GetSearchResultsDocument } from '../../../graphql/search.generated';
import { GetGrantedPrivilegesDocument } from '../../../graphql/policy.generated';
import EntityRegistry from '../../entity/EntityRegistry';
import { GetDataAssetQuery } from '../../../graphql/dataAsset.generated';
import { getAdditionalTerms, getParentNode } from '../productRegistration/ProductContext';
import { getFormattedPlatformInstance, GetChildDomains, isJsonString, isEmptyJson, defaultDataAssetMarkdownValue } from '../shared';

export interface DataAsset {
    name: string;
    briefDescription: string;
    description: string;
    isDescriptionJson: boolean
    dataProducts?: any | null;
    domainSubDomains: any | null;
    appID: any | null;
    platformInstance: any | null;
    padu: any | null;
    technicalOwner: string[] | null | any;
    technicalSteward: string[] | null | any;
    businessSteward: string[] | null | any;
    population: any | null;
    owners: Owner[] | null;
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
    licensedQ: string;
    dataAssetStatus: string;
    hasPIIData: string;
    hasPHIData: string;
    hasPCIData: string;
    tags: GlobalTags | null;
    terms: GlossaryTerms | null;
    createdBy: string;
    createdAt: number;
    /** @deprecated use profileReports field instead */
    profileLinks?: any[] | null;
    profileReports?: any[] | null;
}

export type DpObj = {
    urn: string;
    displayName: string;
    type: EntityType;
    modalities: DataProductModality[];
};

export const groupByInstance = (dataProducts) => {
    if (!dataProducts) {
        return dataProducts;
    }
    return dataProducts.reduce((group, dp) => {
        const dpObj: DpObj = JSON.parse(dp);
        const newGroup = {
            ...group,
        };
            JSON.stringify({
                urn: dpObj.urn,
                displayName: dpObj.displayName,
                modalities: dpObj.modalities,
            });
        return newGroup;
    }, {});
};
export type UpdateChanges = (newChanges: Partial<DataAsset>) => void;
export type ResetRootField = <K extends keyof DataAsset>(field: K) => void;
export type UpdateRootField = <K extends keyof DataAsset>(field: K, newVal: DataAsset[K]) => void;
export type DataAssetContextType = {
    urn: string;
    raw?: GetDataAssetQuery['dataAsset'];
    original?: DataAsset;
    changes: Partial<DataAsset>;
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

const DataAssetContext = React.createContext<DataAssetContextType>({
    urn: '',
    original: undefined,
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

export default DataAssetContext;

export const useDataAssetURN = (): string => {
    const { urn } = useContext(DataAssetContext);
    return urn as string;
};

export const useDataAssetOwners = (): Owner[] => {
    const { raw } = useContext(DataAssetContext);
    return [];
    // return raw?.ownership?.owners || []; // TODO return the ownership from raw
};

export const useDataAssetTabs = (): Pick<DataAssetContextType, 'changeTab'> => {
    const { changeTab } = useContext(DataAssetContext);
    return { changeTab };
};

export const useOriginalDataAsset = (): DataAsset | undefined => {
    const { original } = useContext(DataAssetContext);
    return original as DataAsset | undefined;
};
export const checkDuplicateDataAsset = async (client, name): Promise<boolean> => {
    const { data } = await client.query({
        query: GetSearchResultsDocument,
        variables: {
            input: {
                type: EntityType.DataAsset,
                query: '',
                orFilters: [{
                    and: [{
                        field: 'name',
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

export const useEditedDataAsset = (): DataAsset => {
    const { original, changes } = useContext(DataAssetContext);
    return { ...original, ...changes } as DataAsset;
};

export const useFieldEditor = <K extends keyof DataAsset>(
    field: K,
): {
    original: DataAsset[K];
    current: DataAsset[K];
    updateField: (newVal: DataAsset[K]) => void;
    resetField: () => void;
} => {
    const { original, changes, updateRootField, resetRootField } = useContext(DataAssetContext);

    const originalVal = original?.[field] as DataAsset[K];
    const current = (field in changes ? changes[field] : originalVal) as DataAsset[K];

    return {
        current,
        original: originalVal,
        updateField: (newVal) => updateRootField(field, newVal),
        resetField: () => resetRootField(field),
    };
};

const validateDomains = (value: any): boolean => {
    const domains = isObject(value) ? value : JSON.parse(value);
    if (!domains || (domains && domains?.length === 0)) {
        return false;
    }
    return true;
};

export const validateDataAsset = (dataAsset: DataAsset, workFlowStep: number, isDuplicateName?: boolean) => {
    const errors: string[] = [];
    switch (workFlowStep) {
        case 99:
            if (!dataAsset.name) {
                errors.push('Data Asset Name is required.');
            }
            break;
        case 9:
            if (!dataAsset.name) {
                errors.push('Data Asset Name is required.');
            }
            if (!validateDomains(dataAsset.domainSubDomains)) {
                errors.push('Domain sub-domain is required.');
            }
            if (!dataAsset.platformInstance) {
                errors.push('Platform instance is required.');
            }
            if (isDuplicateName) {
                errors.push('Data Asset Name must be unique.');
            }
            break;
        case 0:
            if (!dataAsset.appID) {
                errors.push('Application ID is required.');
            }            
            if (!dataAsset.name) {
                errors.push('Data Asset Name is required.');
            }
            if (isDuplicateName) {
                errors.push('Data Asset Name must be unique.');
            }
            if (!dataAsset.briefDescription) {
                errors.push('Brief Description is required.');
            }
            if (!validateDomains(dataAsset.domainSubDomains)) {
                errors.push('Domain sub-domain is required.');
            }
            if (!dataAsset.platformInstance || dataAsset.platformInstance.length === 0) {
                errors.push('Platform instance is required.');
            }
            if (!dataAsset.padu || dataAsset.padu.length === 0) {
                errors.push('PADU is required.');
            }
            if (!dataAsset.technicalOwner) {
                errors.push('Technical Owner is required.');
            }
            if (!dataAsset.technicalSteward) {
                errors.push('Technical Steward is required.');
            }
            if (!dataAsset.businessSteward) {
                errors.push('Business Owner is required.');
            }
            break;
        case 1:
            if (!dataAsset.name) {
                errors.push('Data Asset Name is required.');
            }
            if (isDuplicateName) {
                errors.push('Data Asset Name must be unique.');
            }
            if (!dataAsset.briefDescription) {
                errors.push('Brief Description is required.');
            }
            if (dataAsset.isDescriptionJson) {
                if (isEmptyJson(dataAsset.description, ["Overview", "Business Value/Usage", "Advantages", "Home Page Link", "Data Dictionary Link", "Data Access and Use"])) {
                    errors.push('Data Asset Documentation is required');
                }
            } else if (!dataAsset.description) {
                errors.push('Data Asset Documentation is required.');
            }
            break;
        case 2:
            if (!dataAsset.deIdentificationQ) {
                errors.push('Deidentification restriction question is required.');
            }
            if (!dataAsset.aggregationQ) {
                errors.push('Aggregation restriction question is required.');
            }
            if (!dataAsset.researchQ) {
                errors.push('Aggregation restriction question is required.');
            }
            if (!dataAsset.hasOffshore) {
                errors.push('Offshore is required.');
            }
            if (!dataAsset.hasExternalAccess) {
                errors.push('External is required.');
            }
            if (dataAsset.hasExternalAccess === 'true' && !dataAsset.isExternalAccessAttested) {
                errors.push('External Access Attestation is required.');
            }
            if (dataAsset.hasOffshore === 'false' && !dataAsset.isOffshoreRestrictionAttested) {
                errors.push('Offshore Restriction Attestation is required.');
            }
            if (dataAsset.deIdentificationQ === 'false' && !dataAsset.isDeidentificationRestrictionAttested) {
                errors.push('Deidentification Restriction Attestation is required.');
            }
            if (dataAsset.aggregationQ === 'false' && !dataAsset.isAggregationRestrictionAttested) {
                errors.push('Aggregation Restriction Attestation is required.');
            }
            if (dataAsset.researchQ === 'false' && !dataAsset.isResearchRestrictionAttested) {
                errors.push('Research Restriction Attestation is required.');
            }
            if (!dataAsset.hasPIIData) {
                errors.push('PII Data question is required.');
            }
            if (!dataAsset.hasPHIData) {
                errors.push('PHI Data question is required.');
            }
            if (!dataAsset.hasPCIData) {
                errors.push('PCI Data question is required.');
            }
            if (!dataAsset.confidentialProprietaryQ) {
                errors.push('Confidential and Proprietary information question is required.');
            }
            if (!dataAsset.licensedQ) {
                errors.push('Licensed Data question is required.');
            }
            break;
        default:
            break;
    }
    return errors;
};

export const formInputRules = {
    name: [
        {
            required: true,
            message: 'Data Asset Name is required',
        },
        {
            pattern: /^[a-zA-Z0-9- ]+$/,
            message: 'Data asset Name cannot contain special characters',
        },
    ],
    briefDescription: [
        {
            required: true,
            message: 'Data asset brief description is required',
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
            message: 'Data asset documentation is required',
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
                if (isEmptyJson(value, ["Overview", "Business Value/Usage", "Advantages", "Home Page Link", "Data Dictionary Link", "Data Access and Use"])) {
                    return Promise.reject(
                        new Error('Text is required to be entered for the sections marked with a red asterisk.'),
                    );
                }
                return Promise.resolve();
            },
        },
    ],
    padu: [
        {
            required: true,
            message: 'PADU is required',
        },
    ],
    appID: [
        {
            required: true,
            message: 'Application ID is required',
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
    platformInstance: [
        {
            required: true,
            message: 'Platform instance is required',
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
            message: 'Attestation is required to publish the Data Asset',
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
            message: 'Technical Owner is required',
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
    licensedQ: [
        {
            required: true,
            message: 'Licensed data question must be answered',
        },
    ],
};

function getValueFromTerm(terms, nodeName) {
    const filteredTerms = terms?.filter((termItem) => getParentNode(termItem?.term?.parentNodes?.nodes, `urn:li:glossaryNode:${nodeName}`));
    return filteredTerms?.map((termItem) =>
        JSON.stringify({
            urn: termItem?.term?.urn,
            name: termItem?.term?.properties?.name,
        }),
    );
};

function getApplicationIds(terms) {
    const filteredTerms = terms?.filter((termItem) => getParentNode(termItem?.term?.parentNodes?.nodes, 'urn:li:glossaryNode:ApplicationId'));
    const appIDs : any = [];
    filteredTerms?.forEach((termItem) => {
        const appID = {
            urn: termItem?.term?.urn,
            name: termItem?.term?.properties?.name || 'NA',
            description: termItem?.term?.properties?.description || termItem?.term?.properties?.name || 'NA',
        };
        appIDs.push({
            value: JSON.stringify(appID),
            label: appID.name.concat(' ').concat(appID.description || 'NA'),
        })
    });
    return appIDs;
};

export const queryResultToDataAsset = (
    dataAsset: GetDataAssetQuery['dataAsset'],
    entityRegistry: EntityRegistry,
): DataAsset | undefined => {
    return {
        name: dataAsset?.properties?.name || '',
        briefDescription: dataAsset?.properties?.briefDescription || '',
        description: dataAsset?.properties?.originalDescription || defaultDataAssetMarkdownValue,
        isDescriptionJson: dataAsset?.properties?.originalDescription ? isJsonString(dataAsset?.properties?.originalDescription) : true,
        dataAssetStatus: dataAsset?.properties?.dataAssetStatus || '',
        domainSubDomains: GetChildDomains(dataAsset?.domains, entityRegistry),
        hasPIIData:
            dataAsset?.glossaryTerms?.terms?.findIndex(
                (termItem) =>
                    termItem?.term?.urn ===
                    'urn:li:glossaryTerm:Classifications.PersonallyIdentifiableInformation(PII)',
            ) === -1
                ? 'false'
                : 'true',
        hasPHIData:
            dataAsset?.glossaryTerms?.terms?.findIndex(
                (termItem) =>
                    termItem?.term?.urn === 'urn:li:glossaryTerm:Classifications.ProtectedHealthInformation(PHI)',
            ) === -1
                ? 'false'
                : 'true',
        tags: (dataAsset?.globalTags as GlobalTags) || {},
        terms: (dataAsset?.glossaryTerms && getAdditionalTerms(dataAsset.glossaryTerms as GlossaryTerms, EntityType.DataAsset)) || {},
        population: getValueFromTerm(dataAsset?.glossaryTerms?.terms, 'Population'),
        padu: getValueFromTerm(dataAsset?.glossaryTerms?.terms, 'padurating'),
        platformInstance: dataAsset?.properties?.dataPlatformInstances?.map((platformInstance) => {
            return JSON.stringify({
                platformUrn: platformInstance?.platform?.urn || 'NA',
                platformInstanceUrn: platformInstance?.urn || 'NA',
                name: getFormattedPlatformInstance(platformInstance) || 'NA',
            });
        }) || null,
        dataProducts: dataAsset?.dataProducts?.dataProducts?.map((product) => {
            return JSON.stringify({
                urn: product?.urn,
                displayName: product?.name,
                modalities: product?.modalities?.modalities,
                type: EntityType.DataProduct,
            });
        }) || null,
 
        appID: getApplicationIds(dataAsset?.glossaryTerms?.terms),
        technicalOwner:
            dataAsset?.ownership?.owners
                ?.filter((owner) => owner.type === OwnershipType.TechnicalOwner)
                .map((item) => JSON.stringify(item?.owner)) || [],

        technicalSteward:
            dataAsset?.ownership?.owners
                ?.filter((owner) => owner.type === OwnershipType.DataSteward)
                .map((item) => JSON.stringify(item?.owner)) || [],
        businessSteward:
            dataAsset?.ownership?.owners
                ?.filter((owner) => owner.type === OwnershipType.BusinessOwner)
                .map((item) => JSON.stringify(item?.owner)) || [],
        owners: [], // TODO
        hasOffshore:
            dataAsset?.glossaryTerms?.terms?.findIndex(
                (termItem) => termItem?.term?.urn === 'urn:li:glossaryTerm:Classifications.OffshoreRestricted',
            ) === -1
                ? 'false'
                : 'true',
        hasExternalAccess:
            dataAsset?.glossaryTerms?.terms?.findIndex(
                (termItem) => termItem?.term?.urn === 'urn:li:glossaryTerm:Classifications.ExternalRestrictions',
            ) === -1
                ? 'false'
                : 'true',
        deIdentificationQ:
            dataAsset?.glossaryTerms?.terms?.findIndex(
                (termItem) =>
                    termItem?.term?.urn === 'urn:li:glossaryTerm:Classifications.DeidentificationRestrictions',
            ) === -1
                ? 'false'
                : 'true',
        aggregationQ:
            dataAsset?.glossaryTerms?.terms?.findIndex(
                (termItem) => termItem?.term?.urn === 'urn:li:glossaryTerm:Classifications.AggregationRestrictions',
            ) === -1
                ? 'false'
                : 'true',
        researchQ:
            dataAsset?.glossaryTerms?.terms?.findIndex(
                (termItem) => termItem?.term?.urn === 'urn:li:glossaryTerm:Classifications.ResearchRestrictions',
            ) === -1
                ? 'false'
                : 'true',
        hasPCIData:
            dataAsset?.glossaryTerms?.terms?.findIndex(
                (termItem) => termItem?.term?.urn === 'urn:li:glossaryTerm:Classifications.PaymentCardIndustry(PCI)',
            ) === -1
                ? 'false'
                : 'true',
        licensedQ:
            dataAsset?.glossaryTerms?.terms?.findIndex(
                (termItem) => termItem?.term?.urn === 'urn:li:glossaryTerm:Classifications.Licensed',
            ) === -1
                ? 'false'
                : 'true',
        confidentialProprietaryQ:
            dataAsset?.glossaryTerms?.terms?.findIndex(
                (termItem) => termItem?.term?.urn === 'urn:li:glossaryTerm:Classifications.ConfidentialProprietary',
            ) === -1
                ? 'false'
                : 'true',
        isAggregationRestrictionAttested: dataAsset?.properties?.isAggregationRestrictionAttested || null,
        isDeidentificationRestrictionAttested: dataAsset?.properties?.isDeidentificationRestrictionAttested || null,
        isExternalAccessAttested: dataAsset?.properties?.isExternalAccessAttested || null,
        isOffshoreRestrictionAttested: dataAsset?.properties?.isOffshoreRestrictionAttested || null,
        isResearchRestrictionAttested: dataAsset?.properties?.isResearchRestrictionAttested || null,
        createdBy: dataAsset?.properties?.created?.actor || '',
        createdAt: dataAsset?.properties?.created?.time || 0,
        profileLinks: dataAsset?.institutionalMemory?.elements || [],
        profileReports: dataAsset?.businessIntelligenceReports?.reports || [],
    };
};
