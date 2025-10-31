import { OwnershipType, OwnershipTypeEntity } from '@types';

/**
 * A mapping from OwnershipType to it's display name & description. In the future,
 * we intend to make this configurable.
 */
export const OWNERSHIP_DISPLAY_TYPES = [
    {
        type: OwnershipType.TechnicalOwner,
        name: 'Technical Owner',
        description: 'Owner of the data source infrastructure',
    },
    {
        type: OwnershipType.BusinessOwner,
        name: 'Business Owner',
        description: 'Manages data governance and stewardship activities within a line of business.',
    },
    {
        type: OwnershipType.DataSteward,
        name: 'Technical Steward',
        description: 'Responsible for operation and management of data systems, assets, applications, and facilitating the IT aspects of data governance.',
    },
];

const ownershipTypeToDetails = new Map();
OWNERSHIP_DISPLAY_TYPES.forEach((ownershipDetails) => {
    ownershipTypeToDetails.set(ownershipDetails.type, ownershipDetails);
});

export const getNameFromType = (type: OwnershipType) => {
    return ownershipTypeToDetails.get(type)?.name || type;
};

export const getDescriptionFromType = (type: OwnershipType) => {
    return ownershipTypeToDetails.get(type)?.description || 'No description';
};
export const getLockInfo = () => {
    return 'Field was added by technical metadata emitter. It can only be edited in the source.';
};
export const getDataProductGlossaryLockInfo = () => {
    return 'Term was associated through Product registration. Revisit associated question to make updates.';
}
export const getDataAssetGlossaryLockInfo = () => {
    return 'Term was associated through Data Asset registration. Revisit associated question to make updates.';
}
export const getUnlockInfo = () => {
    return 'Field was added by';
};
// Optum customized code starts
export const getAiInfo = () => {
    return 'Field was added by Meta-AI.'; 
}
// Optum customized code ends
export function getOwnershipTypeName(ownershipType?: OwnershipTypeEntity | null) {
    return ownershipType?.info?.name || 'Other';
}
