import React, { useState } from 'react';
import DOMPurify from 'dompurify';
import { EditableSchemaMetadata, SchemaField, SubResourceType } from '../../../../../../../types.generated';
import DescriptionField from '../../../../../dataset/profile/schema/components/SchemaDescriptionField';
import LabelField from '../../../../../dataset/profile/schema/components/SchemaLabelField';
import { useUpdateLabelMutation } from '../../../../../../../graphql/mutations.generated';
import { useEntityData, useMutationUrn, useRefetch } from '../../../../EntityContext'; // Optum customized line
import { useSchemaRefetch } from '../SchemaContext';
import { pathMatchesNewPath } from '../../../../../dataset/profile/schema/utils/utils';

export default function useBusinessNameRenderer(editableSchemaMetadata: EditableSchemaMetadata | null | undefined) {
    const urn = useMutationUrn();
    const refetch = useRefetch();
    const schemaRefetch = useSchemaRefetch();
    const [updateLabel] = useUpdateLabelMutation();

    const refresh: any = () => {
        refetch?.();
        schemaRefetch?.();
    };
    // Optum Customized code starts
    const { entityType, entityData } = useEntityData();
    const anyEntityData = entityData as any;
    const fieldPredictedBusinessNameMap = anyEntityData?.autoProposedFieldsBusinessNameMap || [];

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

        const displayedLabel = editableFieldInfo?.label || aiFieldName || ''; // Optum customized line
        const sanitizedLabel = DOMPurify.sanitize(displayedLabel);

        const originalLabel = record.label ? DOMPurify.sanitize(record.label) : undefined;

        return (
            <>
                <LabelField
                    label={sanitizedLabel}
                    original={originalLabel}
                    isEdited={!!editableFieldInfo?.label}
                    onUpdate={(updatedLabel) =>
                        updateLabel({
                            variables: {
                                input: {
                                    label: DOMPurify.sanitize(updatedLabel),
                                    resourceUrn: urn,
                                    subResource: record.fieldPath,
                                    subResourceType: SubResourceType.DatasetField,
                                },
                            },
                        }).then(refresh)
                    }
                    isAISuggested={isAISuggested} // Optum customized line
                />
            </>
        );
    };
}
