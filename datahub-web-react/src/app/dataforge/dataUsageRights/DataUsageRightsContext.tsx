import React, { useContext, useState } from 'react';
import moment from 'moment';
import { Alert, Modal } from 'antd';
import {
    ApprovalProperties,
    AttachmentInput,
    CorpUser,
    DataActivity,
    DataProduct,
    DataProductModality,
    DfDataUsageRightsUpdateInput,
    DfSubscriptionMvpRefreshInterval,
    DfSubscriptionUpdateInput,
    Durlifecycle,
    EntityType,
    GlobalTags,
    Owner,
    OwnershipType,
} from '../../../types.generated';
import { fetchDataAccessGroupId, isEmptyJson } from '../shared';
import { GetSearchResultsDocument } from '../../../graphql/search.generated';
import { GetDfSubscriptionQuery } from '../../../graphql/dfSubscription.generated';
import { ValidationBox } from './ValidationsBox';
import { CartData } from '@src/providers/MyCartContext';

export type RequestDataset = {
    urn?: string;
    name?: string;
    platform?: string;
    environment?: string;
};

export type products = {
    dataProduct: [] | null | any;
    modalities: [] | null | any;
}

export type RelatedSubscriptionDUR = DataUsageRights & { urn?: string };

export interface DataUsageRights {
    dataUsageRightsName: string;
    dataUsageRighsUrn: string | any;
    delegate?: string;
    askID: string;
    resourceGroup: string;
    dataAccessGroup: string;
    accessGroupCount: number;
    relatedDUR: string[] | null | any;
    dataProduct?: [] | null | any;
    dataProductUrn?: string;
    dataProductName?: string;
    dataProductVersion?: string;
    datasets?: number;
    platform?: string;
    platformUrn?: string;
    instance?: string;
    instanceUrn?: string;
    dataProducts?: CartData[];
    initialDataProducts?: CartData[];
    childSubscriptionDetails?: [];
    dataActivity: string;
    description: string | any;
    isDescriptionJson?: boolean;
    projectLifecycle: string;
    projectStartDate?: moment.Moment;
    projectEndDate?: moment.Moment;
    dataAccessDates?: moment.Moment[];
    originalStartDate?: moment.Moment;
    originalEndDate?: moment.Moment;
    endDateInfo?: string;
    isDURForBusinessSegment: string;
    businessSegment: string[] | null | any;
    businessReason: string[] | null | any;
    businessSponsor?: string | null | any;
    dataAccessedBy: string[] | null | any;
    hasSecureShareProfile?: string | null;
    hasExternalParty?: string | null;
    dataAccessedByText: string;
    dataLinkedOrAggregated: string;
    dataLinkedOrAggregatedInfo: string;
    dataConsumptionEnvironment: string;
    targetApplicationCompliance: string;
    dataModified: string;
    roles?: string[];
    dataModifiedInfo: string;
    offshoreResourcesUsed: string;
    hasGLR: string;
    globalLegalReviewNumber: string;
    status?: string;
    subscriptionStatus?: string;
    terminationDate?: any;
    terminationReason?: string;
    terminatedBy?: CorpUser | null;
    owners: Owner[];
    tags: GlobalTags | null;
    attachments: AttachmentInput[];
    extensionStartDate?: moment.Moment;
    extensionEndDate?: moment.Moment;
    extensionExplanation?: string;
    currentProgress?: string;
    additionalTimeRisks?: string;
    extensionAttachments?: AttachmentInput[];
    upgradeExtensionExplanation?: string;
    upgradeCurrentProgress?: string;
    upgradeAdditionalTimeRisks?: string;
    upgradeEndDate?: moment.Moment;
    upgradeExplanation?: string;
    upgradeAttachments?: AttachmentInput[];
    upgradeToDataProduct?: DataProduct;
    relatedSubscriptionUrn?: string;
    subscriptionBundleUrn?: string;
}

export type UpdateChanges = (newChanges: Partial<DataUsageRights>) => void;

export type ResetRootField = <K extends keyof DataUsageRights>(field: K) => void;

export type UpdateRootField = <K extends keyof DataUsageRights>(field: K, newVal: DataUsageRights[K]) => void;

export type DataUsageRightsContextType = {
    urn: string;
    raw?: GetDfSubscriptionQuery['dfSubscription'];
    approvalProperties?: ApprovalProperties;
    original?: DataUsageRights;
    changes: Partial<DataUsageRights>;
    relatedSubscription?: RelatedSubscriptionDUR;
    loading: boolean;
    saving?: boolean;
    setSaving?: (newSaving: boolean) => void;
    error?: any;
    refetch: () => Promise<any>;
    clearChanges: () => void;
    resetRootField: ResetRootField;
    updateRootField: UpdateRootField;
    changeTab: (newTab: string) => void;
    updateDUR: UpdateChanges;
    isDisableEdit?: boolean;
    setIsDisableEdit?: (flag: boolean) => void;
    subscriptionOverviewEditable?: boolean;
    setSubscriptionOverviewEditable?: (flag: boolean) => void;
    projectDetailsEditable?: boolean;
    setProjectDetailsEditable?: (flag: boolean) => void;
    businessOverViewEditable?: boolean;
    setBusinessOverViewEditable?: (flag: boolean) => void;
    dataUsageEditable?: boolean;
    setDataUsageEditable?: (flag: boolean) => void;
    intendedDataUsageEditable?: boolean;
    setIntendedDataUsageEditable?: (flag: boolean) => void;
    dataLinksEditable?: boolean;
    setDataLinksEditable?: (flag: boolean) => void;
    attachmentsEditable?: boolean;
    setAttachmentsEditable?: (flag: boolean) => void;
    hideDraftExit?: (newVal: boolean) => void;
};

const DataUsageRightsContext = React.createContext<DataUsageRightsContextType>({
    urn: '',
    original: undefined,
    relatedSubscription: undefined,
    changes: {},
    loading: true,
    saving: false,
    setSaving: (newSaving) => {},
    updateDUR: (_newChanges) => {},
    clearChanges: () => {},
    refetch: () => Promise.resolve({}),
    resetRootField: (_field) => {},
    updateRootField: (_field, _val) => {},
    changeTab: (_newTab) => {},
    isDisableEdit: false,
    setIsDisableEdit: (_flag) => {},
    subscriptionOverviewEditable: false,
    setSubscriptionOverviewEditable: (_flag) => {},
    projectDetailsEditable: false,
    setProjectDetailsEditable: (_flag) => {},
    businessOverViewEditable: false,
    setBusinessOverViewEditable: (_flag) => {},
    dataUsageEditable: false,
    setDataUsageEditable: (_flag) => {},
    intendedDataUsageEditable: false,
    setIntendedDataUsageEditable: (_flag) => {},
    dataLinksEditable: false,
    setDataLinksEditable: (_flag) => {},
    attachmentsEditable: false,
    setAttachmentsEditable: (_flag) => {},
    hideDraftExit: (_newVal) => {},
});

export default DataUsageRightsContext;

export const useDataUsageRightsURN = (): string => {
    const { urn } = useContext(DataUsageRightsContext);
    return urn as string;
};

export const useDataUsageRightsTabs = (): Pick<DataUsageRightsContextType, 'changeTab'> => {
    const { changeTab } = useContext(DataUsageRightsContext);
    return { changeTab };
};

export const useDataUsageRightsButtons = (): Pick<DataUsageRightsContextType, 'hideDraftExit'> => {
    const { hideDraftExit } = useContext(DataUsageRightsContext);
    return { hideDraftExit };
};

export const useOriginalDataUsageRights = (): DataUsageRights | undefined => {
    const { original } = useContext(DataUsageRightsContext);
    return original as DataUsageRights | undefined;
};

export const useRelatedSubscriptionDataUsageRights = (): RelatedSubscriptionDUR | undefined => {
    const { relatedSubscription } = useContext(DataUsageRightsContext);
    return relatedSubscription as DataUsageRights | undefined;
};

export const useEditedDataUsageRights = (): DataUsageRights => {
    const { original, changes } = useContext(DataUsageRightsContext);
    return { ...original, ...changes } as DataUsageRights;
};

export const useFieldEditor = <K extends keyof DataUsageRights>(
    field: K,
): {
    original: DataUsageRights[K];
    current: DataUsageRights[K];
    updateField: (newVal: DataUsageRights[K]) => void;
    resetField: () => void;
} => {
    const { original, changes, updateRootField, resetRootField } = useContext(DataUsageRightsContext);

    const originalVal = original?.[field] as DataUsageRights[K];
    const current = (field in changes ? changes[field] : originalVal) as DataUsageRights[K];

    return {
        current,
        original: originalVal,
        updateField: (newVal) => updateRootField(field, newVal),
        resetField: () => resetRootField(field),
    };
};

export const checkDuplicateSubscription = async (client, durName, urn): Promise<boolean> => {
    const andFilter: { field: string; values: any[]; negated?: boolean }[] = [
        {
            field: 'subscriptionName',
            values: [durName],
        },
    ];
    if (urn !== 'new') {
        andFilter.push({
            field: 'urn',
            values: [urn],
            negated: true,
        });
    }
    const { data } = await client.query({
        query: GetSearchResultsDocument,
        variables: {
            input: {
                type: EntityType.DfSubscriptionBundle,
                query: '',
                orFilters: [
                    {
                        and: andFilter,
                    },
                ],
                start: 0,
                count: 1,
            },
        },
    });
    return data && data.search && data.search.total > 0;
};

export const validateDataUsageRights = (
    dataDataUsageRights: DataUsageRights,
    workFlowStep: number,
    isDuplicateSubscriptionName?: boolean,
) => {
    const errors: string[] = [];

    switch (workFlowStep) {
        case 1:
            if (!dataDataUsageRights.dataUsageRightsName) {
                errors.push('Subscription Name is required.');
            }
            if (isDuplicateSubscriptionName) {
                errors.push('Subscription Name must be unique.');
            }
            if (dataDataUsageRights.dataProducts?.length === 0) {
                errors.push('Please select at least one Data Product.');
            }
            break;
        case 2:
            if (!dataDataUsageRights.projectLifecycle) {
                errors.push('Development lifecycle is required.');
            }
            if (!dataDataUsageRights.dataAccessDates) {
                errors.push('Expected timeline is required.');
            }
            if (!dataDataUsageRights.projectStartDate) {
                errors.push('Expected start date is required.');
            }
            if (!dataDataUsageRights.projectEndDate) {
                errors.push('Expected end date is required.');
            }
            if (!(dataDataUsageRights.businessReason.length > 0)) {
                errors.push('Business reason is required.');
            }
            if (!(dataDataUsageRights.businessSegment.length > 0)) {
                errors.push('Business servicing is required.');
            }
            // add group identifier here.
            break;
        case 3:
            if (dataDataUsageRights.isDescriptionJson) {
                if (
                    isEmptyJson(dataDataUsageRights.description, ['Background', 'Business Purpose', 'Business Value'])
                ) {
                    errors.push('Description is required.');
                }
            } else {
                if (!dataDataUsageRights.dataActivity) {
                    errors.push('Data activity is required.');
                }
                if (!(dataDataUsageRights.dataAccessedBy.length > 0)) {
                    errors.push('Response to who will access the data is required.');
                }
                if (!dataDataUsageRights.dataLinkedOrAggregated) {
                    errors.push('Response to will the data be linked/integrated with other data is required.');
                }
                if (!dataDataUsageRights.dataModified) {
                    errors.push('Response to will the data be modified is required.');
                }
                if (!dataDataUsageRights.offshoreResourcesUsed) {
                    errors.push('Response to are offshore resources used is required.');
                }
            }

            break;
        case 4:
            if (!dataDataUsageRights.dataActivity) {
                errors.push('Data activity is required.');
            }
            if (!dataDataUsageRights.description) {
                errors.push('Description is required.');
            }
            if (!(dataDataUsageRights.dataAccessedBy.length > 0)) {
                errors.push('Response to who will access the data is required.');
            }
            if (!dataDataUsageRights.dataLinkedOrAggregated) {
                errors.push('Response to will the data be linked/integrated with other data is required.');
            }
            if (!dataDataUsageRights.dataModified) {
                errors.push('Response to will the data be modified is required.');
            }
            if (!dataDataUsageRights.offshoreResourcesUsed) {
                errors.push('Response to are offshore resources used is required.');
            }
            break;
        case 5:
            if (!dataDataUsageRights.askID) {
                errors.push('ASK ID is required.');
            }
            break;
        default:
            break;
    }

    return errors;
};

export const formInputRules = {
    dataUsageRightsName: [
        {
            required: true,
            message: 'Subscription Name is required',
        },
        {
            pattern: /^[a-zA-Z0-9- ]+$/,
            message: 'Subscription Name cannot contain special characters',
        },
    ],
    dataProducts: [
        {
            required: true,
            message: 'Please select at least one Data Product',
        },
    ],
    askID: [
        {
            required: true,
            message: 'Application ID is required',
        },
    ],
    resourceGroup: [
        ({ getFieldValue }) => ({
            required: getFieldValue('askID'),
            message: 'Application resource group is required',
            validator: (_, value) => {
                if (value === undefined || value === '') {
                    return Promise.reject(new Error('Application resource group is required'));
                }
                return Promise.resolve();
            },
        }),
    ],
    accessGroupCount: [
        {
            required: true,
            message: (
                <div style={{ paddingTop: '10px' }}>
                    <ValidationBox id="no-dag-users" />
                </div>
            ),
            validator: (_, value) => {
                if (value === 0) {
                    return Promise.reject(new Error('The initial set-up of the Data Access Group must be completed.'));
                }
                return Promise.resolve();
            },
        },
    ],
    dataAccessGroup: [
        ({ getFieldValue }) => ({
            required: getFieldValue('dataAccessGroup'),
            message: <div style={{ position: 'relative', bottom: '164px' }}>Data Access Group is required</div>,
        }),
    ],
    description: [
        {
            required: true,
            message: 'Description is required',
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
                if (isEmptyJson(value, ['Background', 'Business Purpose', 'Business Value'])) {
                    return Promise.reject(
                        new Error('Text is required to be entered for the sections marked with a red asterisk.'),
                    );
                }
                return Promise.resolve();
            },
        },
    ],
    projectLifecycle: [
        {
            required: true,
            message: 'Project development lifecycle is required',
        },
    ],
    projectStartDate: [
        {
            required: true,
            message: 'Expected start date is required',
        },
    ],
    endDateInfo: [
        {
            required: true,
            message: 'Explanation for selected timeline is required',
        },
    ],
    dataAccessDates: [
        {
            required: true,
            message: 'Expected timeline is required',
        },
    ],
    projectEndDate: [
        {
            required: true,
            message: 'Expected end date is required',
        },
    ],
    businessReason: [
        {
            required: true,
            message: 'At least one business reason is required',
        },
    ],
    businessSponsor: [
        {
            required: true,
            message: 'At least one business sponsor is required',
        },
    ],
    businessSegment: [
        {
            required: true,
            message: 'At least one business servicing is required',
        },
    ],
    dataActivity: [
        {
            required: true,
            message: 'Data activity is required',
        },
    ],
    dataAccesssedBy: [
        {
            required: true,
            message: 'Response to who will access the data is required',
        },
    ],
    hasSecureShareProfile: [
        {
            required: true,
            message: 'Response to SecureShare profile is required',
        },
    ],
    hasExternalParty: [
        {
            required: true,
            message: 'Response to Vendor Contracting & Risk Assessment required',
        },
    ],
    dataConsumedBy: [
        {
            required: true,
            message: 'Response to who will consume the data is required',
        },
    ],
    targetApplicationCompliance: [
        {
            required: true,
            message: 'Response to target application compilant is required',
        },
    ],
    dataLinkedOrAggregated: [
        {
            required: true,
            message: 'Response to will the data be linked/integrated with other data is required',
        },
    ],
    dataModified: [
        {
            required: true,
            message: 'Response to will the data be modified is required',
        },
    ],
    offshoreResourcesUsed: [
        {
            required: true,
            message: 'Response to are offshore resources used is required',
        },
    ],
    attestation: [
        {
            required: true,
            message: 'Attestation is required to submit the subscription request',
        },
    ],
    extensionStartDate: [
        {
            required: true,
            message: 'Extension start date is required',
        },
    ],
    extensionEndDate: [
        {
            required: true,
            message: 'Extension end date is required',
        },
    ],
    upgradeEndDate: [
        {
            required: true,
            message: 'Upgrade end date is required',
        },
    ],
    upgradeExtensionExplanation: [
        {
            required: true,
            message: 'Explanation for subscription upgrade is required',
        },
    ],
    upgradeCurrentProgress: [
        {
            required: true,
            message: 'Accomplishments during current use is required',
        },
    ],
    upgradeAdditionalTimeRisks: [
        {
            required: true,
            message: 'Risks during additional time is required',
        },
    ],
    extensionExplanation: [
        {
            required: true,
            message: 'Explanation for subscription extension is required',
        },
    ],
    upgradeExplanation: [
        {
            required: true,
            message: 'Explanation for upgrading subscription is required',
        },
    ],
    currentProgress: [
        {
            required: true,
            message: 'Accomplishments during current use is required',
        },
    ],
    additionalTimeRisks: [
        {
            required: true,
            message: 'Risks during additional time is required',
        },
    ],
};
// {\"sections\": {\"Background\": \"test backGround\",
// \"Business Purpose\":\"output businessPurpose\",
// \"Business Value\":\"outputbusinessValue\",\"Data Segmentation\/Filtering\": \"Output test data seg\"}}

const getEnumKeyByValue = (name: any, val: number | string): string => {
    const keys = Object.keys(name).filter((x) => name[x] === val);
    return keys.length > 0 ? keys[0] : '';
};

export const addDURInput = (modifiedDataUsageRights, user, isDraft): DfDataUsageRightsUpdateInput => {
    let dfSubscriptionUpdateInput: DfDataUsageRightsUpdateInput = {};
    dfSubscriptionUpdateInput = {
        project: {
            lifeCycle:
                Durlifecycle[getEnumKeyByValue(Durlifecycle, modifiedDataUsageRights.projectLifecycle)] || undefined,
            startDate: modifiedDataUsageRights?.projectStartDate?.valueOf() || moment().valueOf(),
            endDate: modifiedDataUsageRights?.projectEndDate?.valueOf() || moment().valueOf(),
            endDateInfo: modifiedDataUsageRights?.endDateInfo || '',
        },
        businessInfo: {
            isDURForBusinessSegment: modifiedDataUsageRights.isDURForBusinessSegment === 'true' || false,
            businessSegment: modifiedDataUsageRights.businessSegment,
            businessSponsor: modifiedDataUsageRights?.businessSponsor
                ? [JSON.parse(modifiedDataUsageRights?.businessSponsor).urn]
                : [],
            businessReason: modifiedDataUsageRights.businessReason,
        },
        info: {
            dataUsageRightsName: modifiedDataUsageRights.dataUsageRightsName,
            delegate: modifiedDataUsageRights.delegate,
            askID: modifiedDataUsageRights?.askID
                ? `urn:li:glossaryTerm:ApplicationId.`.concat(JSON.parse(modifiedDataUsageRights?.askID).urn)
                : '',
            relatedDUR: modifiedDataUsageRights.relatedDUR,
            dataActivity:
                DataActivity[getEnumKeyByValue(DataActivity, modifiedDataUsageRights.dataActivity)] || undefined,
            description: modifiedDataUsageRights.description,
            dataAccessedBy: modifiedDataUsageRights.dataAccessedBy || [],
            hasExternalParty:
                modifiedDataUsageRights.hasExternalParty !== null
                    ? modifiedDataUsageRights.hasExternalParty === 'true' || false
                    : null,
            hasSecureShareProfile:
                modifiedDataUsageRights.hasSecureShareProfile !== null
                    ? modifiedDataUsageRights.hasSecureShareProfile === 'true' || false
                    : null,
            dataAccessedByText: modifiedDataUsageRights.dataAccessedByText || '',
            dataLinkedOrAggregated: modifiedDataUsageRights.dataLinkedOrAggregated === 'true' || false,
            dataLinkedOrAggregatedInfo: modifiedDataUsageRights.dataLinkedOrAggregatedInfo || '',
            dataConsumptionEnvironment: modifiedDataUsageRights.dataConsumptionEnvironment || '',
            targetApplicationCompliance: modifiedDataUsageRights.targetApplicationCompliance || '',
            dataModified: modifiedDataUsageRights.dataModified === 'true' || false,
            dataModifiedInfo: modifiedDataUsageRights.dataModifiedInfo || '',
            offshoreResourcesUsed: modifiedDataUsageRights.offshoreResourcesUsed === 'true' || false,
            globalLegalReviewNumber: modifiedDataUsageRights.globalLegalReviewNumber || '',
            status: isDraft ? 'EDITING' : 'Submitted',
        },
        ownership: {
            owners: [
                {
                    owner: user?.corpUser.urn || '',
                    type: OwnershipType.Developer,
                },
            ],
        },
    };

    return dfSubscriptionUpdateInput;
};

type ResourceGroupType = {
    resourceGroupAlias: string;
    name: string;
};

type DataAccessGroupType = {
    dataAccessGroupId: string;
    name: string;
};

const isJsonString = (str) => {
    try {
        JSON.parse(str);
    } catch (e) {
        return false;
    }
    return true;
};

const fetchResourceGroupName = (rG) => {
    const ifResourceGoupObjPresent = isJsonString(rG);
    const resGpName = ifResourceGoupObjPresent ? (JSON.parse(rG).name as ResourceGroupType) : '';
    return resGpName;
};


export const addSubInput = (modifiedDataUsageRights, user, isDraft): DfSubscriptionUpdateInput => {
    const dfSubscriptionInput: DfSubscriptionUpdateInput = {
        editableProperties: {
            description: modifiedDataUsageRights.dataUsageRightsName,
        },
        name: modifiedDataUsageRights.dataUsageRightsName,
        hcdpIdentityUrn:
            modifiedDataUsageRights?.dataAccessGroup &&
            (modifiedDataUsageRights?.dataAccess === 'new' || isJsonString(modifiedDataUsageRights?.dataAccessGroup)) &&
            JSON.parse(modifiedDataUsageRights?.dataAccessGroup)?.name !== ''
                ? `urn:li:hcdpIdentity:${fetchDataAccessGroupId(modifiedDataUsageRights?.dataAccessGroup)}`
                : '',
        mvpUpdate: {
            dataProductModality: {
                dataProduct: modifiedDataUsageRights.dataProductUrn || '',
                platformInstance: {
                    platform: modifiedDataUsageRights.platformUrn || '',
                    instance: modifiedDataUsageRights.instanceUrn || '',
                },
                roleUrns: modifiedDataUsageRights?.roles?.map((role) => JSON.parse(role)?.urn) || [],
            },
            startDate: modifiedDataUsageRights?.projectStartDate?.valueOf() || moment(undefined).valueOf(),
            endDate: modifiedDataUsageRights?.projectEndDate?.valueOf() || moment(undefined).valueOf(),
            readyForApproval: !isDraft, // based on whether it is draft or full submission
            groupPrefix: modifiedDataUsageRights.dataUsageRightsName,
            refresh: {
                interval: DfSubscriptionMvpRefreshInterval.Never,
                day: 0,
                time: 0,
            },
        },
        attachments: modifiedDataUsageRights?.attachments?.map((item) => ({
            id: item?.id,
            name: item?.name,
            type: item?.type,
            data: item?.data || '',
            size: item?.size,
        })),
        relatedSubscriptionUrn: modifiedDataUsageRights?.relatedSubscriptionUrn || '',
    };
    return dfSubscriptionInput;
};

export const addSubInputs = (modifiedDataUsageRights: DataUsageRights, user, isDraft): DfSubscriptionUpdateInput[] => {
    
    const dfSubscriptionInputs: DfSubscriptionUpdateInput[] = [];
    
    modifiedDataUsageRights?.dataProducts?.forEach((dataProduct) => {

        dataProduct?.modalities?.forEach((modality: DataProductModality) => {
            
            const dfSubscriptionInput: DfSubscriptionUpdateInput = {

                editableProperties: {
                    description: modifiedDataUsageRights?.dataUsageRightsName,
                },
                name: modifiedDataUsageRights?.dataUsageRightsName,
                hcdpIdentityUrn:
                    modifiedDataUsageRights?.dataAccessGroup &&
                    isJsonString(modifiedDataUsageRights?.dataAccessGroup) &&
                    JSON.parse(modifiedDataUsageRights?.dataAccessGroup)?.name !== ''
                        ? `urn:li:hcdpIdentity:${fetchDataAccessGroupId(modifiedDataUsageRights?.dataAccessGroup)}`
                        : '',
                mvpUpdate: {
                    dataProductModality: {
                        dataProduct: dataProduct?.productUrn || '',
                        platformInstance: {
                            platform: modality?.platform?.urn || '',
                            instance: modality?.platformInstance?.urn || '',
                        },
                        roleUrns: modifiedDataUsageRights?.roles?.map((role) => JSON.parse(role)?.urn) || [],
                    },
                    startDate: modifiedDataUsageRights?.projectStartDate?.valueOf() || moment(undefined).valueOf(),
                    endDate: modifiedDataUsageRights?.projectEndDate?.valueOf() || moment(undefined).valueOf(),
                    readyForApproval: !isDraft, // based on whether it is draft or full submission
                    groupPrefix: modifiedDataUsageRights?.dataUsageRightsName,
                    refresh: {
                        interval: DfSubscriptionMvpRefreshInterval.Never,
                        day: 0,
                        time: 0,
                    },
                },
                attachments: modifiedDataUsageRights?.attachments?.map((item) => ({
                    id: item?.id,
                    name: item?.name,
                    type: item?.type,
                    data: item?.data || '',
                    size: item?.size,
                    link: item?.link || '',
                })),
                relatedSubscriptionUrn: modifiedDataUsageRights?.relatedSubscriptionUrn || '',
            };
            modifiedDataUsageRights.childSubscriptionDetails
                ?.filter(
                    (childSub) =>
                        childSub?.dataProductUrn === dataProduct?.productUrn &&
                        childSub?.platformUrn === modality?.platform?.urn &&
                        childSub?.instanceUrn === modality?.platformInstance?.urn,
                )
                ?.forEach((childSub) => {
                    dfSubscriptionInput.mvpUpdate.urn = childSub?.urn;
                });
            dfSubscriptionInputs.push(dfSubscriptionInput);
        });
    });
    return dfSubscriptionInputs;
};

export const exitSubscription = (history) => {
    Modal.confirm({
        title: `Are you sure you want to exit this subscription request?`,
        okText: 'Yes',
        cancelText: 'No',
        closable: true,
        onOk() {
            history.goBack();
        },
        onCancel() {},
    });
};
