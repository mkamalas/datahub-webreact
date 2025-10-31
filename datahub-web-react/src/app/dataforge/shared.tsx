/* eslint-disable */

import {
    ArrowRightOutlined,
    CheckCircleOutlined,
    CloseCircleOutlined,
    EditOutlined,
    ExclamationCircleOutlined,
    HourglassOutlined,
    MinusCircleOutlined,
    PlusCircleOutlined,
    RightCircleOutlined,
    SecurityScanOutlined,
    StopOutlined
} from '@ant-design/icons';
import { Alert, Divider, Layout, List, Result, Spin, Tag, Typography } from 'antd';
import { LayoutProps } from 'antd/lib/layout';
import { isObject } from 'lodash';
import moment from 'moment';
import React, { ReactNode } from 'react';
import styled from 'styled-components';
import { GetDataProductQuery } from '../../graphql/dataproduct.generated';
import { GetDfSubscriptionQuery } from '../../graphql/dfSubscription.generated';
import ApprovedGreenIcon from '../../images/ApprovedGreenIcon.svg';
import DelagatedOrangeBarIcon from '../../images/DelagatedOrangeBarIcon.svg';
import DeniedRedIcon from '../../images/DeniedRedIcon.svg';
import AcceptableIcon from '../../images/PADU/Acceptable.svg';
import DiscouragedIcon from '../../images/PADU/Discouraged.svg';
import PreferredIcon from '../../images/PADU/Preferred.svg';
import UnacceptableIcon from '../../images/PADU/Unacceptable.svg';
import RequiredIcon from '../../images/RequiredIcon.svg';
import errorOutline from '../../images/errorOutline.svg';
import { ApprovalStatus, ApproverDecision, DataAsset, DataAssetStatus, DataProduct, DataProductModality, Dataset, DfSubscription, EntityType, GlossaryTerm, LinkedResourceInput, ProductAccess } from '../../types.generated';
import { SearchResultInterface } from '../entity/shared/components/styled/search/types';
import NonExistentEntityPage from '../entity/shared/entity/NonExistentEntityPage';
import { AccessRole, AccessStatus } from './dataUsageRights/AccessGroupManager';
import { LinkedResourceRec } from './dataUsageRights/LinkedResourcesSelector';
import { ColumnFilterItem } from 'antd/lib/table/interface';

export enum DownloadType {
    StandardDownload = 'standard',
    DatasetEnrichment = 'dataset enrichment',
    DatasetFieldEnrichment = 'dataset field enrichment',
    Lineage = 'lineage',
    Join = 'join',
}

export enum ProductStatus {
    Draft = 'DRAFT',
    Published = 'PUBLISHED',
    PendingApproval = 'PENDING_APPROVAL',
    Denied = 'DENIED',
}
export enum SubscriptionStatus {
    Creating = 'CREATING',
    Editing = 'EDITING',
    PendingApproval = 'PENDING_APPROVAL',
    Active = 'ACTIVE',
    ApprovalDenied = 'APPROVAL_DENIED',
    Errors = 'ERRORS',
    Expired = 'EXPIRED',
    Revoked = 'REVOKED',
    Cancelled = 'CANCELLED'
}
export enum UploadedFileStatus {
    Success = 'SUCCESS',
    Warning = 'WARNING',
    Failure = 'FAILURE',
    Running = 'RUNNING'
}

export type LayoutPropsExtended = {
    isCompact: boolean;
};

export type DatasetRec = {
    urn: string;
    displayName: string;
    technicalName: string;
    type: EntityType;
    platform: string;
    ownerError: string;
    platformInstance: string;
    platformInstanceUrn: string;
    modalities?: [];
    description?: string;
    removed: boolean;
    exists: boolean;
    briefDescription?: string;
    version?: string;
    meshCertificationInScope?: boolean;
}

export type DataPlatformInstanceRec = {
    urn: string;
    dataPlatformInstanceId: string;
    dataPlatformUrn: string;
    dataPlatformDisplayName: string;
    secureBackedDataProducts: boolean;
}

export const LayoutDiv = styled(({ isCompact: _, ...props }: LayoutProps & LayoutPropsExtended) => (
    <Layout.Content {...props} />
))`
    padding-right: ${(props) => (props.isCompact ? '0px' : '24px')};
`;

export const LayoutContent = styled(({ isCompact: _, ...props }: LayoutProps & LayoutPropsExtended) => (
    <Layout.Content {...props} />
))`
    padding: 0px ${(props) => (props.isCompact ? '0px' : '100px')};
`;

export const ThinDivider = styled(Divider)`
    margin: 12px;
`;

export const EntityList = styled(List)`
    && {
        width: 100%;
        margin-top: 12px;
        padding: 16px 32px;
        border-color: ${(props) => props.theme.styles['border-color-base']};
        box-shadow: ${(props) => props.theme.styles['box-shadow']};
    }
`;

export type TabInput = {
    myDatasets?: Array<Dataset>;
    allSubscriptions?: Array<DfSubscription>;
    mySubscriptions?: Array<DfSubscription>;
    myApprovals?: Array<DfSubscription>;
    subscriptionsLoading?: boolean;
    datasetsLoading?: boolean;
};

export const stateIcons = {
    [SubscriptionStatus.Creating]: (
        <Typography.Text type="success">
            <PlusCircleOutlined />
            Creating
        </Typography.Text>
    ),
    [SubscriptionStatus.Editing]: (
        <Typography.Text style={{ color: 'cyan' }}>
            <EditOutlined />
            Draft
        </Typography.Text>
    ),
    [SubscriptionStatus.PendingApproval]: (
        <Typography.Text type="warning">
            <SecurityScanOutlined />
            Pending Approval
        </Typography.Text>
    ),
    [SubscriptionStatus.ApprovalDenied]: (
        <Typography.Text type="danger">
            <MinusCircleOutlined />
            Approval Denied
        </Typography.Text>
    ),
    [SubscriptionStatus.Active]: (
        <Typography.Text type="success">
            <CheckCircleOutlined />
            Active
        </Typography.Text>
    ),
    [SubscriptionStatus.Errors]: (
        <Typography.Text type="danger">
            <CloseCircleOutlined />
            Errors
        </Typography.Text>
    ),
    [SubscriptionStatus.Expired]: (
        <Typography.Text type="secondary">
            <CloseCircleOutlined />
            Expired
        </Typography.Text>
    ),
    [SubscriptionStatus.Revoked]: (
        <Typography.Text type="secondary">
            <StopOutlined />
            Revoked
        </Typography.Text>
    ),
    [SubscriptionStatus.Cancelled]: (
        <Typography.Text type="secondary">
            <StopOutlined />
            Cancelled
        </Typography.Text>
    ),
};

export const productStateStyling: {
    [K in ProductStatus]: {
        color: string;
        icon: React.ReactNode;
        text: string;
        activityStatus: string;
        activityDescription: string;
    };
} = {
    [ProductStatus.Draft]: {
        color: 'cyan',
        icon: <EditOutlined />,
        text: 'Draft',
        activityStatus: 'Draft',
        activityDescription: 'Pick up where you left off'
    },
    [ProductStatus.Published]: {
        color: 'green',
        icon: <CheckCircleOutlined />,
        text: 'Published',
        activityStatus: 'Published',
        activityDescription: 'Ready to use',
    },
    [ProductStatus.PendingApproval]: {
        color: 'yellow',
        icon: <HourglassOutlined />,
        text: 'Pending Approval',
        activityStatus: 'Pending',
        activityDescription: 'Submitted for review',
    },
    [ProductStatus.Denied]: {
        color: 'red',
        icon: <StopOutlined />,
        text: 'Denied',
        activityStatus: 'Denied',
        activityDescription: 'No access has been granted',
    },
};

export const dataAssetStateStyling: {
    [K in DataAssetStatus]: {
        color: string;
        icon: React.ReactNode;
        text: string;
        activityStatus: string;
        activityDescription: string;
    };
} = {
    [DataAssetStatus.Draft]: {
        color: 'cyan',
        icon: <EditOutlined />,
        text: 'Draft',
        activityStatus: 'Draft',
        activityDescription: 'Pick up where you left off'
    },
    [DataAssetStatus.Published]: {
        color: 'green',
        icon: <CheckCircleOutlined />,
        text: 'Published',
        activityStatus: 'Published',
        activityDescription: 'Ready to use',
    },
    [DataAssetStatus.PendingApproval]: {
        color: 'yellow',
        icon: <HourglassOutlined />,
        text: 'Pending Approval',
        activityStatus: 'Pending',
        activityDescription: 'Submitted for review',
    },
    [DataAssetStatus.Denied]: {
        color: 'red',
        icon: <StopOutlined />,
        text: 'Denied',
        activityStatus: 'Denied',
        activityDescription: 'No access has been granted',
    },
};

export const approverDecisionStyling: {
    [K in ApproverDecision]: {
        color: string;
        icon: React.ReactNode;
        text: string;
        activityStatus: string;
        activityDescription: string;
    };
} = {
    [ApproverDecision.Dash]: {
        color: 'black',
        icon: <MinusCircleOutlined />,
        text: '-',
        activityStatus: '-',
        activityDescription: '-',
    },
    [ApproverDecision.Approved]: {
        color: 'green',
        icon: <CheckCircleOutlined />,
        text: 'Approved',
        activityStatus: 'Approved',
        activityDescription: 'Ready to use',
    },
    [ApproverDecision.AutoApproved]: {
        color: 'green',
        icon: <CheckCircleOutlined />,
        text: 'Auto Approved',
        activityStatus: 'Auto Approved',
        activityDescription: 'Ready to use',
    },
    [ApproverDecision.Denied]: {
        color: 'red',
        icon: <StopOutlined />,
        text: 'Denied',
        activityStatus: 'Denied',
        activityDescription: 'No access has been granted',
    },
    [ApproverDecision.Pending]: {
        color: 'yellow',
        icon: <HourglassOutlined />,
        text: 'Pending',
        activityStatus: 'Pending Governance',
        activityDescription: 'Submitted for review',
    },
    [ApproverDecision.ParentApproved]: {
        color: 'red',
        icon: <CheckCircleOutlined />,
        text: 'Parent Approved',
        activityStatus: 'Parent Approved',
        activityDescription: 'Ready to use',
    },
    //These 2 statuses will not be stored in entity and they are just dummy declarations

    [ApproverDecision.Revoked]: {
        color: 'red',
        icon: <StopOutlined />,
        text: 'Revoked',
        activityStatus: 'Revoked',
        activityDescription: 'Access is revoked',
    },
    [ApproverDecision.Escalate]: {
        color: 'red',
        icon: <MinusCircleOutlined />,
        text: 'Escalate',
        activityStatus: 'Escalate',
        activityDescription: 'Access needs to be escalated',
    },
    [ApproverDecision.Delegated]: {
        color: '#003A8D',
        icon: <RightCircleOutlined />,
        text: 'Delegated',
        activityStatus: 'Delegated',
        activityDescription: 'Access needs to be delegated',
    },
    [ApproverDecision.RevokeDelegated]: {
        color: '#003A8D',
        icon: <MinusCircleOutlined />,
        text: 'Revoke Deleated',
        activityStatus: 'AddhocAdded',
        activityDescription: 'Delegated access is revoked',
    },
    [ApproverDecision.AddAdhocApprovers]: {
        color: '#003A8D',
        icon: <RightCircleOutlined />,
        text: 'Add adhoc Approvers',
        activityStatus: 'Added Adhoc Approvers',
        activityDescription: 'Additonal Approvers are added for approval',
    },
    [ApproverDecision.RemoveAdhocApprovers]: {
        color: '#003A8D',
        icon: <MinusCircleOutlined />,
        text: 'Remove Addhoc Approvers',
        activityStatus: 'Removd Adhoc Approvers',
        activityDescription: 'Additional approvers access is revoked',
    },
    [ApproverDecision.Cancelled]: {
        color: 'black',
        icon: <MinusCircleOutlined />,
        text: 'Cancelled',
        activityStatus: 'Cancelled',
        activityDescription: 'Cancelled',
    },
};

export const DerivedCancelled = {
    ["Cancelled"]: {
        color: 'black',
        icon: <MinusCircleOutlined />,
        text: 'Cancelled',
        activityStatus: '-',
        activityDescription: '-',
    },
}

export const approvalStatusStyling: {
    [K in ApprovalStatus]: {
        text: string;
        activityStatus: string;
        icon?: React.ReactNode;
    };
} = {
    [ApprovalStatus.Approved]: {
        text: 'Approved',
        activityStatus: 'Approved',
        icon: <CheckCircleOutlined style={{ color: "green" }} />,
    },
    [ApprovalStatus.Denied]: {
        text: 'Denied',
        activityStatus: 'Denied',
        icon: <MinusCircleOutlined style={{ color: "red" }} />,
    },
    [ApprovalStatus.ParentApproved]: {
        text: 'Approved',
        activityStatus: 'Approved',
        icon: <CheckCircleOutlined />,
    },
    [ApprovalStatus.Required]: {
        text: 'Required',
        activityStatus: 'Required',
        icon: <ExclamationCircleOutlined />
    },
    [ApprovalStatus.Delegated]: {
        text: 'Delegated',
        activityStatus: 'Delegated',
    },
};

export const stateStyling: { [K in any]: { color: string; icon: React.ReactNode; text: string, activityStatus: string, activityDescription: string, rank: number } } = {
    [SubscriptionStatus.Creating]: {
        color: 'green',
        icon: <PlusCircleOutlined />,
        text: 'Creating',
        activityStatus: 'Creating',
        activityDescription: '',
        rank: 12,
    },
    [SubscriptionStatus.Editing]: {
        color: 'cyan',
        icon: <EditOutlined />,
        text: 'Draft',
        activityStatus: 'Draft',
        activityDescription: 'Pick up where you left off',
        rank: 11,
    },
    [ProductStatus.Draft]: {
        color: 'cyan',
        icon: <EditOutlined />,
        text: 'Draft',
        activityStatus: 'Draft',
        activityDescription: 'Pick up where you left off',
        rank: 11,
    },
    [SubscriptionStatus.PendingApproval]: {
        color: 'yellow',
        icon: <HourglassOutlined />,
        text: 'Pending',
        activityStatus: 'Pending',
        activityDescription: 'Submitted for review',
        rank: 4,
    },
    [ApproverDecision.Pending]: {
        color: 'yellow',
        icon: <HourglassOutlined />,
        text: 'Pending',
        activityStatus: 'Pending',
        activityDescription: 'Submitted for review',
        rank: 4,
    },
    [SubscriptionStatus.ApprovalDenied]: {
        color: 'red',
        icon: <MinusCircleOutlined />,
        text: 'Declined',
        activityStatus: 'Denied',
        activityDescription: 'No access has been granted',
        rank: 5,
    },
    'DECLINED': {
        color: 'red',
        icon: <MinusCircleOutlined />,
        text: 'Declined',
        activityStatus: 'Denied',
        activityDescription: 'No access has been granted',
        rank: 5,
    },
    [ApproverDecision.Denied]: {
        color: 'red',
        icon: <MinusCircleOutlined />,
        text: 'Declined',
        activityStatus: 'Denied',
        activityDescription: 'No access has been granted',
        rank: 5,
    },
    [SubscriptionStatus.Active]: {
        color: 'green',
        icon: <CheckCircleOutlined />,
        text: 'Active',
        activityStatus: 'Active',
        activityDescription: 'Approved',
        rank: 1,
    },
    [SubscriptionStatus.Errors]: {
        color: 'red',
        icon: <CloseCircleOutlined />,
        text: 'Errors',
        activityStatus: 'Errors',
        activityDescription: 'Errors in subscription',
        rank: 10,
    },
    [SubscriptionStatus.Expired]: {
        color: 'red',
        icon: <CloseCircleOutlined />,
        text: 'Expired',
        activityStatus: 'Expired',
        activityDescription: '',
        rank: 1,
    },
    [SubscriptionStatus.Revoked]: {
        color: 'red',
        icon: <StopOutlined />,
        text: 'Revoked',
        activityStatus: 'Revoked',
        activityDescription: 'Access is revoked',
        rank: 6,
    },
    [SubscriptionStatus.Cancelled]: {
        color: 'red',
        icon: <StopOutlined />,
        text: 'Cancelled',
        activityStatus: 'Cancelled',
        activityDescription: 'Access is cancelled',
        rank: 8,
    },
};

export const productAccessStyling: {
    [K in ProductAccess]: {
        text: string;
        accessMode: string;
    };
} = {
    [ProductAccess.Public]: {
        text: 'Public',
        accessMode: 'Public',
    },
    [ProductAccess.Private]: {
        text: 'Private',
        accessMode: 'Private',
    },
};

export const isEmptyJson = (jsonObj, mandatorySections) => {
    if (!jsonObj) {
        return true;
    }

    const parsedJson = JSON.parse(jsonObj);
    const sections = parsedJson?.sections;

    if (!sections || Object.keys(sections).length === 0) {
        return true;
    }

    return !mandatorySections.every(key => sections.hasOwnProperty(key) && sections[key]);
}
export const subscriptionState = (sub: GetDfSubscriptionQuery['dfSubscription']): SubscriptionStatus => {
    if (!sub) {
        return SubscriptionStatus.Creating;
    }

    const { dfSubscriptionMVP: mvp } = sub;

    if (!mvp) {
        return SubscriptionStatus.Creating;
    }

    return mvp.status as SubscriptionStatus;
}

export const findLatestTaskGroup = (taskGroups) => {
    let size = taskGroups?.length;
    return size > 0 ? taskGroups?.[size - 1] as any : null;
}

export const findLatestTaskGroupForBundle = (taskGroups) => {
    let pendingTaskGroups = taskGroups?.relationships?.filter((taskGroup) => {
        return taskGroup?.entity?.info?.decision === 'PENDING'
    });
    let sortedTaskGroups = taskGroups?.relationships?.sort((a, b) => {
        return (b.entity?.info?.decisionTimestamp || 0) - (a?.entity?.info?.decisionTimestamp || 0);
    });

    if (pendingTaskGroups?.length > 0) {
        return pendingTaskGroups?.[pendingTaskGroups?.length - 1]?.entity as any;
    } else if (sortedTaskGroups?.length > 0) {
        return sortedTaskGroups?.[0]?.entity as any;
    }
    
    return null;    
}

export const findTaskGroup = (taskGroups, taskGroupUrn, proposedDataAssets?) => {
    const sortedTaskGroups = taskGroups?.relationships?.sort((a, b) => {
        const aTime = a?.entity?.info?.created?.time || 0;
        const bTime = b?.entity?.info?.created?.time || 0;
        return aTime - bTime;
    });
    if (!taskGroupUrn) {
        const size = sortedTaskGroups?.length;
        return size > 0 ? (sortedTaskGroups?.[size - 1]?.entity as any) : null;
    }

    const associationTaskGroups = proposedDataAssets?.relationships?.flatMap((rel) => rel.entity?.proposedDataProducts?.updates);

    return (
        sortedTaskGroups
            ?.filter((taskGroup) => taskGroup?.entity?.urn === taskGroupUrn)
            ?.map((taskGroup) => taskGroup?.entity as any)
            ?.at() ||
        (associationTaskGroups || [])
            ?.filter((update) => update?.approvalTaskGroup?.urn === taskGroupUrn)
            ?.map((update) => update?.approvalTaskGroup as any)
            ?.at()
        || null
    );
};

export const productState = (product: GetDataProductQuery['dataProduct']): ProductStatus => {
    if (!product) {
        return ProductStatus.Draft;
    }

    const { properties: prop } = product;

    if (!prop) {
        return ProductStatus.Draft;
    }

    return prop.productStatus as ProductStatus;
}

export const subscriptionStateIcon = (sub: GetDfSubscriptionQuery['dfSubscription']) => {
    return stateIcons[subscriptionState(sub)];
};

export const subscriptionStateTag = (sub: GetDfSubscriptionQuery['dfSubscription']) => {
    const style = stateStyling[subscriptionState(sub)];

    return (
        <Tag color={style.color} icon={style.icon}>
            {style.text}
        </Tag>
    );
};

export const getSubscriptionStatusTag = (status) => {
    const style = stateStyling[status];

    return (
        <Tag color={style.color} icon={style.icon}>
            {style.text}
        </Tag>
    );
};

export const CheckSubscriptionDisabled = (subscriptionState, owners, user) => {
    if (subscriptionState === SubscriptionStatus.Creating) {
        return false;
    }
    let ownerExists = owners.some((owner) => owner?.owner?.urn as string === user?.urn as string);
    return !ownerExists || (
        subscriptionState !== SubscriptionStatus.Creating &&
        subscriptionState !== SubscriptionStatus.Editing &&
        subscriptionState !== SubscriptionStatus.Errors
    );
}

export const CheckCancelAllowed = (subscriptionState, owners, user) => {
    if ([SubscriptionStatus.Cancelled, SubscriptionStatus.Revoked, SubscriptionStatus.ApprovalDenied].includes(subscriptionState)) {
        return false;
    }
    let ownerExists = owners.some((owner) => owner?.owner?.urn as string === user?.urn as string);
    return ownerExists;
}

export const CheckApprovalDisabled = (subscriptionState, owners, user) => {
    if (subscriptionState === SubscriptionStatus.Creating) {
        return false;
    }
    let ownerExists = owners.some((owner) => owner?.owner?.urn as string === user?.urn as string);
    return !ownerExists || (
        subscriptionState !== SubscriptionStatus.Creating &&
        subscriptionState !== SubscriptionStatus.Editing
    );
}

export const toTitleCase = (text) => {
    if (text && text.length > 0) {
        return text[0].toUpperCase() + text.substr(1);
    }
    return text;
};

export const toTitleCaseChangeCase = (text) => {
    if (text && text.length > 0) {
        return text[0].toUpperCase() + text.substr(1).toLowerCase();
    }
    return text;
};

export const toTitleCaseArray = (arr) => {
    let newArrTitleCase = arr?.map((item) => item.charAt(0).toUpperCase() + item.substr(1).toLowerCase());
    return newArrTitleCase;
}

export const toTitleCaseAttachmentNames = (arr) => {
    let newArrTitleCase = arr?.map((item) => item.name);
    return newArrTitleCase;
}

export const isMemberActive = (member, excludePending?) => {
    return !!excludePending === true
        ? !(member?.status === 'REJECTED')
        && !(member?.status === 'REMOVED')
        && !(member?.status === 'INACTIVE')
        : !(member?.status === 'REJECTED')
        && !(member?.status === 'REMOVED')
        && !(member?.status === 'INACTIVE')
        && !(member?.status === 'PENDING');
};

export const isPathEmpty = (data) => {
    const hasEmptyPath = data?.browsePaths?.length == 1 && data?.browsePaths?.[0]?.path.length === 0 || false;
    return hasEmptyPath;
};

export const isExtensionAllowed = (dateString) => (new Date().getTime() - new Date(dateString).getTime()) / (1000 * 60 * 60 * 24) <= 30;


export const toTitleCaseForSubpkg = (text) => {
    const CapitalizedWords = [] as string[];

    if (text && text.length > 0) {
        const words = text.split(' ');
        words.forEach((element) => {
            CapitalizedWords.push(element[0].toUpperCase() + element.slice(1, element.length));
        });
    }
    return CapitalizedWords.join(' ');
};

export function getFormattedPlatformInstance(val) {
    const platform = toTitleCaseForSubpkg(val?.platform?.properties?.displayName || val?.platform?.name) || 'NA';
    const instance = (val?.instanceId) || platform;
    return `${platform} - ${instance}`;
}

export const toCommentDateFormat = (timestamp) => {
    const current = new Date(timestamp);
    return moment(current).format('MMM DD, YYYY');
}

export const GetPackageNameFromUrn = (value: string): string => {
    if (value.startsWith('urn:li:domain:')) {
        return toTitleCase(value.replace('urn:li:domain:', ''));
    }
    return value;
}

export const GetPackageUrnFromName = (value: string): string => {

    if (value.startsWith('urn:li:domain:')) {
        return value;
    } else {
        return `urn:li:domain:${value.toLowerCase()}`;
    }
}

export const GetPackageUrnFromSubpackage = (subPackages: GlossaryTerm[], value: string): string => {
    const packageSplit = value.split('.');
    if (packageSplit.length > 0) {
        return `urn:li:domain:${packageSplit[0].toLowerCase()}`;
    }
    return ""
}

export const GetSubpackageNameFromTerm = (input: string): string => {

    const value = input.replace('urn:li:glossaryTerm:Package.', '')

    if (value.includes('.')) {
        return toTitleCaseForSubpkg(value
            .substring(value.indexOf('.') + 1));
    }
    return input;
}

export const isJsonString = (str) => {
    try {
        JSON.parse(str);
        return true;
    } catch (e) {
        return false;
    }
}
export const GetGlossaryNameForDataProtection = (input: string): string => {
    const startIndex = 'urn:li:glossaryTerm:data_protection'.length;
     if (input.startsWith('urn:li:glossaryTerm:data_protection')) {
        return input.substring(startIndex+1,input.length);
     }
     else{
        return input?.split('.').pop() || '';
     }
}


export const GetSubpackageNameFromTermForFilter = (input: string): string => {

    const value = input?.replace('urn:li:glossaryTerm:Package.', '') || '';
    if (!value.includes('undefined')) {
        return GetSubpackageNameFromTerm(value);
    }
    if (value.startsWith('Package')) {
        return toTitleCaseForSubpkg(value
            .substring(value.indexOf('.') + 1));
    } else if (value.includes('.')) {
        return toTitleCaseForSubpkg(value
            .substring(value.indexOf('.') + 1));
    }
    return value;
}

export const GetSubpackageTermFromName = (subPackages: GlossaryTerm[], value: string): string => {

    if (value.startsWith('urn:li:glossaryTerm:Package.')) {
        return value;;
    }
    else {
        let retValue = ""
        subPackages.forEach((subPkg) => {
            if (GetSubpackageNameFromTerm(subPkg.urn) === GetSubpackageNameFromTerm(value)) {
                retValue = subPkg.urn;
            }
        });
        return retValue;
    }
}
export function truncate(input, length) {
    if (input && input.length > length) {
        return `${input.substring(0, length)}...`;
    }
    return input;
}

export const toYesNo = (input: boolean): string => {
    if (input === undefined) {
        return '';
    }
    return input.toString().toLowerCase() === 'true' ? 'Yes' : 'No';
}

export const getPlatformDatasets = (platform, datasets) => {
    return (
        ' (' +
        datasets +
        ' ' +
        (datasets == 1 ? 'Dataset' : 'Datasets') +
        ')'
    );
};

export const isProdEnv = (v) => {
    if (v.toLowerCase().startsWith('prod') || v.toLowerCase().startsWith('prd')) {
        return true;
    }
    return false;
};

export const checkisDomainValid = (userPrincipalName) => {
    if (!userPrincipalName) {
        return false;
    }
    const restrictedDomains = ["ms.ds.uhc.com"];
    const domain = userPrincipalName.split('@')[1];

    return domain && !restrictedDomains.includes(domain);
};

export const OwnershipTypeCheck = (ownerType: any): string => {
    let countTechOwner = 0;
    let countBussOwner = 0;
    let errorStatement = '';

    if (!ownerType) {
        return "Missing Technical Owner/Technical Steward and Business Owner";
    }

    for (let index = 0; index < ownerType.length; index++) {
        {
            if (ownerType[index].toString() === 'TECHNICAL_OWNER' || ownerType[index].toString() === 'DATA_STEWARD') {
                countTechOwner++;
            }
            if (ownerType[index].toString() === 'BUSINESS_OWNER') {
                countBussOwner++;
            }
        }
    }
    if (countTechOwner == 0 && countBussOwner == 0) {
        return (errorStatement = 'Missing Technical Owner/Technical Steward and Business Owner');
    } else if (countTechOwner == 0) {
        return (errorStatement = 'Missing Technical Owner/Technical Steward');
    } else if (countBussOwner == 0) {
        return (errorStatement = 'Missing Business Owner');
    }
    return errorStatement;
};

export const renderStatusIcon = (text: string) => {
    let icon: any;
    if (text === 'Denied') {
        icon = DeniedRedIcon;
    } else if (text === 'Approved') {
        icon = ApprovedGreenIcon;
    } else if (text === 'Required') {
        icon = RequiredIcon;
    } else if (text === 'Delegated') {
        icon = DelagatedOrangeBarIcon;
    }
    return icon;
};

export const renderNewApprovalStatusIcon = (text: string) => {
    let icon: any;
    if (text === 'Denied') {
        icon = <StopOutlined />;
    } else if (text === 'Approved') {
        icon = <CheckCircleOutlined />;
    } else if (text === 'Required') {
        icon = <HourglassOutlined />;
    } else if (text === 'Delegated') {
        icon = <ArrowRightOutlined />;
    }
    return icon;
};

export const renderDecisionStatusIcon = (text: string) => {
    let icon: any;
    if (text === 'Denied') {
        icon = <StopOutlined />;
    } else if (text === 'Approved' || text === 'Active' || text === 'Published' || text === 'Completed') {
        icon = <CheckCircleOutlined />;
    } else if (text === 'Pending' || text === 'Draft' || text === 'Pending Approval' || text === 'In Progress') {
        icon = <HourglassOutlined />;
    } else if (text === 'Delegated') {
        icon = <ArrowRightOutlined />;
    }
    else if (text === 'Completed with Errors') {
        icon = errorOutline;
    }
    return icon;
};

export const renderPADUStatusIcon = (text: string) => {
    let icon: any;
    if (text === 'Preferred') {
        icon = PreferredIcon;
    } else if (text === 'Acceptable') {
        icon = AcceptableIcon;
    } else if (text === 'Discouraged') {
        icon = DiscouragedIcon;
    } else if (text === 'Unacceptable') {
        icon = UnacceptableIcon;
    }
    return icon;
}

export const getPaduRank = (value: string) => {
    const rankedPadu: { [key: string]: number } = {
        Preferred: 1,
        Acceptable: 2,
        Discouraged: 3,
        Unacceptable: 4,
        Pending: 99,
    };
    return rankedPadu[value];
}

export const getApprovalStatus = (approvalStatus, entityStatus) => {
    const displayStatus =
        (approvalStatus === 'REQUIRED' || approvalStatus === 'APPROVED') &&
        (entityStatus === 'APPROVAL_DENIED' || entityStatus === 'REVOKED' || entityStatus === 'CANCELLED');
    return displayStatus;
};

export const filterDatasetEnrichmentData = (refetchData, header, isStructuredPropertyEnabled) => {
    datasetEnrichmentHeader = header;
    let data: any[] = [];
    data = refetchData.searchResults
        ?.filter((searchResult) => searchResult?.entity?.type === 'DATASET')
        ?.flatMap((searchResult: any) => {
            const datasetUrn = searchResult?.entity?.urn;
            const datasetName = searchResult?.entity?.name;

            const glossaryTerms = searchResult?.entity?.glossaryTerms?.terms
                ?.map((term) => term?.term?.urn)
                ?.join(', ');

            const glossaryTermsNames = searchResult?.entity?.glossaryTerms?.terms
                ?.map((term) => {
                    const hierarchicalName = term?.term?.hierarchicalName;
                    const termName = term?.term?.properties?.name;
                    return hierarchicalName?.match(/[0-9a-fA-F]{8}-([0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}/) ? termName : hierarchicalName;
                }).join(', ');

            const tags = searchResult?.entity?.globalTags?.tags
                ?.map((tag) => tag?.tag?.urn)
                ?.map((urn) => urn.split(':')[3])
                ?.join(', ');

            const domain = searchResult?.entity?.domain?.domain?.properties?.name || searchResult?.entity?.domain?.domain?.urn.split(':')[3];

            const technical_owner_msids = searchResult?.entity?.ownership?.owners
                .filter((owner) => owner.type === 'TECHNICAL_OWNER')
                ?.map((owner) => owner?.owner?.username || owner?.owner?.name)
                ?.join(', ');

            const business_steward_msids = searchResult?.entity?.ownership?.owners
                .filter((owner) => owner.type === 'BUSINESS_OWNER')
                ?.map((owner) => owner?.owner?.username || owner?.owner?.name)
                ?.join(', ');

            const technical_steward_msids = searchResult?.entity?.ownership?.owners
                .filter((owner) => owner.type === 'DATA_STEWARD')
                ?.map((owner) => owner?.owner?.username || owner?.owner?.name)
                ?.join(', ');

            const description = searchResult?.entity?.unifiedDatasetProperties?.description;
            const displayName = searchResult?.entity?.editableProperties?.name || '';
            const containerName = searchResult?.entity?.container?.properties?.name;
            const containerUrn = searchResult?.entity?.container?.urn;

            let structuredProperties= [];
            if (isStructuredPropertyEnabled) {
                structuredProperties = searchResult?.entity?.structuredProperties?.properties?.map((property) => {
                    const values = property?.values
                        ?.filter((value) => value.stringValue !== undefined || value.numberValue !== undefined)
                        .map((value) => value.stringValue || value.numberValue)
                        .join(', ');
                    return {
                        displayName: `sp_${property?.structuredProperty?.definition?.qualifiedName}`,
                        values: values.length > 0 ? values : null,
                    };
                });
            }

            const enrichmentMode = '';
            const result = [
                containerUrn,
                containerName,
                datasetUrn,
                datasetName,
                enrichmentMode,
                displayName,
                description,
                glossaryTerms,
                glossaryTermsNames,
                technical_owner_msids,
                business_steward_msids,
                technical_steward_msids,
                domain,
                tags,
            ];
            if (structuredProperties ) {
                structuredProperties.forEach(({ displayName, values }) => {
                    if (!datasetEnrichmentHeader.includes(displayName)) {
                        datasetEnrichmentHeader.push(displayName);
                    }
                    const index = datasetEnrichmentHeader.indexOf(displayName);
                    result[index] = values || '';
                });
            }
            return [result];
        });
    return data;
};
  
export const Text = styled.div`
    color: #1b2f41;
    line-height: 24px;
    font-family: 'Arial';
    font-style: normal;
    font-weight: 400;
    font-size: 14px;
`;

export const secureRolesList = (rolesArray: any[]) => {
    const rolesList = [] as ReactNode[];

    rolesArray.map((role) => {
        rolesList.push(
            <li style={{
                verticalAlign: "center",
                margin: "0",
                listStyleType: "disc",
            }}>
                <Text>
                    {role?.properties?.name || role?.displayName} - {role?.properties?.description || role?.description}
                </Text>
            </li>
        );
    });

    return rolesList;
}

export const filterDatasetFieldEnrichmentData = (refetchData, header, isStructuredPropertyEnabled) => {
    datasetFieldEnrichmentHeader = header;
    let data: any[] = [];
    data =
        refetchData?.searchResults
            ?.filter((searchResult) => searchResult?.entity?.type === 'DATASET')
            ?.flatMap((searchResult: any) => {
                const datasetUrn = searchResult?.entity?.urn;
                const datasetName = searchResult?.entity?.name;
                const enrichmentMode = '';
                const unifiedSchemaMetadata = searchResult?.entity?.unifiedSchemaMetadata;

                if (datasetUrn) {
                    const commonData = [datasetUrn];
                    const containerName = searchResult?.entity?.container?.properties?.name;
                    const containerUrn = searchResult?.entity?.container?.urn;
                    if (unifiedSchemaMetadata != null) {
                        if (unifiedSchemaMetadata?.fields?.length > 0) {
                            return unifiedSchemaMetadata?.fields?.map((field) => {
                                const glossaryTerms = field?.glossaryTerms?.terms
                                    ?.map((term) => term?.term?.urn)
                                    ?.join(', ');

                                const glossaryTermsNames = field?.glossaryTerms?.terms
                                    ?.map((term) => {
                                        const hierarchicalName = term?.term?.hierarchicalName;
                                        const termName = term?.term?.properties?.name;
                                        return hierarchicalName?.match(/[0-9a-fA-F]{8}-([0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}/) ? termName : hierarchicalName;
                                    })
                                    ?.join(', ');

                                const tags = field?.globalTags?.tags
                                    ?.map((tag) => tag?.tag?.urn)
                                    .map((urn) => urn.split(':')[3])
                                    ?.join(', ');
                                        
                                let structuredProperties= [];
                                if (isStructuredPropertyEnabled) {
                                    structuredProperties =
                                        field?.schemaFieldEntity?.structuredProperties?.properties?.map(
                                            (property) => {
                                                const values = property?.values
                                                    ?.filter(
                                                        (value) =>
                                                            value.stringValue !== undefined ||
                                                            value.numberValue !== undefined,
                                                    )
                                                    .map((value) => value.stringValue || value.numberValue)
                                                    .join(', ');
                                                return {
                                                    displayName: `sp_${property?.structuredProperty?.definition?.qualifiedName}`,
                                                    values: values.length > 0 ? values : null,
                                                };
                                            },
                                        );
                                }
                                
                                const description = field?.description;
                                const businessLabel = field?.label;
                                const result: string[] = [
                                    containerUrn,
                                    containerName,
                                    ...commonData,
                                    datasetName,
                                    enrichmentMode,
                                    field?.fieldPath,
                                    businessLabel,
                                    description,
                                    tags,
                                    glossaryTerms,
                                    glossaryTermsNames,
                                ];
                                if (structuredProperties) {
                                    structuredProperties.forEach(({ displayName, values }) => {
                                        if (!datasetFieldEnrichmentHeader.includes(displayName)) {
                                            datasetFieldEnrichmentHeader.push(displayName);
                                        }
                                        const index = datasetFieldEnrichmentHeader.indexOf(displayName);
                                        result[index] = values || '';
                                    });
                                }

                                return result;
                            });
                        }
                    }
                    return [
                        [
                            containerUrn,
                            containerName,
                            ...commonData,
                            datasetName,
                            enrichmentMode,
                            '',
                            '',
                            '',
                            '',
                            '',
                            '',
                        ],
                    ];
                }
                return [];
            }) || [];
    return data;
};
  

export const filterDatasetRecordsForSchemaFields = (refetchData) => {
    let data: any[] = [];
    data = refetchData?.searchResults
        ?.filter((searchResult) => searchResult?.entity?.type === 'DATASET')
        ?.flatMap((searchResult: any) => {
            const datasetUrn = searchResult?.entity?.urn;
            const schemaMetadata = searchResult?.entity?.schemaMetadata;
            const editableSchemaMetadata = searchResult?.entity?.editableSchemaMetadata;

            if (datasetUrn) {
                const commonData = [datasetUrn]
                if (schemaMetadata != null) {
                    if (schemaMetadata?.fields?.length > 0) {
                        // Create a Map for all Editable Properties
                        const editableSchemas = new Map();

                        editableSchemaMetadata?.editableSchemaFieldInfo
                            ?.map((event) => {
                                const glossaryTerms = event?.glossaryTerms?.terms
                                    ?.map((term) => term?.term?.urn)
                                    ?.join(', ');

                                const tags = event?.globalTags?.tags
                                    ?.map((tag) => tag?.tag?.urn)
                                    ?.join(', ');

                                if (glossaryTerms != null && glossaryTerms != undefined && glossaryTerms.length > 0) {
                                    editableSchemas.set('GLOSSARY-' + event?.fieldPath, glossaryTerms);
                                }

                                if (tags != null && tags != undefined && tags.length > 0) {
                                    editableSchemas.set('TAG-' + event?.fieldPath, tags);
                                }

                                if (event?.description != null) {
                                    editableSchemas.set('DESCRIPTION-' + event?.fieldPath, event?.description);
                                }

                                if (event?.label != null) {
                                    editableSchemas.set('LABEL-' + event?.fieldPath, event?.label);
                                }
                            })

                        return schemaMetadata?.fields?.map((field) => {
                            let description = field?.description;
                            let businessLabel = field?.label;
                            const editableGlossaryTerms = editableSchemas.get('GLOSSARY-' + field?.fieldPath);
                            const editableTags = editableSchemas.get('TAG-' + field?.fieldPath);

                            let glossaryTerms = field?.glossaryTerms?.terms
                                ?.map((term) => term?.term?.urn)
                                ?.join(', ');

                            let tags = field?.globalTags?.tags
                                ?.map((tag) => tag?.tag?.urn)
                                ?.join(', ');

                            // Checking if Description is available in EditableSchemaMetadata, overwriting with value fetched from SchemaMetadata
                            if (editableSchemas.get('DESCRIPTION-' + field?.fieldPath) != null) {
                                description = editableSchemas.get('DESCRIPTION-' + field?.fieldPath);
                            }

                            // Checking if business label is available in EditableSchemaMetadata, overwriting with value fetched from SchemaMetadata
                            if (editableSchemas.get('LABEL-' + field?.fieldPath) != null) {
                                businessLabel = editableSchemas.get('LABEL-' + field?.fieldPath);
                            }

                            // Concating all glossaries fetched from EditableSchemaMetadata and SchemaMetadata
                            if (glossaryTerms != null && editableGlossaryTerms != null) {
                                editableGlossaryTerms.split(",").map((term) => {
                                    if (!glossaryTerms.includes(term)) {
                                        glossaryTerms = glossaryTerms + ", " + term;
                                    }
                                })
                            } else {
                                if (glossaryTerms == null) {
                                    glossaryTerms = editableGlossaryTerms
                                }
                            }

                            // Concating all tags fetched from EditableSchemaMetadata and SchemaMetadata
                            if (tags != null && editableTags != null) {
                                editableTags.split(",").map((tag) => {
                                    if (!tags.includes(tag)) {
                                        tags = tags + ", " + tag;
                                    }
                                })
                            } else {
                                if (tags == null) {
                                    tags = editableTags
                                }
                            }

                            return [...commonData, field?.fieldPath, glossaryTerms, tags, description, businessLabel];
                        });
                    }
                }
                return [[datasetUrn, 'No Schema metadata found']];
            }
            return [];
        }) || [];
    return data;
}

export const filterLineageRecordsForDataset = (refetchData) => {
    let results: any[] = [];
    results = refetchData?.flatMap((searchResult: any) => {
        let data: any[] = [];
        let datasetsInfo: any[] = [];

        const datasetUrn = searchResult?.entity?.urn;
        // Common data for all the records,i.e. datasetUrn, datasetName, containerUrn, containerName
        const commonData = [
            searchResult?.entity?.container?.urn,
            searchResult?.entity?.container?.properties?.name,
            datasetUrn,
            searchResult?.entity?.name,
        ];

        // Accumulate Upstream Info
        const upstreamsInfo = searchResult?.entity?.upstreams?.relationships?.reduce((dict, upstream) => {
            const upstreamDatasetUrn = upstream?.entity?.urn;
            const upstreamDatasetName = upstream?.entity?.name;
            const upstreamContainerUrn = upstream?.entity?.container?.urn;
            const upstreamContainerName = upstream?.entity?.container?.properties?.name;
            dict[upstreamDatasetUrn] = [
                upstreamContainerUrn,
                upstreamContainerName,
                upstreamDatasetUrn,
                upstreamDatasetName,
                false, // to keep track of whether the record is already added or not
            ];
            return dict;
        }, {});

        // Accumulate all datasets Info
        datasetsInfo = searchResult?.entity?.downstreams?.relationships?.reduce((dict, downstream) => {
            const downstreamDatasetUrn = downstream?.entity?.urn;
            const downstreamDatasetName = downstream?.entity?.name;
            const downstreamContainerUrn = downstream?.entity?.container?.urn;
            const downstreamContainerName = downstream?.entity?.container?.properties?.name;
            dict[downstreamDatasetUrn] = [
                downstreamContainerUrn,
                downstreamContainerName,
                downstreamDatasetUrn,
                downstreamDatasetName,
            ];
            return dict;
        }, {});

        // Append the upstreamsInfo and common data to the datasetsInfo
        datasetsInfo = { ...datasetsInfo, ...upstreamsInfo, [datasetUrn]: commonData };

        // Add Upstream Fine Granined Lineage Info
        const upstreamsFineGrainedLineage = searchResult?.entity?.fineGrainedLineages;
        if (upstreamsFineGrainedLineage) {
            const upstreamsFineGrainedLineageDataList = upstreamsFineGrainedLineage?.flatMap((lineage) => {
                const upstreamAccumulatedData: any[] = [];
                const upstreamsDatasetFieldSet = lineage?.upstreams;
                const downstreamsDatasetFieldSet = lineage?.downstreams;
                const transformOperation = lineage?.transformOperation;
                const upstreamsFineGrainedLineageData = upstreamsDatasetFieldSet?.flatMap((upstream) => {
                    const downstreamAccumulatedData: any[] = [];
                    const upstreamDatasetUrn = upstream?.urn;
                    const downstreamsFineGrainedLineageData = downstreamsDatasetFieldSet
                        ?.filter((downstream) => downstream?.urn === datasetUrn)
                        ?.flatMap((downstream) => {
                            if (Object.keys(upstreamsInfo).includes(upstreamDatasetUrn)) {
                                upstreamsInfo[upstreamDatasetUrn][4] = true;
                            }
                            return [
                                [
                                    ...datasetsInfo[upstreamDatasetUrn].slice(0, 4),
                                    upstream?.path,
                                    ...commonData,
                                    downstream?.path,
                                    transformOperation,
                                ],
                            ];
                        });
                    downstreamAccumulatedData.push(...downstreamsFineGrainedLineageData);
                    return downstreamAccumulatedData || [];
                });
                upstreamAccumulatedData.push(...upstreamsFineGrainedLineageData);
                return upstreamsFineGrainedLineageData || [];
            });
            data.push(...upstreamsFineGrainedLineageDataList);
        }

        // Add Upstream Lineage Info without Column Level Details
        Object.keys(upstreamsInfo).forEach((key) => {
            const upstream = upstreamsInfo[key];
            if (upstream[4] === false) {
                data.push([...upstream.slice(0, 4), '', ...commonData, '', '']);
            }
        });

        // Add Downstream Fine Granined Lineage Info
        searchResult?.entity?.downstreams?.relationships?.forEach((downstream) => {
            const upstreamsFineGrainedLineage = downstream?.entity?.fineGrainedLineages;
            if (upstreamsFineGrainedLineage.length > 0) {
                const downstreamsFineGrainedLineageDataList = upstreamsFineGrainedLineage?.flatMap((lineage) => {
                    const downstreamAccumulatedData: any[] = [];
                    const upstreamsDatasetFieldSet = lineage?.upstreams;
                    const downstreamsDatasetFieldSet = lineage?.downstreams;
                    const transformOperation = lineage?.transformOperation;
                    const downstreamsFineGrainedLineageData = downstreamsDatasetFieldSet?.flatMap((downstream) => {
                        const upstreamAccumulatedData: any[] = [];
                        const downstreamDatasetUrn = downstream?.urn;
                        const upstreamsFineGrainedLineageData = upstreamsDatasetFieldSet
                            ?.filter((upstream) => upstream?.urn === datasetUrn)
                            ?.flatMap((upstream) => {
                                return [
                                    [
                                        ...commonData,
                                        upstream?.path,
                                        ...datasetsInfo[downstreamDatasetUrn].slice(0, 4),
                                        downstream?.path,
                                        transformOperation,
                                    ],
                                ];
                            });
                        upstreamAccumulatedData.push(...upstreamsFineGrainedLineageData);
                        return upstreamAccumulatedData || [];
                    });
                    downstreamAccumulatedData.push(...downstreamsFineGrainedLineageData);
                    return downstreamAccumulatedData || [];
                });
                data.push(...downstreamsFineGrainedLineageDataList);
            } else {
                data.push([...commonData, '', ...datasetsInfo[downstream?.entity?.urn].slice(0,4), '', '']);
            }
        });
        return data || [];
    });

    // Remove duplicates present in the results array
    return Array.from(new Set(results.map((item) => JSON.stringify(item)))).map((item) => JSON.parse(item)) || [];
};

export const filterJoinRecordsForDataset = (refetchData) => {
    let results: any[] = [];

    results = refetchData?.flatMap((searchResult: any) => {
        let data: any[] = [];

        const joinInfo = searchResult?.entity?.erModelRelationships?.relationships?.flatMap((join) => {
            // Get the join level info
            const joinUrn = join?.entity?.urn;
            const joinName = join?.entity?.properties?.name;
            const joinDisplayName = join?.entity?.editableProperties?.name;
            const joinDescription = join?.entity?.editableProperties?.description;
            const cardinality = join?.entity?.properties?.cardinality;

            // Get Source Dataset Info
            const sourceDatasetUrn = join?.entity?.properties?.source?.urn;
            const sourceDatasetName = join?.entity?.properties?.source?.name;
            const sourceContainerUrn = join?.entity?.properties?.source?.container?.urn;
            const sourceContainerName = join?.entity?.properties?.source?.container?.properties?.name;

            // Get Destination Dataset Info
            const destinationDatasetUrn = join?.entity?.properties?.destination?.urn;
            const destinationDatasetName = join?.entity?.properties?.destination?.name;
            const destinationContainerUrn = join?.entity?.properties?.destination?.container?.urn;
            const destinationContainerName = join?.entity?.properties?.destination?.container?.properties?.name;

            // Retrive the relationship field mappings
            const relationshipFieldMapping = join?.entity?.properties?.relationshipFieldMappings;

            // Get Ownership Info and segregate based on the type and store it as comma separated string
            const ownership = join?.entity?.ownership?.owners;
            const technicalOwner = ownership
                ?.filter((owner) => owner.type === 'TECHNICAL_OWNER')
                ?.map((owner) => owner?.owner?.username || owner?.owner?.name)
                ?.join(', ');
            const businessOwner = ownership
                ?.filter((owner) => owner.type === 'BUSINESS_OWNER')
                ?.map((owner) => owner?.owner?.username || owner?.owner?.name)
                ?.join(', ');
            const dataSteward = ownership
                ?.filter((owner) => owner.type === 'DATA_STEWARD')
                ?.map((owner) => owner?.owner?.username || owner?.owner?.name)
                ?.join(', ');

            // Store the join info in the required format
            // Relationship Field Mapping is an array of objects, so we need to iterate over it and store it in different rows
            const joinData = relationshipFieldMapping?.flatMap((mapping) => {
                const sourceField = mapping?.sourceField;
                const destinationField = mapping?.destinationField;
                return [
                    [
                        sourceContainerUrn,
                        sourceContainerName,
                        sourceDatasetUrn,
                        sourceDatasetName,
                        sourceField,
                        destinationContainerUrn,
                        destinationContainerName,
                        destinationDatasetUrn,
                        destinationDatasetName,
                        destinationField,
                        cardinality,
                        joinName,
                        joinDisplayName,
                        joinDescription,
                        technicalOwner,
                        businessOwner,
                        dataSteward,
                    ],
                ];
            });
            return joinData || [];
        });
        data.push(...joinInfo);
        return data || [];
    });

    return results || [];
};

export const isCurrentUserDAGAdmin = (userUrn, identityData) => {
    return identityData?.members.some((member) => {
        return member?.user?.urn === userUrn && member?.role === AccessRole.Admin && member?.status === AccessStatus.Approved
    })
}

export const getEntityData = (refetchData, dataType, header?:any, isStructuredPropertyEnabled=false) => {
    let data: any[] = [];

    if (dataType === 'DATASET_ENRICHMENT') {
        return filterDatasetEnrichmentData(refetchData, header, isStructuredPropertyEnabled);
    }

    if (dataType === 'DATASET_FIELD_ENRICHMENT') {
        return filterDatasetFieldEnrichmentData(refetchData, header, isStructuredPropertyEnabled);
    }

    if (dataType === 'LINEAGE_ENRICHMENT') {
        return filterLineageRecordsForDataset(refetchData);
    }

    if (dataType === 'DATASET') {
        data = filterDatasetRecordsForSchemaFields(refetchData)
        return data
    }

    if (dataType === 'JOIN_ENRICHMENT') {
        return filterJoinRecordsForDataset(refetchData);
    }

    const isDataProduct = dataType === 'DATA_PRODUCT' || false;
    data = refetchData?.searchResults
        ?.filter((searchResult) => searchResult?.entity?.type === 'DATASET')
        ?.flatMap((searchResult: any) => {
            const datasetUrn = searchResult?.entity?.urn;
            const relationshipsOriginal = searchResult?.entity?.incoming?.relationships
                ?.filter(
                    (relation) => relation?.type === (dataType === 'DATA_PRODUCT' ? 'Registers' : 'Subscribes'),
                )
                ?.map((entity) => entity?.entity);
            const relationships = isDataProduct
                ? relationshipsOriginal?.filter(
                    (entity) =>
                        entity?.properties?.productStatus === 'PUBLISHED' &&
                        entity?.properties?.productAccess === 'PUBLIC' &&
                        entity?.properties?.latestVersion === true,
                )
                : relationshipsOriginal;
            if (datasetUrn) {
                if (relationships && relationships.length > 0) {
                    return relationships.map((entity) => {
                        const commonData = [datasetUrn, entity?.urn, entity?.name];
                        if (isDataProduct) {
                            const ownersSet = new Set(
                                entity?.ownership?.owners?.map((owner) => owner?.owner?.info?.displayName),
                            );
                            const owners = Array.from(ownersSet)?.join(', ');
                            return [...commonData, owners];
                        } else {
                            const membersSet = new Set(
                                entity?.hcdpIdentity?.members?.map((member) => member?.user?.info?.displayName),
                            );
                            const members = Array.from(membersSet)?.join(', ');
                            return [...commonData, members];
                        }
                    });
                }
                return [[datasetUrn, isDataProduct ? 'No Data Product Associated' : 'No Subscription Associated', '', '']];
            }
            return [];
        }) || [];
    return data;
};

export const filterPublishedEntities = (result: SearchResultInterface): boolean => {
    if (result.entity.type === EntityType.DataProduct) {
        const productsData = result.entity as DataProduct;
        return (
            productsData.properties?.productStatus === ProductStatus.Published &&
            productsData?.properties?.productAccess === ProductAccess.Public &&
            productsData?.properties?.latestVersion === true
        );
    } else if (result.entity.type === EntityType.DataAsset) {
        const dataAssetsData = result.entity as DataAsset;
        return (
            dataAssetsData.properties?.dataAssetStatus === DataAssetStatus.Published
        );
    } else if (result.entity.type === EntityType.DfSubscription) {
        const dfSubscription = result.entity as DfSubscription;
        return (
            dfSubscription.dfSubscriptionMVP?.status === SubscriptionStatus.Active
        );
    }
    return true;
};

function isSubscriptionEnabledForPlatformInstance(platformInstance) {
    if (platformInstance?.properties?.enableSubscription) {
        return platformInstance?.properties?.enableSubscription;
    }
    return false;
}

export function getProdModalitiesWithDatasets(rawProduct) {
    return rawProduct?.modalities?.modalities?.map((modality) => ({
        instance: modality?.platformInstance?.instanceId ||
            modality?.platform.properties?.displayName ||
            modality?.platform?.name ||
            '',
        platform: modality?.platform.properties?.displayName || modality?.platform?.name || '',
        platformUrn: modality?.platform.urn,
        instanceUrn: modality?.platformInstance?.urn,
        isSubscriptionEnabled: isSubscriptionEnabledForPlatformInstance(modality?.platformInstance) || false,
        datasets: modality?.datasets,
        roles: modality?.roles,
    }))
};

export function getModalFilter(prodModalities) {
    let modalityFilter = {} as any;
    let modalities;
    modalities = prodModalities.filter(
        ({ instanceUrn, platformUrn }, index, modal) =>
            modal.findIndex((key) => instanceUrn === key.instanceUrn && platformUrn === key.platformUrn) ===
            index,
    );
    modalityFilter = {
        instance: modalities[0]?.instance || modalities[0]?.platform,
        platform: modalities[0]?.platform,
        platformUrn: modalities[0]?.platformUrn,
        instanceUrn: modalities[0]?.instanceUrn,
        isSubscriptionEnabled: modalities[0]?.isSubscriptionEnabled || false,
        roles: modalities[0]?.roles,
    };
    return {
        modalities: modalities,
        modalityFilter: modalityFilter
    };
};

export function getModalityInstance(modalities) {
    let uniqueModality = modalities?.filter(
        ({ platform }, index, modal) => modal.findIndex((key) => platform === key.platform) === index,
    );
    return (uniqueModality?.map((obj) => ({
        value: obj?.platform || '',
        label: obj?.platform || '',
        options: modalities
            ?.filter((modality) => modality?.platform === obj?.platform)
            ?.map((mod) => {
                const { datasets, ...modWithoutDatasets } = mod ?? {};
                return {
                    value: JSON.stringify(modWithoutDatasets),
                    label: `${mod?.platform} - ${mod?.instance}`,
                };
            }),
    })));
};

export function getDefinedInstances(selectedModalityObj, uniqueModalities) {
    const definedInstances: string[] = [];
    if (!selectedModalityObj?.instanceUrn) {
        uniqueModalities?.filter((modality) => {
            modality.options.filter((option) => {
                JSON.parse(option.value).instanceUrn ? definedInstances.push(JSON.parse(option.value).instanceUrn) : null
            })
        })
    }
    return definedInstances;
}

export function GetChildDomains(domains, entityRegistry) {
    let domainList: any[] = [];
    domains && domains?.forEach((domain) => {
        if (domain?.domain?.parentDomains && domain?.domain?.parentDomains?.count > 0) {
            domainList.push(JSON.stringify({
                displayName: domain?.domain?.parentDomains && domain?.domain?.parentDomains?.count > 0
                    ? entityRegistry.getDisplayName(EntityType.Domain, domain?.domain?.parentDomains?.domains[0])
                        .concat(' - ')
                        .concat(domain?.domain?.properties?.name || '')
                    : domain?.domain?.properties?.name || '',
                type: EntityType.Domain,
                urn: domain?.domain?.urn,
                parentDomains: domain?.domain?.parentDomains,
            }));
        }
    });
    return domainList;
};

const renderDomainName = (domain, isObj) => {
    return !isObj ? domain?.displayName : JSON.parse(domain)?.displayName;
}

export const GetDomainSubDomains = (domainValue): JSX.Element => {
    const isObj = isObject(domainValue)
    const domains = isObj ? domainValue : JSON.parse(domainValue);
    if (domainValue?.length === 0) {
        return <></>;
    }
    return (
        <ol>
            {domains?.map((domain) => (
                <li key={renderDomainName(domain, isObj)}>{renderDomainName(domain, isObj)}</li>
            ))}
        </ol>
    );
};

export const GetDomainUrns = (value) => {
    const isObj = isObject(value);
    const domainSubDomains = isObj ? value : JSON.parse(value);
    let domainUrns: any[] = [];
    domainSubDomains?.forEach((domain) => {
        domainUrns.push({
            urn: !isObj ? domain?.urn : JSON.parse(domain)?.urn,
        });
        const parentDomains = !isObj ? domain?.parentDomains : JSON.parse(domain)?.parentDomains;
        if (parentDomains) {
            parentDomains?.domains?.forEach((parentDomain) => {
                const parentUrn = parentDomain?.urn;
                if (!domainUrns?.find((domainUrn) => domainUrn.urn === parentUrn)) {
                    domainUrns.push({
                        urn: parentUrn,
                    });
                }
            });
        }
    });
    return domainUrns;
};

// permissible length for DAG Name
const MAX_DAG_NAME_LENGTH = 40;
const MIN_DAG_NAME_LENGTH = 7;

export const getDagInputRules = {
    dagName: [
        {
            validator: (_, value) => {
                let validationError;

                // check if Access Group Name is empty
                if (!validationError && !value) {
                    validationError = 'Access Group Name is required.';
                }

                // check if DAG Name contains capital letters or special characters
                if (!validationError && value && /^[a-z-][a-z0-9-]*$/.test(value) === false) {
                    validationError = 'Access Group Name cannot contain upper-case or special characters except dashes, or start with an integer.';
                }

                // check if Access Group Name is between permissible length
                if (!validationError && (value?.trim().length > MAX_DAG_NAME_LENGTH || value?.trim().length < MIN_DAG_NAME_LENGTH)) {
                    validationError = "Access Group Name must be between " + MIN_DAG_NAME_LENGTH + " and " + MAX_DAG_NAME_LENGTH + " characters.";
                }

                // if no validation errors found, enable the Next button
                if (!validationError) {
                    return Promise.resolve();
                }
                return Promise.reject(new Error(validationError));

            }
        }
    ],
};


export const allowedSubscriptions = ['SNOWFLAKE', 'KAFKA'];

export const serviceAccountTypes = ['G', 'N', 'A'];

export const countryListAlpha2 = {
    "AL": "Albania",
    "DZ": "Algeria",
    "AS": "American Samoa",
    "AD": "Andorra",
    "AO": "Angola",
    "AI": "Anguilla",
    "AQ": "Antarctica",
    "AG": "Antigua and Barbuda",
    "AR": "Argentina",
    "AM": "Armenia",
    "AW": "Aruba",
    "AU": "Australia",
    "AT": "Austria",
    "AZ": "Azerbaijan",
    "BS": "Bahamas",
    "BH": "Bahrain",
    "BD": "Bangladesh",
    "BB": "Barbados",
    "BY": "Belarus",
    "BE": "Belgium",
    "BZ": "Belize",
    "BJ": "Benin",
    "BM": "Bermuda",
    "BT": "Bhutan",
    "BO": "Bolivia",
    "BQ": "Bonaire, Sint Eustatius and Saba",
    "BA": "Bosnia and Herzegovina",
    "BW": "Botswana",
    "BV": "Bouvet Island",
    "BR": "Brazil",
    "IO": "British Indian Ocean Territory",
    "BN": "Brunei Darussalam",
    "BG": "Bulgaria",
    "BF": "Burkina Faso",
    "BI": "Burundi",
    "CV": "Cabo Verde",
    "KH": "Cambodia",
    "CM": "Cameroon",
    "CA": "Canada",
    "KY": "Cayman Islands",
    "CF": "Central African Republic",
    "TD": "Chad",
    "CL": "Chile",
    "CN": "China",
    "CX": "Christmas Island",
    "CC": "Cocos (Keeling) Islands",
    "CO": "Colombia",
    "KM": "Comoros",
    "CD": "Congo",
    "CG": "Congo",
    "CK": "Cook Islands",
    "CR": "Costa Rica",
    "HR": "Croatia",
    "CU": "Cuba",
    "CW": "Curaçao",
    "CY": "Cyprus",
    "CZ": "Czechia",
    "CI": "Côte d'Ivoire",
    "DK": "Denmark",
    "DJ": "Djibouti",
    "DM": "Dominica",
    "DO": "Dominican Republic",
    "EC": "Ecuador",
    "EG": "Egypt",
    "SV": "El Salvador",
    "GQ": "Equatorial Guinea",
    "ER": "Eritrea",
    "EE": "Estonia",
    "SZ": "Eswatini",
    "ET": "Ethiopia",
    "FK": "Falkland Islands [Malvinas]",
    "FO": "Faroe Islands",
    "FJ": "Fiji",
    "FI": "Finland",
    "FR": "France",
    "GF": "French Guiana",
    "PF": "French Polynesia",
    "TF": "French Southern Territories",
    "GA": "Gabon",
    "GM": "Gambia",
    "GE": "Georgia",
    "DE": "Germany",
    "GH": "Ghana",
    "GI": "Gibraltar",
    "GR": "Greece",
    "GL": "Greenland",
    "GD": "Grenada",
    "GP": "Guadeloupe",
    "GU": "Guam",
    "GT": "Guatemala",
    "GG": "Guernsey",
    "GN": "Guinea",
    "GW": "Guinea-Bissau",
    "GY": "Guyana",
    "HT": "Haiti",
    "HM": "Heard Island and McDonald Islands",
    "VA": "Holy See",
    "HN": "Honduras",
    "HK": "Hong Kong",
    "HU": "Hungary",
    "IS": "Iceland",
    "IN": "India",
    "ID": "Indonesia",
    "IR": "Iran (Islamic Republic of)",
    "IQ": "Iraq",
    "IE": "Ireland",
    "IM": "Isle of Man",
    "IL": "Israel",
    "IT": "Italy",
    "JM": "Jamaica",
    "JP": "Japan",
    "JE": "Jersey",
    "JO": "Jordan",
    "KZ": "Kazakhstan",
    "KE": "Kenya",
    "KI": "Kiribati",
    "KP": "Korea (the Democratic People's Republic of)",
    "KR": "Korea (the Republic of)",
    "KW": "Kuwait",
    "KG": "Kyrgyzstan",
    "LA": "Lao People's Democratic Republic",
    "LV": "Latvia",
    "LB": "Lebanon",
    "LS": "Lesotho",
    "LR": "Liberia",
    "LY": "Libya",
    "LI": "Liechtenstein",
    "LT": "Lithuania",
    "LU": "Luxembourg",
    "MO": "Macao",
    "MG": "Madagascar",
    "MW": "Malawi",
    "MY": "Malaysia",
    "MV": "Maldives",
    "ML": "Mali",
    "MT": "Malta",
    "MH": "Marshall Islands",
    "MQ": "Martinique",
    "MR": "Mauritania",
    "MU": "Mauritius",
    "YT": "Mayotte",
    "MX": "Mexico",
    "FM": "Micronesia (Federated States of)",
    "MD": "Moldova (the Republic of)",
    "MC": "Monaco",
    "MN": "Mongolia",
    "ME": "Montenegro",
    "MS": "Montserrat",
    "MA": "Morocco",
    "MZ": "Mozambique",
    "MM": "Myanmar",
    "NA": "Namibia",
    "NR": "Nauru",
    "NP": "Nepal",
    "NL": "Netherlands",
    "NC": "New Caledonia",
    "NZ": "New Zealand",
    "NI": "Nicaragua",
    "NE": "Niger",
    "NG": "Nigeria",
    "NU": "Niue",
    "NF": "Norfolk Island",
    "MP": "Northern Mariana Islands",
    "NO": "Norway",
    "OM": "Oman",
    "PK": "Pakistan",
    "PW": "Palau",
    "PS": "Palestine, State of",
    "PA": "Panama",
    "PG": "Papua New Guinea",
    "PY": "Paraguay",
    "PE": "Peru",
    "PH": "Philippines",
    "PN": "Pitcairn",
    "PL": "Poland",
    "PT": "Portugal",
    "PR": "Puerto Rico",
    "QA": "Qatar",
    "MK": "Republic of North Macedonia",
    "RO": "Romania",
    "RU": "Russian Federation",
    "RW": "Rwanda",
    "RE": "Réunion",
    "BL": "Saint Barthélemy",
    "SH": "Saint Helena, Ascension and Tristan da Cunha",
    "KN": "Saint Kitts and Nevis",
    "LC": "Saint Lucia",
    "MF": "Saint Martin (French part)",
    "PM": "Saint Pierre and Miquelon",
    "VC": "Saint Vincent and the Grenadines",
    "WS": "Samoa",
    "SM": "San Marino",
    "ST": "Sao Tome and Principe",
    "SA": "Saudi Arabia",
    "SN": "Senegal",
    "RS": "Serbia",
    "SC": "Seychelles",
    "SL": "Sierra Leone",
    "SG": "Singapore",
    "SX": "Sint Maarten (Dutch part)",
    "SK": "Slovakia",
    "SI": "Slovenia",
    "SB": "Solomon Islands",
    "SO": "Somalia",
    "ZA": "South Africa",
    "GS": "South Georgia and the South Sandwich Islands",
    "SS": "South Sudan",
    "ES": "Spain",
    "LK": "Sri Lanka",
    "SD": "Sudan",
    "SR": "Suriname",
    "SJ": "Svalbard and Jan Mayen",
    "SE": "Sweden",
    "CH": "Switzerland",
    "SY": "Syrian Arab Republic",
    "TW": "Taiwan",
    "TJ": "Tajikistan",
    "TZ": "Tanzania, United Republic of",
    "TH": "Thailand",
    "TL": "Timor-Leste",
    "TG": "Togo",
    "TK": "Tokelau",
    "TO": "Tonga",
    "TT": "Trinidad and Tobago",
    "TN": "Tunisia",
    "TR": "Turkey",
    "TM": "Turkmenistan",
    "TC": "Turks and Caicos Islands",
    "TV": "Tuvalu",
    "UG": "Uganda",
    "UA": "Ukraine",
    "AE": "United Arab Emirates",
    "GB": "United Kingdom",
    "UM": "United States Minor Outlying Islands",
    "US": "USA",
    "UY": "Uruguay",
    "UZ": "Uzbekistan",
    "VU": "Vanuatu",
    "VE": "Venezuela (Bolivarian Republic of)",
    "VN": "Viet Nam",
    "VG": "Virgin Islands (British)",
    "VI": "Virgin Islands (U.S.)",
    "WF": "Wallis and Futuna",
    "EH": "Western Sahara",
    "YE": "Yemen",
    "ZM": "Zambia",
    "ZW": "Zimbabwe",
    "AX": "Åland Islands"
};
export const defaultMarkdownValue = "{\"sections\": {\"Overview\": \"\", \"Business Value Proposition / Justification\": \"\", \"Current Business Use cases\": \"\", \"Architecture\": \"\", \"Source System of Record\": \"\", \"Access Guide\": \"\", \"Data Freshness\": \"\", \"Support Process / Feedback\": \"\", \"Useful Links\": \"\", \"Additional Documentation\": \"\"}}"

export const defaultDataAssetMarkdownValue = "{\"sections\": {\"Overview\": \"\", \"Business Value/Usage\": \"\", \"Advantages\": \"\", \"Home Page Link\": \"\", \"Data Dictionary Link\": \"\", \"Source Systems / Lineage\": \"\", \"Data Access and Use\": \"\", \"Data Limitations\": \"\", \"History (Time Period)\": \"\", \"Data Freshness\": \"\", \"Volume/# of lives\": \"\", \"Other Useful Links\": \"\", \"Support Process / Feedback\": \"\"}}"

export const dataProductItempProps = [
    { title: 'Overview' },
    { title: "Business Value Proposition / Justification" },
    { title: "Current Business Use cases" },
    { title: "Architecture" },
    { title: "Source System of Record" },
    { title: "Access Guide" },
    { title: "Data Freshness" },
    { title: "Support Process / Feedback" },
    { title: "Useful Links" },
    { title: "Additional Documentation" }
] 

export const dataAssetItempProps =[
    { title: 'Overview' },
    { title: 'Business Value/Usage' },
    { title: 'Advantages' },
    { title: 'Home Page Link' },
    { title: "Data Dictionary Link" },
    { title: "Source Systems / Lineage" },
    { title: "Data Access and Use" },
    { title: "Data Limitations" },
    { title: "History (Time Period)" },
    { title: "Data Freshness" },
    { title: "Volume/# of lives" },
    { title: "Other Useful Links", },
    { title: "Support Process / Feedback", }
]

export const DownloadStyledSpan = styled.span<{ weight: number, lineHeight?: any }>`
    font-size: 14px;
    font-weight: ${(props) => (props.weight)};
    line-height: ${(props) => (props.lineHeight)};
`;

export const schemaFieldsHeader = ['Resource', 'Sub Resource', 'Glossary Terms', 'Tags', 'Description', 'Business Label'];
export const productFieldsHeader = ['Dataset Urn', 'Product Urn', 'Product Name', 'Product Owners'];
export const subscriptionFieldsHeader = ['Dataset Urn', 'Subscription Urn', 'Subscription Name', 'Identity Members'];
export let datasetEnrichmentHeader = [
    'dataset_container_urn',
    'dataset_container_name',
    'dataset_urn',
    'dataset_name',
    'enrichment_mode',
    'dataset_business_name',
    'dataset_description',
    'dataset_glossary_term_urns',
    'dataset_glossary_term_names',
    'dataset_technical_owner_msids',
    'dataset_business_steward_msids',
    'dataset_technical_steward_msids',
    'dataset_package_name',
    'dataset_global_tags',
];
export let datasetFieldEnrichmentHeader = [
    'dataset_container_urn',
    'dataset_container_name',
    'dataset_urn',
    'dataset_name',
    'enrichment_mode',
    'dataset_field_name',
    'dataset_field_business_name',
    'dataset_field_description',
    'dataset_field_tags',
    'dataset_field_glossary_term_urns',
    'dataset_field_glossary_term_names',
];

export const lineageEnrichmentHeader = [
    'upstream_container_urn',
    'upstream_container_name',
    'upstream_dataset_urn',
    'upstream_dataset_name',
    'upstream_column_name',
    'downstream_container_urn',
    'downstream_container_name',
    'downstream_dataset_urn',
    'downstream_dataset_name',
    'downstream_column_name',
    'transformation_logic',
];
export const joinEnrichmentHeader = [
    'source_container_urn',
    'source_container_name',
    'source_dataset_urn',
    'source_dataset_name',
    'source_dataset_column_name',
    'destination_container_urn',
    'destination_container_name',
    'destination_dataset_urn',
    'destination_dataset_name',
    'destination_dataset_column_name',
    'cardinality',
    'join_name',
    'join_display_name',
    'description',
    'join_technical_owner_msids',
    'join_business_owner_msids',
    'join_technical_steward_msids',
];

export const filtersToExclude = ['productAccess', 'productStatus', 'latestVersion', 'dataAssetStatus', 'subscriptionStatus']

type HandledFailedEntityLoadProps = {
    error: any;
    exists: boolean;
    entityType: string;
};

// Handle Failed Entity Load and display error message
export const HandleFailedEntityLoad = ({
    error,
    exists,
    entityType,
}: HandledFailedEntityLoadProps): JSX.Element | null => {
    // if there is an error, display error message
    if (error) {
        const failedMessage = 'Entity failed to load';
        const message = error?.message
            ? `${failedMessage} - ${error.message}`
            : failedMessage;

        return (
            <>
                <Alert type="error" message={message} />
                <Result
                    status="warning"
                    title={`There was an error retrieving the ${entityType?.toLocaleLowerCase()}.`}
                />
            </>
        );
    }

    // if entity does not exist, display non-existent entity page
    if (!exists) {
        return <NonExistentEntityPage />;
    }
    return null;
};

export const groupLinkedResources = (linkedResources: LinkedResourceRec[]) => {
    const linkedResourceInput: LinkedResourceInput[] = [];

    const linkedResourceMap = new Map<string, LinkedResourceInput>();
    linkedResources.map((linkedResource) => {
        const piObj = isJsonString(linkedResource?.platformInstance) ? JSON.parse(linkedResource?.platformInstance) : linkedResource?.platformInstance;
        const pObj = isJsonString(linkedResource?.platform) ? JSON.parse(linkedResource?.platform) : linkedResource?.platform;

        if (linkedResourceMap[piObj?.urn] !== undefined) {
            linkedResourceMap.set(
                piObj?.urn,
                {
                    platformInstance: {
                        platform: pObj?.urn,
                        instance: piObj?.urn,
                    },
                    resources: [
                        linkedResource?.linkedResource
                    ],
                } as LinkedResourceInput);
        } else {
            const existingResources = linkedResourceMap.get(piObj?.urn)?.resources || [];
            linkedResourceMap.set(
                piObj?.urn,
                {
                    platformInstance: {
                        platform: pObj?.urn,
                        instance: piObj?.urn,
                    },
                    resources: [
                        ...existingResources,
                        linkedResource?.linkedResource
                    ],
                } as LinkedResourceInput);
        }
    });

    linkedResourceMap.forEach((value) => linkedResourceInput.push(value));
    return linkedResourceInput;
};

export const getKeyValue = (domainSetting, key) => {
    return domainSetting
        ?.filter((keyValue) => keyValue?.key === key)
        ?.map((keyValue) => keyValue?.value)
        ?.at(0);
}

export const getKeyForDomain = (domainSettings, domain, key) => {
    return domainSettings
        ?.filter((domainSetting) => getKeyValue(domainSetting, 'domain') === domain)
        ?.map((domainSetting) => getKeyValue(domainSetting, key))
        ?.at(0);
}

export const groupByN = (inputList, n) => {
    return inputList.flat().reduce((accum, element, index) => {
        return (index % n ? accum[accum.length - 1].push(element) : accum.push([element])) && accum;
    }, []);
};

export const isSafariBrowser = () => {
    const ua = navigator.userAgent;
    return /^((?!chrome|android).)*safari/i.test(ua);
}

export const canOpenPopup = (url: string): boolean => {
    try {
        const newWindow = window.open(url, '_blank');
        if (!newWindow || newWindow.closed || typeof newWindow.closed === 'undefined') {
            return false;
        } else {
            newWindow.close();
            return true;
        }
    } catch (_) {
        return false;
    }
};

export const IFrameWrapper = ({ src, isMosaic = false, width = '500px' }: { src: string; isMosaic: boolean; width: string }) => {
    const [iframeHeight, setIframeHeight] = React.useState<number>(1000);
    const [isPopupEnabled, setIsPopupEnabled] = React.useState<boolean>(true);

    React.useEffect(() => {
        const onMessageReceived = (event: MessageEvent) => {
            // Validate the origin of the message
            if (event.origin !== 'https://mosaic.hcp.uhg.com' && event.origin !== 'https://mosaic-dev.hcp.uhg.com') {
                return;
            }

            // Ensure the event data is an object and contains the expected entity
            // Refer: https://github.com/optum-eeps/mosaic/blob/main/src/components/iframe/use-post-message.jsx#L33
            if (typeof event.data !== 'object' || event.data === null || event.data?.entity !== 'mosaic') return;

            // Extract the height from the message data and update the iframe height if valid
            // Refer: https://github.com/optum-eeps/mosaic/blob/main/src/components/iframe/auto-increase-height.jsx#L37
            const newHeight = event.data?.height ?? null;
            if (newHeight) setIframeHeight(newHeight + 2);
        };
        // Attach the event listener for postMessage events
        if (typeof window !== 'undefined') {
            window.addEventListener('message', onMessageReceived);
        }

        // Cleanup the event listener when the component is unmounted
        return () => {
            if (typeof window !== 'undefined') {
                window.removeEventListener('message', onMessageReceived);
            }
        };
    }, []);

    React.useEffect(() => {
        if (isSafariBrowser() && isMosaic) {
            // Timeout is required, as Safari popup blocker is not triggered immediately
            setTimeout(() => {
                setIsPopupEnabled(canOpenPopup(src));
            }, 1000);
        }
    }, [src]);

    return isPopupEnabled ? (
        <div>
            <iframe
                id="iframeWrapper"
                src={isMosaic ? updateMosaicUrl(src) : src}
                frameBorder="0"
                style={{ width, height: iframeHeight }}
                allow="clipboard-write"
                sandbox="allow-same-origin allow-scripts allow-downloads allow-popups allow-popups-to-escape-sandbox"
            ></iframe>
        </div>
    ) : (
        <Alert
            message={
                <div style={{ marginLeft: '10px' }}>
                    <>To access the embedded report, ensure that pop-ups are enabled in your Safari browser.</>
                    <br />
                    <>
                        <a
                            href="https://support.apple.com/en-lb/guide/safari/sfri40696/mac"
                            style={{ color: '#0066F5' }}
                            target="_blank"
                        >
                            This article
                        </a>{' '}
                        provides instructions on how to do this.
                    </>
                </div>
            }
            type="warning"
            showIcon
        />
    );
};

const updateMosaicUrl = (url: string): string => {
    try {
        const parsedUrl = new URL(url);
        if (!parsedUrl.searchParams.has('hideNavigation')) {
            parsedUrl.searchParams.set('hideNavigation', 'true');
        }
        if (!parsedUrl.searchParams.has('isReport')) {
            parsedUrl.searchParams.set('isReport', 'true');
        }
        if (!parsedUrl.searchParams.has('autozoom')) {
            parsedUrl.searchParams.set('autozoom', 'true');
        }
        return parsedUrl.toString();
    } catch (error) {
        return url;
    }
};

export function prepareProductsResultForCartData(allDataProducts){
    return allDataProducts?.searchAcrossEntities?.searchResults?.map((result) => {
        if (result.entity?.type === 'DATA_PRODUCT') {
            const dataProduct = result?.entity as DataProduct;
            const stitchedDataProduct = {
                urn: dataProduct?.urn,
                name: dataProduct?.name,
                properties: {
                    productName: dataProduct?.properties?.productName || '',
                    briefDescription: dataProduct?.properties?.briefDescription || '',
                    uniqueId: dataProduct?.properties?.uniqueId || '',
                    productVersion: dataProduct?.properties?.productVersion || '',
                },
                modalities: dataProduct?.modalities || [],
            };
            return stitchedDataProduct;
        }
    });
};

export const getPlatformInstanceFilters = (tableData) => {
    const platformInstances =
        tableData &&
        tableData
            ?.map(
                (rec) =>
                    rec?.modalities &&
                    rec?.modalities?.map((modality) => {
                        return {
                            platformInstanceId: (modality as DataProductModality)?.platformInstance?.instanceId,
                            platform: (modality as DataProductModality)?.platform,
                        };
                    }),
            )
            .flat();
    const uniquePlatformInstances =
        platformInstances &&
        platformInstances
            ?.filter(
                (e, i) =>
                    platformInstances?.findIndex((a) => a?.platformInstanceId === e?.platformInstanceId) === i,
            )
            .flat();
    const platformInstanceFilter: ColumnFilterItem[] =
        uniquePlatformInstances?.map((platformInstance) => ({
            text:
                platformInstance?.platform?.properties?.displayName
                    ?.concat(' - ')
                    ?.concat(platformInstance?.platformInstanceId || '') || '',
            value: platformInstance?.platformInstanceId || '',
        })) || [];
    return platformInstanceFilter;
};

export const platformInstanceEditColumns = [
    {
        dataIndex: 'label',
        key: 'key',
        render: (text, record) => (
            <span
                style={{
                    color: (!JSON.parse(record?.value)?.isSubscriptionEnabled || record?.isActiveInstance)
                        ? 'var(--character-secondary-45, rgba(0, 0, 0, 0.45))'
                        : 'inherit',
                    pointerEvents: (!JSON.parse(record?.value)?.isSubscriptionEnabled || record?.isActiveInstance) ? 'none' : 'auto',
                    cursor: (!JSON.parse(record?.value)?.isSubscriptionEnabled || record?.isActiveInstance) ? 'not-allowed' : 'pointer',
                }}
            >
                {text}
            </span>
        ),
    },
];

export function prepareDataForPlatformInstanceEdit(urn, productsAndModalities) {
    const selectedData = productsAndModalities?.filter((item) => item?.key === urn) || [];
    const modalitiesWithDatasets = getProdModalitiesWithDatasets(selectedData[0]);
    let modalityInstance;
    if (modalitiesWithDatasets) {
        const { modalities, modalityFilter } = getModalFilter(modalitiesWithDatasets);
        modalityInstance = getModalityInstance(modalities);
    }
    return modalityInstance;
}

export const fetchDataAccessGroupId = (dag) => {
    const ifdagObjPresent = isJsonString(dag);
    const dagId = ifdagObjPresent ? (JSON.parse(dag).dataAccessGroupId as DataAccessGroupType) : '';
    return dagId;
};

export const isMeshCertificationInScopeFromRaw = (dataProduct) => {
    return dataProduct?.modalities?.modalities?.some?.(
        (modality) => modality?.platformInstance?.properties?.meshCertificationInScope
    );
};

export const isMeshCertificationInScope = (datasets) => {
    try {
        return datasets?.some((dataset) => {
            if(JSON.parse(dataset)?.meshCertificationInScope) {
                return true;
            }
        });
    } catch (e) {
        return false;
    }
};

export const MESH_CERTIFICATION_URN = "urn:li:optumCertification:mesh-certification";

export const NODES_TO_HIDE_DATA_PRODUCT = ['Data Platform Glossary', 'Data Management Tools', 'Contract Restriction Repositories', 'Standard Identifiers', 'Mesh Certification Levels'];
export const NODES_TO_HIDE_DATA_ASSET = ['Data Platform Glossary'];
export const TERMS_TO_HIDE_DATA_PRODUCT = ['urn:li:glossaryTerm:MasterDataNA', 'urn:li:glossaryTerm:ReferenceDataNA'];
export const OVERRIDE_NODES_TO_SHOW = new Map([
    ['Data Platform Glossary', ['urn:li:glossaryNode:Classifications']],
]);

export const OVERRIDE_TERMS_TO_SHOW = new Map([
    ['urn:li:glossaryNode:Classifications', ['urn:li:glossaryTerm:Classifications.Licensed']],
]);