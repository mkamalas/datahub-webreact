import { EditOutlined } from '@ant-design/icons';
import { Button, message } from 'antd';
import React, { useState } from 'react';
import styled from 'styled-components';
import { SectionHeader, StyledDivider } from './components';
import UpdateDescriptionModal from '../../../../../components/legacy/DescriptionModal';
import { EditableSchemaFieldInfo, SchemaField, SubResourceType } from '../../../../../../../../types.generated';
import { useEntityData, useMutationUrn, useRefetch } from '../../../../../EntityContext';
import { useSchemaRefetch } from '../../SchemaContext';
import { useUpdateLabelMutation } from '../../../../../../../../graphql/mutations.generated';
import analytics, { EntityActionType, EventType } from '../../../../../../../analytics';
import SchemaEditableContext from '../../../../../../../shared/SchemaEditableContext';
import DOMPurify from 'dompurify';


const EditIcon = styled(Button)`
    border: none;
    box-shadow: none;
    height: 20px;
    width: 20px;
`;

const BusinessNameWrapper = styled.div`
    display: flex;
    gap: 4px;
    align-items: center;
    justify-content: space-between;
`;

interface Props {
    expandedField: SchemaField;
    editableFieldInfo?: EditableSchemaFieldInfo;
}

export default function BusinessName({ expandedField, editableFieldInfo }: Props) {
    const { entityType, entityData } = useEntityData();
    const isSchemaEditableFromContext = React.useContext(SchemaEditableContext);
    const canEdit = entityData?.privileges?.canEditDoc || entityData?.privileges?.canEditFieldDoc;
    const isSchemaEditable = canEdit ? isSchemaEditableFromContext : false;
    const [updateLabel] = useUpdateLabelMutation();
    const urn = useMutationUrn();
    const refetch = useRefetch();
    const schemaRefetch = useSchemaRefetch();
    const [isModalVisible, setIsModalVisible] = useState(false);
    const anyEntityData = entityData as any;
    const fieldPredictedBusinessNameMap = anyEntityData?.autoProposedFieldsBusinessNameMap || [];

    const sendAnalytics = () => {
        analytics.event({
            type: EventType.EntityActionEvent,
            actionType: EntityActionType.UpdateSchemaDescription,
            entityType: 'DATASET',
            entityUrn: urn,
        });
    };

    const refresh: any = () => {
        refetch?.();
        schemaRefetch?.();
    };

    const onSuccessfulMutation = () => {
        refresh();
        sendAnalytics();
        message.destroy();
        message.success({ content: 'Updated!', duration: 2 });
    };

    const onFailMutation = (e) => {
        message.destroy();
        if (e instanceof Error) message.error({ content: `Proposal Failed! \n ${e.message || ''}`, duration: 2 });
    };

    const generateMutationVariables = (updatedBusinessName: string) => ({
        variables: {
            input: {
                label: DOMPurify.sanitize(updatedBusinessName),
                resourceUrn: urn,
                subResource: expandedField.fieldPath,
                subResourceType: SubResourceType.DatasetField,
            },
        },
    });

    const getAISuggestion = () => {
        let aiFieldName = '';
        let isAISuggested = false;

        if (entityType !== 'DATASET' || fieldPredictedBusinessNameMap.length === 0) {
            return { aiFieldName, isAISuggested };
        }
        const extractedFieldName = expandedField.fieldPath;
        aiFieldName = fieldPredictedBusinessNameMap
            ?.find((item) => item?.fieldName === extractedFieldName)?.proposedBusinessName || '';

        isAISuggested = aiFieldName !== '' && aiFieldName !== extractedFieldName && !editableFieldInfo?.label;

        return { aiFieldName, isAISuggested };
    };

    const { aiFieldName, isAISuggested } = getAISuggestion();

    const displayedLabel = editableFieldInfo?.label || aiFieldName || ''; // Optum customized line
    const sanitizedLabel = DOMPurify.sanitize(displayedLabel);

    return (
        <>
            <BusinessNameWrapper>
                <div>
                    <SectionHeader>Business Name</SectionHeader>
                    <div>
                        {sanitizedLabel}
                    </div>
                </div>
                {isSchemaEditable && (
                    <EditIcon
                        data-testid="edit-field-business-name"
                        onClick={() => setIsModalVisible(true)}
                        icon={<EditOutlined />}
                    />
                )}
                {isModalVisible && (
                    <UpdateDescriptionModal
                        title={sanitizedLabel ? 'Update business name' : 'Add business name'}
                        description={sanitizedLabel}
                        original={''}
                        onClose={() => setIsModalVisible(false)}
                        onSubmit={(updatedLabel: string) => {
                            message.loading({ content: 'Updating...' });
                            updateLabel(generateMutationVariables(updatedLabel))
                                .then(onSuccessfulMutation)
                                .catch(onFailMutation);
                            setIsModalVisible(false);
                        }}

                        isAddDesc={!sanitizedLabel}
                        useTextEditor
                        isAISuggested={isAISuggested} // optum customized line
                    />
                )}
            </BusinessNameWrapper>
            <StyledDivider />
        </>
    );
}
