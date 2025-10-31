import React from 'react';

interface DataRestrictionAttestationProps {
    entity?: any;
    type?: string;
}

// reset the attestation when the answer to the question is changed
export const resetAttestation = (field: any, value: string, editors: any) => {
    const fieldName = field?.length > 0 ? field[0] : '';
    switch (fieldName) {
        case 'deIdentificationQ':
            if (value === 'true') {
                editors.isDeidentificationRestrictionAttested.updateField(false);
            }
            break;
        case 'aggregationQ':
            if (value === 'true') {
                editors.isAggregationRestrictionAttested.updateField(false);
            }
            break;
        case 'researchQ':
            if (value === 'true') {
                editors.isResearchRestrictionAttested.updateField(false);
            }
            break;
        case 'hasOffshore':
            if (value === 'true') {
                editors.isOffshoreRestrictionAttested.updateField(false);
            }
            break;
        // for external access question, the attestation is required when the answer is Yes
        // so reset the attestation when the answer is No
        case 'hasExternalAccess':
            if (value === 'false') {
                editors.isExternalAccessAttested.updateField(false);
            }
            break;
        default:
            break;
    }
};
export const attestationRules = {
    restrictionAttestation: [
        {
            validator: (_, value) => {
                return Promise.reject(new Error('Attestation is required'));
            },
        },
    ],
}

// enable attestation rule for form validation
export const restrictionAttestRule = (question, isAttested, negate?) => {
    // for external access question, the attestation is required when the question is Yes
    // for other questions, the attestation is required when the question is No
    const conditionCheck = !negate ? 'false' : 'true';
    if (question === conditionCheck && isAttested === false) {
        return attestationRules.restrictionAttestation;
    }
    return undefined;
};


export const DataRestrictionAttestation = ({ entity, type }: DataRestrictionAttestationProps): JSX.Element => {
    const attestations: string[] = [];
    if (!entity) {
        return <></>;
    }
    const restrictions: {} = {
        isDeidentificationRestrictionAttested: 'De-identification of any of the data',
        isAggregationRestrictionAttested: 'Aggregation of any of the data',
        isResearchRestrictionAttested: 'Research on any of the data',
        isOffshoreRestrictionAttested: 'Offshore use, disclosure, storage, receipt, processing, transferring, handling or access to any of the data',
        isExternalAccessAttested: 'External access to any of the data',
    }
    if (entity?.isDeidentificationRestrictionAttested) {
        attestations.push(restrictions.isDeidentificationRestrictionAttested);
    }
    if (entity?.isAggregationRestrictionAttested) {
        attestations.push(restrictions.isAggregationRestrictionAttested);
    }
    if (entity?.isResearchRestrictionAttested) {
        attestations.push(restrictions.isResearchRestrictionAttested);
    }
    if (entity?.isOffshoreRestrictionAttested) {
        attestations.push(restrictions.isOffshoreRestrictionAttested);
    }
    if (entity?.isExternalAccessAttested) {
        attestations.push(restrictions.isExternalAccessAttested);
    }

    if (attestations.length > 0) {
        return (
            <>
                <p className="additional-attestation-text">
                    I attest there are no customer contracts prohibiting the following in this {type || 'entity'}:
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
