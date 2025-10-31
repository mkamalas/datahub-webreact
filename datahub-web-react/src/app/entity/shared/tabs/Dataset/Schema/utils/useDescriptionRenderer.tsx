import DOMPurify from 'dompurify';
import React, { useState } from 'react';

import DescriptionField from '@app/entity/dataset/profile/schema/components/SchemaDescriptionField';
import { pathMatchesNewPath } from '@app/entity/dataset/profile/schema/utils/utils';
import { useEntityData, useMutationUrn, useRefetch } from '@app/entity/shared/EntityContext';
import { useSchemaRefetch } from '@app/entity/shared/tabs/Dataset/Schema/SchemaContext';
import LabelField from '../../../../../dataset/profile/schema/components/SchemaLabelField';

import { getFieldDescriptionDetails } from '@app/entity/shared/tabs/Dataset/Schema/utils/getFieldDescriptionDetails';

import { useUpdateDescriptionMutation, useUpdateLabelMutation } from '@graphql/mutations.generated';
import { EditableSchemaMetadata, SchemaField, SubResourceType } from '@types';

export default function useDescriptionRenderer(editableSchemaMetadata: EditableSchemaMetadata | null | undefined) {
    const urn = useMutationUrn();
    const refetch = useRefetch();
    const schemaRefetch = useSchemaRefetch();
    const [updateDescription] = useUpdateDescriptionMutation();
    const [updateLabel] = useUpdateLabelMutation();
    const [expandedRows, setExpandedRows] = useState({});
    const [expandedBARows, setExpandedBARows] = useState({});

    const refresh: any = () => {
        refetch?.();
        schemaRefetch?.();
    };
    // Optum Customized code starts
    const { entityType, entityData } = useEntityData();
    const anyEntityData = entityData as any;
    const fieldPredictedBusinessNameMap = anyEntityData?.autoProposedFieldsBusinessNameMap || [];
    const fieldPredictedDescriptionMap = anyEntityData?.autoProposedFieldsDescriptionMap || [];

    return (description: string, record: SchemaField, index: number): JSX.Element => {
        const editableFieldInfo = editableSchemaMetadata?.editableSchemaFieldInfo?.find((candidateEditableFieldInfo) =>
            pathMatchesNewPath(candidateEditableFieldInfo.fieldPath, record.fieldPath),
        );
        const getAISuggestion = () => {
            let aiFieldName = '';
            let isAISuggested = false;

            if (entityType !== 'DATASET' || fieldPredictedBusinessNameMap.length === 0) {
                return { aiFieldName, isAISuggested };
            }
            const extractedFieldName = record.fieldPath;
            aiFieldName = fieldPredictedBusinessNameMap
                ?.find((item) => item?.fieldName === extractedFieldName)?.proposedBusinessName || '';

            isAISuggested = aiFieldName !== '' && aiFieldName !== extractedFieldName && !editableFieldInfo?.label;

            return { aiFieldName, isAISuggested };
        };
        const { aiFieldName, isAISuggested } = getAISuggestion();
        const getAIDescriptionSuggestion = () => {
            let aiFieldDesc = '';
            let isAISuggestedDesc = false;

            if (entityType !== 'DATASET' || fieldPredictedDescriptionMap.length === 0) {
                return { aiFieldDesc, isAISuggestedDesc };
            }
            const extractedFieldName = record.fieldPath;
            aiFieldDesc = fieldPredictedDescriptionMap
                ?.find((item) => item?.fieldName === extractedFieldName)?.proposedDescription || '';

            isAISuggestedDesc = aiFieldDesc !== '' && (editableFieldInfo?.description === '' || !editableFieldInfo?.description || !editableFieldInfo);

            return { aiFieldDesc, isAISuggestedDesc };
        };
        const { aiFieldDesc, isAISuggestedDesc } = getAIDescriptionSuggestion();
        // Optum Customized code ends

        const { schemaFieldEntity } = record;
        const { displayedDescription, isPropagated, sourceDetail } = getFieldDescriptionDetails({
            schemaFieldEntity,
            editableFieldInfo,
            defaultDescription: description,
        });
        const displayedLabel = editableFieldInfo?.label || aiFieldName || ''; // Optum customized line
        const sanitizedLabel = DOMPurify.sanitize(displayedLabel);

        const sanitizedDescription = DOMPurify.sanitize(displayedDescription || aiFieldDesc || ''); // Optum customized line
        const original = record.description ? DOMPurify.sanitize(record.description) : undefined;
        const originalLabel = record.label ? DOMPurify.sanitize(record.label) : undefined;
        const businessAttributeDescription =
            record?.schemaFieldEntity?.businessAttributes?.businessAttribute?.businessAttribute?.properties
                ?.description || '';

        const handleExpandedRows = (expanded) => setExpandedRows((prev) => ({ ...prev, [index]: expanded }));
        const handleBAExpandedRows = (expanded) => setExpandedBARows((prev) => ({ ...prev, [index]: expanded }));

        return (
            <>
                <DescriptionField
                    businessAttributeDescription={businessAttributeDescription}
                    onExpanded={handleExpandedRows}
                    onBAExpanded={handleBAExpandedRows}
                    expanded={!!expandedRows[index]}
                    baExpanded={!!expandedBARows[index]}
                    description={sanitizedDescription}
                    original={original}
                    isEdited={!!editableFieldInfo?.description}
                    onUpdate={(updatedDescription) =>
                        updateDescription({
                            variables: {
                                input: {
                                    description: DOMPurify.sanitize(updatedDescription),
                                    resourceUrn: urn,
                                    subResource: record.fieldPath,
                                    subResourceType: SubResourceType.DatasetField,
                                },
                            },
                        }).then(refresh)
                    }
                    isPropagated={isPropagated}
                    sourceDetail={sourceDetail}
                    isReadOnly
                    isAISuggestedDesc={isAISuggestedDesc} // Optum customized line
                />
            </>
        );
    };
}
